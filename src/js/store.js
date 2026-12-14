(function (root, factory) {
  const Security = typeof module === 'object' && module.exports ? require('./security.js') : root.LuckySecurity;
  const Random = typeof module === 'object' && module.exports ? require('./random.js') : root.LuckyRandom;
  const api = factory(Security, Random);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckyStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Security, Random) {
  'use strict';

  const STORAGE_KEY = 'lucky_picker_state_v4';
  const MAX_HISTORY = 300;
  const MAX_UNDO = 30;

  function createDefaultState(bundledCards, bundledDecks) {
    const initialCards = Array.isArray(bundledCards) ? bundledCards.map(normalizeCard).filter(Boolean) : [];
    const firstDeckId = (Array.isArray(bundledDecks) && bundledDecks[0] && bundledDecks[0].id)
      || (initialCards[0] && initialCards[0].deckId)
      || 'default';
    return {
      version: 2,
      settings: {
        targetMode: 'cards',   // 'seats' | 'cards' | 'combo'
        drawStyle: 'slot',     // 'slot' | 'wheel' | 'card' | 'digital'
        activeDeckId: firstDeckId,
        deckSchemaVersion: 2,
        slotLayout: '3',       // '1' | '2' | '3' | 'triple'
        reelOrderMode: 'sequential', // 'sequential' | 'random'
        winnerDisplaySec: 5,   // 0 (manual) | 2 | 3 | 5 | 8 | 10 | 15
        allowRepeat: false,
        drawCount: 3,
        soundEnabled: true,
        theme: 'light',        // 'light' | 'dark'
        spinDurationMs: 4200,
        wheelShowImages: true
      },
      seats: {
        active: Random.buildRangeSeats(1, 30),
        drawn: [],
        excluded: [] // soft-deleted: { id, seat, deletedAt, reason }
      },
      cards: {
        items: initialCards, // { id, name, dataUrl, source: 'bundled'|'local', enabled: true, deletedAt: null }
        drawn: []            // array of card ids drawn when allowRepeat === false
      },
      history: {
        active: [],  // { id, ts, targetMode, drawStyle, seats: number[], cards: {id,name}[], deletedAt: null }
        trashed: []  // soft-deleted history entries
      },
      presets: [
        { id: 'preset-1-30', name: '標準班級 1-30 號', expr: '1-30' },
        { id: 'preset-1-35', name: '大型班級 1-35 號', expr: '1-35' },
        { id: 'preset-1-99', name: '全區號段 1-99 號', expr: '1-99' }
      ],
      cloud: {
        gasUrl: '',
        allowedSpreadsheetIds: []
      }
    };
  }

  function normalizeCard(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!Security.isSafeImageDataUrl(raw.dataUrl)) return null;
    const isLocal = raw.source === 'local';
    return {
      id: String(raw.id || ('card_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7))),
      deckId: String(raw.deckId || (isLocal ? 'local' : 'default')),
      deckName: Security.sanitizeLabel(raw.deckName || (isLocal ? '自訂匯入資料夾' : '預設圖卡'), 48),
      name: Security.sanitizeLabel(raw.name || '未命名圖卡', 48),
      dataUrl: raw.dataUrl,
      source: isLocal ? 'local' : 'bundled',
      enabled: raw.enabled !== false,
      deletedAt: raw.deletedAt || null
    };
  }

  function cloneState(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createStore(options) {
    const opts = options || {};
    const storage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const bundledCards = Array.isArray(opts.bundledCards) ? opts.bundledCards : [];
    const bundledDecks = Array.isArray(opts.bundledDecks) ? opts.bundledDecks : [];

    let state = createDefaultState(bundledCards, bundledDecks);
    const undoStack = [];
    const listeners = new Set();

    function notify() {
      for (const fn of listeners) {
        try { fn(state); } catch (_) {}
      }
    }

    function save() {
      if (!storage) return;
      try {
        // Store state metadata + bundled cards; local cards larger than 200KB are stored in IndexedDB if available
        const slim = cloneState(state);
        if (opts.separateCardBinary) {
          slim.cards.items = slim.cards.items.map(c => (
            c.source === 'local' ? Object.assign({}, c, { dataUrl: '__IDB__' }) : c
          ));
        }
        storage.setItem(STORAGE_KEY, JSON.stringify(slim));
      } catch (_) {}
    }

    function load() {
      if (!storage) return;
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return;
        const def = createDefaultState(bundledCards, bundledDecks);
        state.settings = Object.assign({}, def.settings, parsed.settings || {});
        const prevDeckVer = parsed.settings && parsed.settings.deckSchemaVersion;
        if (prevDeckVer !== 2) {
          state.settings.activeDeckId = def.settings.activeDeckId;
          state.settings.deckSchemaVersion = 2;
        }
        if (parsed.seats && Array.isArray(parsed.seats.active)) {
          state.seats.active = parsed.seats.active.filter(n => Number.isInteger(n) && n >= 1 && n <= 99);
          state.seats.drawn = Array.isArray(parsed.seats.drawn) ? parsed.seats.drawn.filter(n => Number.isInteger(n) && n >= 1 && n <= 99) : [];
          state.seats.excluded = Array.isArray(parsed.seats.excluded) ? parsed.seats.excluded : [];
        }
        if (parsed.cards && Array.isArray(parsed.cards.items)) {
          // Merge bundled cards with saved enabled/deleted state + local card metadata
          const savedMap = new Map(parsed.cards.items.map(c => [c.id, c]));
          const merged = [];
          for (const bc of bundledCards) {
            const norm = normalizeCard(bc);
            if (!norm) continue;
            const prev = savedMap.get(norm.id);
            if (prev) {
              norm.enabled = prev.enabled !== false;
              norm.deletedAt = prev.deletedAt || null;
              norm.name = Security.sanitizeLabel(prev.name || norm.name, 48);
            }
            merged.push(norm);
          }
          for (const sc of parsed.cards.items) {
            if (sc.source === 'local') {
              if (sc.dataUrl === '__IDB__') {
                merged.push({
                  id: String(sc.id),
                  deckId: 'local',
                  deckName: '自訂匯入資料夾',
                  name: Security.sanitizeLabel(sc.name, 48),
                  dataUrl: '__IDB__',
                  source: 'local',
                  enabled: sc.enabled !== false,
                  deletedAt: sc.deletedAt || null
                });
              } else {
                const norm = normalizeCard(sc);
                if (norm) merged.push(norm);
              }
            }
          }
          state.cards.items = merged;
          state.cards.drawn = Array.isArray(parsed.cards.drawn) ? parsed.cards.drawn : [];
        }
        if (parsed.history) {
          state.history.active = Array.isArray(parsed.history.active) ? parsed.history.active.slice(0, MAX_HISTORY) : [];
          state.history.trashed = Array.isArray(parsed.history.trashed) ? parsed.history.trashed.slice(0, MAX_HISTORY) : [];
        }
        if (Array.isArray(parsed.presets) && parsed.presets.length > 0) {
          state.presets = parsed.presets;
        }
        if (parsed.cloud && typeof parsed.cloud === 'object') {
          state.cloud = {
            gasUrl: Security.isValidGasUrl(parsed.cloud.gasUrl) ? parsed.cloud.gasUrl : '',
            allowedSpreadsheetIds: Array.isArray(parsed.cloud.allowedSpreadsheetIds) ? parsed.cloud.allowedSpreadsheetIds : []
          };
        }
        const validDecks = getDecks();
        if (!validDecks.some(d => d.id === state.settings.activeDeckId)) {
          state.settings.activeDeckId = def.settings.activeDeckId;
        }
        if (prevDeckVer !== 2) {
          save();
        }
      } catch (_) {}
    }

    function pushUndo(label) {
      undoStack.push({ label: label || '操作', snapshot: cloneState(state) });
      if (undoStack.length > MAX_UNDO) undoStack.shift();
    }

    function undo() {
      const entry = undoStack.pop();
      if (!entry) return null;
      state = entry.snapshot;
      save();
      notify();
      return entry.label;
    }

    function getAvailableSeats() {
      if (state.settings.allowRepeat) return state.seats.active.slice();
      const drawnSet = new Set(state.seats.drawn);
      return state.seats.active.filter(n => !drawnSet.has(n));
    }

    function getDecks() {
      const map = new Map();
      for (const bd of bundledDecks) {
        map.set(bd.id, { id: bd.id, name: bd.name, source: 'bundled', count: 0 });
      }
      for (const c of state.cards.items) {
        if (c.deletedAt || c.dataUrl === '__IDB__') continue;
        if (!map.has(c.deckId)) {
          map.set(c.deckId, { id: c.deckId, name: c.deckName || c.deckId, source: c.source, count: 0 });
        }
        map.get(c.deckId).count++;
      }
      return Array.from(map.values()).filter(d => d.count > 0 || d.source === 'bundled');
    }

    function setActiveDeck(deckId) {
      const decks = getDecks();
      if (!decks.some(d => d.id === deckId)) return false;
      state.settings.activeDeckId = deckId;
      save();
      notify();
      return true;
    }

    function getDeckCards(deckId) {
      const targetId = deckId || state.settings.activeDeckId;
      return state.cards.items.filter(c => c.deckId === targetId && !c.deletedAt && c.dataUrl !== '__IDB__');
    }

    function getActiveCards() {
      const targetId = state.settings.activeDeckId;
      return state.cards.items.filter(c => c.deckId === targetId && !c.deletedAt && c.enabled && c.dataUrl !== '__IDB__');
    }

    function getAvailableCards() {
      const active = getActiveCards();
      if (state.settings.allowRepeat) return active;
      const drawnSet = new Set(state.cards.drawn);
      return active.filter(c => !drawnSet.has(c.id));
    }

    function getTrashSummary() {
      return {
        seats: state.seats.excluded.slice(),
        cards: state.cards.items.filter(c => !!c.deletedAt),
        history: state.history.trashed.slice()
      };
    }

    function updateSettings(patch) {
      if (!patch || typeof patch !== 'object') return;
      state.settings = Object.assign({}, state.settings, patch);
      if (state.settings.drawCount < 1) state.settings.drawCount = 1;
      if (state.settings.drawCount > 20) state.settings.drawCount = 20;
      save();
      notify();
    }

    function applySeatExpression(expr) {
      const parsed = Random.parseSeatInput(expr);
      if (parsed.valid.length === 0) return parsed;
      pushUndo('更新座號清單');
      state.seats.active = parsed.valid;
      state.seats.drawn = state.seats.drawn.filter(n => parsed.valid.indexOf(n) !== -1);
      // Keep excluded items that aren't in new active list
      state.seats.excluded = state.seats.excluded.filter(e => parsed.valid.indexOf(e.seat) === -1);
      save();
      notify();
      return parsed;
    }

    function setSeatRange(minSeat, maxSeat) {
      pushUndo('設定座號範圍');
      const list = Random.buildRangeSeats(minSeat, maxSeat);
      state.seats.active = list;
      state.seats.drawn = [];
      state.seats.excluded = [];
      save();
      notify();
      return list;
    }

    function excludeSeat(seatNum, reason) {
      const idx = state.seats.active.indexOf(seatNum);
      if (idx === -1) return false;
      pushUndo('軟刪除座號 ' + seatNum);
      state.seats.active.splice(idx, 1);
      state.seats.drawn = state.seats.drawn.filter(n => n !== seatNum);
      state.seats.excluded.unshift({
        id: 'seat_' + seatNum + '_' + Date.now(),
        seat: seatNum,
        deletedAt: new Date().toISOString(),
        reason: Security.sanitizeLabel(reason || '手動停用/請假', 40)
      });
      save();
      notify();
      return true;
    }

    function restoreSeat(seatNum) {
      const idx = state.seats.excluded.findIndex(e => e.seat === seatNum);
      if (idx === -1) return false;
      pushUndo('還原座號 ' + seatNum);
      state.seats.excluded.splice(idx, 1);
      if (state.seats.active.indexOf(seatNum) === -1) {
        state.seats.active.push(seatNum);
        state.seats.active.sort((a, b) => a - b);
      }
      save();
      notify();
      return true;
    }

    function addLocalCards(cardList) {
      const added = [];
      for (const raw of cardList) {
        const norm = normalizeCard(Object.assign({}, raw, {
          source: 'local',
          deckId: 'local',
          deckName: '自訂匯入資料夾'
        }));
        if (!norm) continue;
        // Deduplicate by exact name or replace existing local card with same name
        const existIdx = state.cards.items.findIndex(c => c.source === 'local' && c.name === norm.name && !c.deletedAt);
        if (existIdx !== -1) {
          norm.id = state.cards.items[existIdx].id;
          state.cards.items[existIdx] = norm;
        } else {
          state.cards.items.push(norm);
        }
        added.push(norm);
      }
      if (added.length > 0) {
        state.settings.activeDeckId = 'local';
        save();
        notify();
      }
      return added;
    }

    function hydrateLocalCardData(id, dataUrl) {
      const target = state.cards.items.find(c => c.id === id);
      if (!target) return false;
      if (!Security.isSafeImageDataUrl(dataUrl)) return false;
      target.dataUrl = dataUrl;
      notify();
      return true;
    }

    function toggleCardEnabled(cardId) {
      const card = state.cards.items.find(c => c.id === cardId && !c.deletedAt);
      if (!card) return false;
      card.enabled = !card.enabled;
      save();
      notify();
      return true;
    }

    function softDeleteCard(cardId) {
      const card = state.cards.items.find(c => c.id === cardId && !c.deletedAt);
      if (!card) return false;
      pushUndo('軟刪除圖卡 ' + card.name);
      card.deletedAt = new Date().toISOString();
      state.cards.drawn = state.cards.drawn.filter(id => id !== cardId);
      save();
      notify();
      return true;
    }

    function restoreCard(cardId) {
      const card = state.cards.items.find(c => c.id === cardId && !!c.deletedAt);
      if (!card) return false;
      pushUndo('還原圖卡 ' + card.name);
      card.deletedAt = null;
      card.enabled = true;
      save();
      notify();
      return true;
    }

    function purgeTrashedItem(kind, id) {
      pushUndo('永久清除項目');
      if (kind === 'seat') {
        state.seats.excluded = state.seats.excluded.filter(e => e.id !== id && e.seat !== id);
      } else if (kind === 'card') {
        state.cards.items = state.cards.items.filter(c => !(c.id === id && c.deletedAt));
      } else if (kind === 'history') {
        state.history.trashed = state.history.trashed.filter(h => h.id !== id);
      }
      save();
      notify();
    }

    function drawResults(forcedSeats, forcedCards) {
      const mode = state.settings.targetMode;
      const count = Math.max(1, state.settings.drawCount || 1);
      const allowRepeat = !!state.settings.allowRepeat;

      let pickedSeats = [];
      let pickedCards = [];

      if (mode === 'seats' || mode === 'combo') {
        if (Array.isArray(forcedSeats) && forcedSeats.length > 0) {
          pickedSeats = forcedSeats.slice();
        } else {
          const pool = getAvailableSeats();
          if (pool.length === 0) return { ok: false, reason: 'EMPTY_SEATS' };
          pickedSeats = allowRepeat ? Random.pickWithReplacement(pool, count) : Random.pickUnique(pool, count);
        }
        if (!allowRepeat) {
          for (const s of pickedSeats) {
            if (state.seats.drawn.indexOf(s) === -1) state.seats.drawn.push(s);
          }
        }
      }

      if (mode === 'cards' || mode === 'combo') {
        if (Array.isArray(forcedCards) && forcedCards.length > 0) {
          pickedCards = forcedCards.slice();
        } else {
          const pool = getAvailableCards();
          if (pool.length === 0) return { ok: false, reason: 'EMPTY_CARDS' };
          pickedCards = allowRepeat ? Random.pickWithReplacement(pool, count) : Random.pickUnique(pool, count);
        }
        if (!allowRepeat) {
          for (const c of pickedCards) {
            if (state.cards.drawn.indexOf(c.id) === -1) state.cards.drawn.push(c.id);
          }
        }
      }

      const entry = {
        id: 'hist_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        ts: new Date().toISOString(),
        targetMode: mode,
        drawStyle: state.settings.drawStyle,
        seats: pickedSeats,
        cards: pickedCards.map(c => ({ id: c.id, name: c.name })),
        deletedAt: null
      };

      state.history.active.unshift(entry);
      if (state.history.active.length > MAX_HISTORY) {
        state.history.active.length = MAX_HISTORY;
      }

      save();
      notify();
      return { ok: true, entry, pickedSeats, pickedCards };
    }

    function softDeleteHistory(id) {
      const idx = state.history.active.findIndex(h => h.id === id);
      if (idx === -1) return false;
      pushUndo('軟刪除紀錄');
      const item = state.history.active.splice(idx, 1)[0];
      item.deletedAt = new Date().toISOString();
      state.history.trashed.unshift(item);
      save();
      notify();
      return true;
    }

    function clearHistorySoft() {
      if (state.history.active.length === 0) return 0;
      pushUndo('清空抽籤紀錄');
      const now = new Date().toISOString();
      const count = state.history.active.length;
      for (const item of state.history.active) {
        item.deletedAt = now;
        state.history.trashed.unshift(item);
      }
      state.history.active = [];
      save();
      notify();
      return count;
    }

    function restoreHistory(id) {
      const idx = state.history.trashed.findIndex(h => h.id === id);
      if (idx === -1) return false;
      pushUndo('還原抽籤紀錄');
      const item = state.history.trashed.splice(idx, 1)[0];
      item.deletedAt = null;
      state.history.active.unshift(item);
      state.history.active.sort((a, b) => (b.ts > a.ts ? 1 : -1));
      save();
      notify();
      return true;
    }

    function resetDrawnPool() {
      pushUndo('重置已抽池');
      state.seats.drawn = [];
      state.cards.drawn = [];
      save();
      notify();
    }

    function savePreset(name, expr) {
      const parsed = Random.parseSeatInput(expr);
      if (parsed.valid.length === 0) return null;
      const preset = {
        id: 'preset_' + Date.now(),
        name: Security.sanitizeLabel(name, 32),
        expr: expr.trim()
      };
      state.presets.push(preset);
      save();
      notify();
      return preset;
    }

    function exportBackup() {
      return JSON.stringify({
        exportedAt: new Date().toISOString(),
        app: '抽牌選號器_網頁轉盤看手氣lucky',
        state: cloneState(state)
      }, null, 2);
    }

    function importBackup(jsonStr) {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || !parsed.state || !parsed.state.seats) {
        throw new Error('備份格式不正確');
      }
      pushUndo('匯入備份檔');
      const def = createDefaultState(bundledCards);
      state = Object.assign({}, def, parsed.state);
      const a = state.settings;
      if (a.slotLayout === '777') a.slotLayout = 'triple';
      save();
      notify();
      return true;
    }

    function setCloudConfig(gasUrl, spreadsheetIds) {
      state.cloud = {
        gasUrl: Security.isValidGasUrl(gasUrl) ? gasUrl.trim() : '',
        allowedSpreadsheetIds: Array.isArray(spreadsheetIds)
          ? spreadsheetIds.map(s => String(s).trim()).filter(s => /^[a-zA-Z0-9_-]{10,120}$/.test(s))
          : []
      };
      save();
      notify();
    }

    load();

    return {
      getState: () => state,
      subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn); },
      canUndo: () => undoStack.length > 0,
      undo,
      getAvailableSeats,
      getDecks,
      setActiveDeck,
      getDeckCards,
      getActiveCards,
      getAvailableCards,
      getTrashSummary,
      updateSettings,
      applySeatExpression,
      setSeatRange,
      excludeSeat,
      restoreSeat,
      addLocalCards,
      hydrateLocalCardData,
      toggleCardEnabled,
      softDeleteCard,
      restoreCard,
      purgeTrashedItem,
      drawResults,
      softDeleteHistory,
      clearHistorySoft,
      restoreHistory,
      resetDrawnPool,
      savePreset,
      exportBackup,
      importBackup,
      setCloudConfig
    };
  }

  return {
    STORAGE_KEY,
    createDefaultState,
    createStore
  };
});
