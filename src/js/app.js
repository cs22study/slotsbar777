(function () {
  'use strict';

  const Security = window.LuckySecurity;
  const Random = window.LuckyRandom;
  const StoreLib = window.LuckyStore;
  const Idb = window.LuckyIdb;
  const Sound = window.LuckySound;
  const SlotUI = window.LuckySlotUI;
  const WheelLib = window.LuckyWheel;
  const CardsUI = window.LuckyCardsUI;
  const DigitalUI = window.LuckyDigitalUI;

  const bundledDecks = Array.isArray(window.__BUNDLED_DECKS__) ? window.__BUNDLED_DECKS__ : [];
  const bundledCards = Array.isArray(window.__BUNDLED_CARDS__) ? window.__BUNDLED_CARDS__ : [];
  const store = StoreLib.createStore({
    bundledDecks,
    bundledCards,
    separateCardBinary: true
  });

  // DOM helpers
  const $ = id => document.getElementById(id);

  let slotCtrl = null;
  let wheelCtrl = null;
  let digitalCtrl = null;
  let cardDeckCtrl = null;
  let isAnimating = false;
  let toastTimer = null;
  let winnerAutoCloseTimer = null;
  let winnerCountdownInterval = null;

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
  }

  function launchConfetti() {
    const canvas = $('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#f59e0b', '#4f46e5', '#10b981', '#ec4899', '#38bdf8', '#ef4444'];
    const particles = Array.from({ length: 75 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 11 - 3,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      alpha: 1
    }));

    let frame = 0;
    function step() {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        p.rot += p.vrot;
        p.alpha = Math.max(0, 1 - frame / 95);
        if (p.alpha > 0.02 && p.y < canvas.height + 20) alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
      if (alive && frame < 100) {
        requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(step);
  }

  function buildStagePoolItems() {
    const s = store.getState();
    const mode = s.settings.targetMode;
    const availSeats = store.getAvailableSeats();
    const availCards = store.getAvailableCards();

    if (mode === 'seats') {
      return availSeats.map(num => ({
        kind: 'seat',
        seat: num,
        id: 'seat_' + num,
        shortLabel: String(num),
        label: num + ' 號',
        sublabel: '座號 #' + num
      }));
    }
    if (mode === 'cards') {
      return availCards.map(c => ({
        kind: 'card',
        card: c,
        id: c.id,
        label: c.name,
        sublabel: c.source === 'local' ? '資料夾圖卡' : '內建幸運卡',
        showRawLabel: c.source === 'local',
        dataUrl: c.dataUrl
      }));
    }
    // combo: wheel/digital shows primary items (cards if <= seats, or seats)
    if (availSeats.length === 0 || availCards.length === 0) return [];
    const maxLen = Math.min(availSeats.length, 24);
    const items = [];
    for (let i = 0; i < maxLen; i++) {
      const seat = availSeats[i];
      const card = availCards[i % availCards.length];
      items.push({
        kind: 'combo',
        seat,
        card,
        id: 'combo_' + seat + '_' + card.id,
        label: seat + '號 × ' + card.name,
        sublabel: '雙重幸運配對',
        dataUrl: card.dataUrl
      });
    }
    return items;
  }

  function syncTheme() {
    const theme = store.getState().settings.theme;
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    const btn = $('btnTheme');
    if (btn) btn.textContent = theme === 'dark' ? '☀️ 亮色主題' : '🌙 深色主題';
  }

  function renderHeader() {
    const trash = store.getTrashSummary();
    const totalTrash = trash.seats.length + trash.cards.length + trash.history.length;
    const trashBadge = $('trashCountBadge');
    if (trashBadge) {
      trashBadge.textContent = String(totalTrash);
      trashBadge.style.display = totalTrash > 0 ? 'inline-flex' : 'none';
    }
    const undoBtn = $('btnUndo');
    if (undoBtn) {
      undoBtn.disabled = !store.canUndo() || isAnimating;
    }
    const soundBtn = $('btnSound');
    if (soundBtn) {
      const on = store.getState().settings.soundEnabled;
      soundBtn.textContent = on ? '🔊 音效開' : '🔇 靜音';
    }
  }

  function renderModeControls() {
    const s = store.getState();
    document.querySelectorAll('[data-target-mode]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.targetMode === s.settings.targetMode);
    });
    document.querySelectorAll('[data-draw-style]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.drawStyle === s.settings.drawStyle);
    });

    const chkRepeat = $('chkAllowRepeat');
    if (chkRepeat) chkRepeat.checked = !!s.settings.allowRepeat;
    const selCount = $('selDrawCount');
    if (selCount) selCount.value = String(s.settings.drawCount || 1);
    const selSec = $('selWinnerSec');
    if (selSec) selSec.value = String(s.settings.winnerDisplaySec !== undefined ? s.settings.winnerDisplaySec : 5);
    document.querySelectorAll('[data-slot-layout]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.slotLayout === (s.settings.slotLayout || '3'));
    });
    document.querySelectorAll('[data-reel-order]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.reelOrder === (s.settings.reelOrderMode || 'sequential'));
    });
    const reshuffleBtn = $('btnReshuffleReel');
    if (reshuffleBtn) {
      reshuffleBtn.style.display = (s.settings.reelOrderMode === 'random') ? 'inline-flex' : 'none';
    }

    const availSeats = store.getAvailableSeats().length;
    const totalSeats = s.seats.active.length;
    const availCards = store.getAvailableCards().length;
    const totalCards = store.getActiveCards().length;

    const pillMode = $('pillModeSummary');
    if (pillMode) {
      const styleMap = { slot: '🎪 趣味拉吧', wheel: '🎡 幸運轉盤', card: '🃏 翻牌抽卡', digital: '⚡ 數位滾輪' };
      const targetMap = { cards: '圖卡', seats: '座號', combo: '雙重配對' };
      pillMode.textContent = (styleMap[s.settings.drawStyle] || '趣味拉吧') + ' ・ ' + (targetMap[s.settings.targetMode] || '圖卡');
    }
    const pillSeats = $('pillSeats');
    const pillCards = $('pillCards');
    if (pillSeats) pillSeats.textContent = '座號待抽 ' + availSeats + ' / ' + totalSeats;
    if (pillCards) pillCards.textContent = '圖卡待抽 ' + availCards + ' / ' + totalCards;

    const selHomeDeck = $('selHomeDeck');
    if (selHomeDeck) {
      const decks = store.getDecks();
      selHomeDeck.textContent = '';
      for (const d of decks) {
        const opt = document.createElement('option');
        opt.value = d.id;
        opt.textContent = '📂 ' + d.name + ' (' + d.count + ')';
        if (d.id === s.settings.activeDeckId) opt.selected = true;
        selHomeDeck.appendChild(opt);
      }
      selHomeDeck.style.display = (s.settings.targetMode === 'cards' || s.settings.targetMode === 'combo') ? 'inline-block' : 'none';
    }
  }

  function renderStage() {
    const s = store.getState();
    const style = s.settings.drawStyle;
    const slotStage = $('stageSlot');
    const wheelStage = $('stageWheel');
    const cardStage = $('stageCard');
    const digitalStage = $('stageDigital');

    if (slotStage) slotStage.style.display = style === 'slot' ? 'flex' : 'none';
    wheelStage.style.display = style === 'wheel' ? 'flex' : 'none';
    cardStage.style.display = style === 'card' ? 'flex' : 'none';
    digitalStage.style.display = style === 'digital' ? 'flex' : 'none';

    const pool = buildStagePoolItems();

    if (style === 'slot' && slotCtrl) {
      slotCtrl.renderIdle(pool, s.settings.slotLayout || '3', s.settings.reelOrderMode || 'sequential');
    } else if (style === 'wheel' && wheelCtrl) {
      wheelCtrl.setItems(pool);
      wheelCtrl.resize();
    } else if (style === 'card') {
      cardDeckCtrl = CardsUI.renderDeck($('cardDeckContainer'), {
        slotCount: 12,
        poolCount: pool.length,
        onCardPick: (slotIndex) => triggerDraw({ slotIndex })
      });
    } else if (style === 'digital' && digitalCtrl) {
      const hint = pool.length > 0
        ? ('待抽項目共 ' + pool.length + ' 組，點擊下方按鈕開始')
        : '請先設定座號或匯入圖卡';
      digitalCtrl.renderIdle(pool.length > 0 ? 'LUCKY' : 'EMPTY', hint);
    }
  }

  function renderSeatsTab() {
    const s = store.getState();
    const presetsWrap = $('presetChips');
    if (presetsWrap) {
      presetsWrap.textContent = '';
      for (const p of s.presets) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-sm';
        b.textContent = p.name;
        b.addEventListener('click', () => {
          $('inputSeatExpr').value = p.expr;
          const res = store.applySeatExpression(p.expr);
          if (res.valid.length > 0) showToast('已套用「' + p.name + '」(' + res.valid.length + ' 號)');
        });
        presetsWrap.appendChild(b);
      }
    }

    const grid = $('seatGrid');
    if (grid) {
      grid.textContent = '';
      const drawnSet = new Set(s.seats.drawn);
      for (const seatNum of s.seats.active) {
        const chip = document.createElement('button');
        chip.type = 'button';
        const colorCls = drawnSet.has(seatNum) ? ' is-drawn' : (' seat-chip-colored seat-color-' + ((seatNum - 1) % 12));
        chip.className = 'seat-chip' + colorCls;
        chip.textContent = String(seatNum);
        chip.title = '點擊將 ' + seatNum + ' 號移至軟刪除回收桶（請假/停用）';
        chip.addEventListener('click', () => {
          if (isAnimating) return;
          store.excludeSeat(seatNum, '手動點擊停用');
          showToast('座號 ' + seatNum + ' 已移入回收桶（可隨時還原）');
        });
        grid.appendChild(chip);
      }
    }
  }

  function renderCardsTab() {
    const s = store.getState();
    const deckBtns = $('deckButtons');
    if (deckBtns) {
      deckBtns.textContent = '';
      const decks = store.getDecks();
      for (const d of decks) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-sm' + (d.id === s.settings.activeDeckId ? ' btn-primary' : '');
        b.dataset.deckId = d.id;
        b.textContent = '📂 ' + d.name + ' (' + d.count + ')';
        b.addEventListener('click', () => {
          if (isAnimating) return;
          if (slotCtrl) slotCtrl.markReset();
          store.setActiveDeck(d.id);
          showToast('已切換至「' + d.name + '」');
        });
        deckBtns.appendChild(b);
      }
    }

    const gallery = $('cardGallery');
    if (!gallery) return;
    gallery.textContent = '';

    const activeList = store.getDeckCards(s.settings.activeDeckId);
    if (activeList.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-stage-msg';
      empty.textContent = '目前沒有圖卡，請點上方按鈕從資料夾載入！';
      gallery.appendChild(empty);
      return;
    }

    for (const card of activeList) {
      const item = document.createElement('div');
      item.className = 'card-thumb-item' + (card.enabled ? '' : ' is-disabled');

      const img = document.createElement('img');
      img.className = 'card-thumb-img';
      img.src = card.dataUrl;
      img.alt = card.name;

      const nameEl = document.createElement('div');
      nameEl.className = 'card-thumb-name';
      nameEl.textContent = card.name;
      nameEl.title = card.name;

      const actions = document.createElement('div');
      actions.className = 'card-thumb-actions';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn btn-sm';
      toggleBtn.textContent = card.enabled ? '啟用中' : '已暫停';
      toggleBtn.addEventListener('click', () => {
        store.toggleCardEnabled(card.id);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger-outline';
      delBtn.textContent = '🗑️';
      delBtn.title = '軟刪除（可於回收桶還原）';
      delBtn.addEventListener('click', () => {
        store.softDeleteCard(card.id);
        showToast('圖卡「' + card.name + '」已移至回收桶');
      });

      actions.appendChild(toggleBtn);
      actions.appendChild(delBtn);

      item.appendChild(img);
      item.appendChild(nameEl);
      item.appendChild(actions);
      gallery.appendChild(item);
    }
  }

  function renderHistoryTab() {
    const s = store.getState();
    const list = $('historyList');
    if (!list) return;
    list.textContent = '';

    if (s.history.active.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-stage-msg';
      empty.textContent = '尚無抽籤紀錄，快來試試手氣！';
      list.appendChild(empty);
      return;
    }

    const styleNames = { slot: '🎪 趣味拉吧', wheel: '🎡 轉盤', card: '🃏 抽牌', digital: '⚡ 數位' };
    for (const h of s.history.active) {
      const row = document.createElement('div');
      row.className = 'history-item';

      const info = document.createElement('div');
      const val = document.createElement('div');
      val.className = 'history-val';

      const parts = [];
      if (h.seats && h.seats.length > 0) {
        parts.push('座號：' + h.seats.map(n => n + '號').join('、'));
      }
      if (h.cards && h.cards.length > 0) {
        parts.push('圖卡：' + h.cards.map(c => c.name).join('、'));
      }
      val.textContent = parts.join(' ｜ ') || '抽籤結果';

      const meta = document.createElement('div');
      meta.className = 'history-meta';
      const timeText = new Date(h.ts).toLocaleString('zh-TW', { hour12: false });
      meta.textContent = (styleNames[h.drawStyle] || h.drawStyle) + ' ・ ' + timeText;

      info.appendChild(val);
      info.appendChild(meta);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger-outline';
      delBtn.textContent = '🗑️';
      delBtn.title = '軟刪除這筆紀錄';
      delBtn.addEventListener('click', () => {
        store.softDeleteHistory(h.id);
        showToast('已移至回收桶（可隨時還原）');
      });

      row.appendChild(info);
      row.appendChild(delBtn);
      list.appendChild(row);
    }
  }

  function renderTrashModal() {
    const body = $('trashModalBody');
    if (!body) return;
    body.textContent = '';
    const trash = store.getTrashSummary();
    const total = trash.seats.length + trash.cards.length + trash.history.length;

    if (total === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-stage-msg';
      empty.textContent = '回收桶目前是空的 ✨';
      body.appendChild(empty);
      return;
    }

    function addSection(title, items, renderLabel, onRestore, onPurge) {
      if (items.length === 0) return;
      const card = document.createElement('div');
      card.className = 'section-card';
      const h = document.createElement('h4');
      h.className = 'section-title';
      h.textContent = title + ' (' + items.length + ')';
      card.appendChild(h);

      for (const it of items) {
        const row = document.createElement('div');
        row.className = 'history-item';
        row.style.marginBottom = '6px';

        const lbl = document.createElement('div');
        lbl.textContent = renderLabel(it);

        const btns = document.createElement('div');
        btns.style.display = 'flex';
        btns.style.gap = '6px';

        const rBtn = document.createElement('button');
        rBtn.type = 'button';
        rBtn.className = 'btn btn-sm btn-primary';
        rBtn.textContent = '♻️ 還原';
        rBtn.addEventListener('click', () => onRestore(it));

        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.className = 'btn btn-sm btn-danger-outline';
        pBtn.textContent = '清除';
        pBtn.addEventListener('click', () => onPurge(it));

        btns.appendChild(rBtn);
        btns.appendChild(pBtn);
        row.appendChild(lbl);
        row.appendChild(btns);
        card.appendChild(row);
      }
      body.appendChild(card);
    }

    addSection(
      '已停用座號',
      trash.seats,
      e => '座號 ' + e.seat + ' 號（' + e.reason + '）',
      e => { store.restoreSeat(e.seat); renderTrashModal(); showToast('已還原座號 ' + e.seat); },
      e => { store.purgeTrashedItem('seat', e.id); renderTrashModal(); }
    );

    addSection(
      '已軟刪除圖卡',
      trash.cards,
      c => '🖼️ ' + c.name,
      c => { store.restoreCard(c.id); renderTrashModal(); showToast('已還原圖卡「' + c.name + '」'); },
      async c => {
        store.purgeTrashedItem('card', c.id);
        await Idb.deleteCard(c.id);
        renderTrashModal();
      }
    );

    addSection(
      '已刪除抽籤紀錄',
      trash.history,
      h => {
        const sTxt = (h.seats || []).map(n => n + '號').join(',');
        const cTxt = (h.cards || []).map(c => c.name).join(',');
        return [sTxt, cTxt].filter(Boolean).join(' + ') || '紀錄';
      },
      h => { store.restoreHistory(h.id); renderTrashModal(); showToast('已還原抽籤紀錄'); },
      h => { store.purgeTrashedItem('history', h.id); renderTrashModal(); }
    );
  }

  function closeWinnerModal() {
    clearTimeout(winnerAutoCloseTimer);
    clearInterval(winnerCountdownInterval);
    winnerAutoCloseTimer = null;
    winnerCountdownInterval = null;
    const modal = $('winnerModal');
    if (modal) modal.classList.remove('is-open');
  }

  function showWinnerModal(drawRes) {
    closeWinnerModal();
    const showcase = $('winnerShowcase');
    if (!showcase) return;
    showcase.textContent = '';

    const seats = drawRes.pickedSeats || [];
    const cards = drawRes.pickedCards || [];
    const maxLen = Math.max(seats.length, cards.length, 1);

    for (let i = 0; i < maxLen; i++) {
      const box = document.createElement('div');
      box.className = 'winner-box is-rainbow-winner';
      if (seats[i] !== undefined) {
        const seatNum = seats[i];
        const sBadge = document.createElement('div');
        sBadge.className = 'winner-seat-badge seat-color-' + ((Math.abs(seatNum) - 1) % 12);
        sBadge.textContent = String(seatNum);
        const sCap = document.createElement('div');
        sCap.className = 'winner-seat-num';
        sCap.textContent = seatNum + ' 號';
        box.appendChild(sBadge);
        box.appendChild(sCap);
      }
      if (cards[i]) {
        const img = document.createElement('img');
        img.className = 'winner-card-img';
        img.src = cards[i].dataUrl;
        img.alt = cards[i].name;
        const title = document.createElement('div');
        title.className = 'winner-card-title';
        title.textContent = cards[i].name;
        box.appendChild(img);
        box.appendChild(title);
      }
      showcase.appendChild(box);
    }

    const sec = parseInt(store.getState().settings.winnerDisplaySec, 10);
    const displaySec = Number.isFinite(sec) ? sec : 5;
    const cdWrap = $('winnerCountdownWrap');
    const cdText = $('winnerCountdownText');
    const cdFill = $('winnerCountdownFill');

    if (displaySec > 0 && cdWrap && cdText && cdFill) {
      cdWrap.style.display = 'block';
      let remaining = displaySec;
      cdText.textContent = '⏱️ 放大展示剩餘 ' + remaining + ' 秒後自動關閉（點擊空白處或 ✕ 可立即關閉）';
      cdFill.style.transition = 'none';
      cdFill.style.width = '100%';
      void cdFill.offsetWidth;
      cdFill.style.transition = 'width ' + displaySec + 's linear';
      cdFill.style.width = '0%';

      winnerCountdownInterval = setInterval(() => {
        remaining--;
        if (remaining > 0) {
          cdText.textContent = '⏱️ 放大展示剩餘 ' + remaining + ' 秒後自動關閉（點擊空白處或 ✕ 可立即關閉）';
        }
      }, 1000);

      winnerAutoCloseTimer = setTimeout(() => {
        closeWinnerModal();
      }, displaySec * 1000);
    } else if (cdWrap) {
      cdWrap.style.display = 'none';
    }

    $('winnerModal').classList.add('is-open');
    Sound.fanfare(store.getState().settings.soundEnabled);
    launchConfetti();
  }

  function setBusy(busy) {
    isAnimating = busy;
    document.querySelectorAll('[data-draw-trigger]').forEach(b => {
      b.disabled = busy;
    });
    renderHeader();
  }

  function triggerDraw(opts) {
    if (isAnimating) return;
    const s = store.getState();
    const mode = s.settings.targetMode;
    const style = s.settings.drawStyle;
    const soundOn = s.settings.soundEnabled;

    const availSeats = store.getAvailableSeats();
    const availCards = store.getAvailableCards();

    if ((mode === 'seats' || mode === 'combo') && availSeats.length === 0) {
      showToast('座號已全部抽完，請點「重置已抽池」或開啟可重複抽取！');
      return;
    }
    if ((mode === 'cards' || mode === 'combo') && availCards.length === 0) {
      showToast('圖卡已全部抽完，請點「重置已抽池」或匯入更多圖卡！');
      return;
    }

    const drawRes = store.drawResults();
    if (!drawRes.ok) {
      showToast('目前無可抽取項目！');
      return;
    }

    // Build primary display item for animation
    const firstSeat = drawRes.pickedSeats[0];
    const firstCard = drawRes.pickedCards[0];
    const displayItem = {
      label: mode === 'seats'
        ? (firstSeat + ' 號')
        : mode === 'cards'
          ? (firstCard ? firstCard.name : '')
          : (firstSeat + '號 × ' + (firstCard ? firstCard.name : '')),
      sublabel: drawRes.pickedSeats.length > 1 || drawRes.pickedCards.length > 1
        ? ('本次共抽出 ' + Math.max(drawRes.pickedSeats.length, drawRes.pickedCards.length) + ' 組！')
        : '恭喜中獎！',
      dataUrl: firstCard ? firstCard.dataUrl : null
    };

    if (style === 'slot' && slotCtrl) {
      const layout = s.settings.slotLayout || '3';
      const prePool = buildStagePoolItemsForDraw(drawRes, mode, availSeats, availCards);
      const slotPool = prePool.items.map(it => Object.assign({}, it, {
        shortLabel: it.seat !== undefined ? String(it.seat) : undefined
      }));
      let targets = [];
      if (mode === 'seats') {
        targets = [0, 1, 2].map(i => {
          const seatVal = drawRes.pickedSeats[i] !== undefined ? drawRes.pickedSeats[i] : firstSeat;
          return { id: 'seat_' + seatVal, label: seatVal + ' 號', shortLabel: String(seatVal) };
        });
      } else if (mode === 'cards') {
        targets = [0, 1, 2].map(i => {
          const c = drawRes.pickedCards[i] || firstCard;
          return { id: c.id, label: c.name, dataUrl: c.dataUrl, showRawLabel: c.source === 'local' };
        });
      } else {
        const card1 = drawRes.pickedCards[1] || firstCard;
        targets = [
          { id: 'seat_' + firstSeat, label: firstSeat + ' 號', shortLabel: String(firstSeat) },
          { id: firstCard.id, label: firstCard.name, dataUrl: firstCard.dataUrl, showRawLabel: firstCard.source === 'local' },
          { id: card1.id, label: card1.name, dataUrl: card1.dataUrl, showRawLabel: card1.source === 'local' }
        ];
      }
      setBusy(true);
      Sound.leverPull(soundOn);
      slotCtrl.spin(slotPool, targets, layout, s.settings.reelOrderMode || 'sequential', {
        onTick: step => Sound.slotBlip(soundOn, step),
        onReelLock: r => Sound.reelLock(soundOn, r),
        onDone: () => {
          setBusy(false);
          // Update sidebars/pills/history WITHOUT resetting the landed slot reels!
          syncTheme();
          renderHeader();
          renderModeControls();
          renderSeatsTab();
          renderCardsTab();
          renderHistoryTab();
          setTimeout(() => showWinnerModal(drawRes), 320);
        }
      });
    } else if (style === 'wheel' && wheelCtrl) {
      // Find index in current wheel pool before renderAll removes it
      // Use wheel items matched by seat/card id, or inject if needed
      const prePool = buildStagePoolItemsForDraw(drawRes, mode, availSeats, availCards);
      wheelCtrl.setItems(prePool.items);
      setBusy(true);
      const ptr = $('wheelPointer');
      wheelCtrl.spinToIndex(prePool.targetIndex, s.settings.spinDurationMs, () => {
        Sound.tick(soundOn);
        if (ptr) {
          ptr.classList.add('is-ticking');
          setTimeout(() => ptr.classList.remove('is-ticking'), 70);
        }
      }, () => {
        setBusy(false);
        renderAll();
        showWinnerModal(drawRes);
      });
    } else if (style === 'card' && cardDeckCtrl) {
      setBusy(true);
      Sound.flip(soundOn);
      const slotIdx = (opts && typeof opts.slotIndex === 'number') ? opts.slotIndex : 0;
      cardDeckCtrl.flipSlot(slotIdx, displayItem);
      setTimeout(() => {
        setBusy(false);
        showWinnerModal(drawRes);
      }, 720);
    } else if (style === 'digital' && digitalCtrl) {
      setBusy(true);
      const prePool = buildStagePoolItemsForDraw(drawRes, mode, availSeats, availCards);
      digitalCtrl.spin(
        prePool.items,
        displayItem,
        2100,
        step => Sound.slotBlip(soundOn, step),
        () => {
          setBusy(false);
          renderAll();
          showWinnerModal(drawRes);
        }
      );
    }
  }

  function buildStagePoolItemsForDraw(drawRes, mode, availSeats, availCards) {
    let items = [];
    let targetIndex = 0;
    if (mode === 'seats') {
      items = availSeats.map(n => ({ id: 'seat_' + n, label: n + ' 號', seat: n }));
      targetIndex = Math.max(0, items.findIndex(x => x.seat === drawRes.pickedSeats[0]));
    } else if (mode === 'cards') {
      items = availCards.map(c => ({ id: c.id, label: c.name, dataUrl: c.dataUrl, showRawLabel: c.source === 'local' }));
      targetIndex = Math.max(0, items.findIndex(x => x.id === (drawRes.pickedCards[0] && drawRes.pickedCards[0].id)));
    } else {
      const seat0 = drawRes.pickedSeats[0];
      const card0 = drawRes.pickedCards[0];
      items = availSeats.slice(0, 24).map((n, idx) => {
        const c = availCards[idx % availCards.length];
        return { id: 'combo_' + n, seat: n, label: n + '號 × ' + c.name, dataUrl: c.dataUrl };
      });
      targetIndex = items.findIndex(x => x.seat === seat0);
      if (targetIndex === -1) {
        items.unshift({ id: 'combo_' + seat0, seat: seat0, label: seat0 + '號 × ' + (card0 ? card0.name : ''), dataUrl: card0 ? card0.dataUrl : null });
        targetIndex = 0;
      } else if (card0) {
        items[targetIndex].label = seat0 + '號 × ' + card0.name;
        items[targetIndex].dataUrl = card0.dataUrl;
      }
    }
    return { items, targetIndex };
  }

  async function importImageFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const validFiles = files.filter(f => Security.isAllowedImageFile(f.name, f.type));
    if (validFiles.length === 0) {
      showToast('未偵測到支援的圖檔 (.png / .jpg / .webp / .gif / .svg)');
      return;
    }

    const loaded = [];
    for (const file of validFiles) {
      try {
        const ext = Security.getFileExt(file.name);
        let dataUrl = '';
        if (ext === 'svg' || file.type === 'image/svg+xml') {
          const text = await file.text();
          const safeSvg = Security.sanitizeSvg(text);
          if (!safeSvg) continue;
          dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(safeSvg);
        } else {
          dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        }
        if (!Security.isSafeImageDataUrl(dataUrl)) continue;
        loaded.push({
          id: 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          name: Security.sanitizeLabel(Security.stripExt(file.name), 48),
          dataUrl,
          source: 'local',
          enabled: true
        });
      } catch (_) {}
    }

    if (loaded.length > 0) {
      const added = store.addLocalCards(loaded);
      await Idb.saveCards(added);
      showToast('成功匯入 ' + added.length + ' 張圖卡！（已安全快取於本機）');
      if (store.getState().settings.targetMode === 'seats') {
        store.updateSettings({ targetMode: 'cards' });
      }
    } else {
      showToast('圖卡讀取失敗，請確認檔案格式！');
    }
  }

  function exportHistoryCsv() {
    const rows = store.getState().history.active;
    if (rows.length === 0) {
      showToast('目前沒有可匯出的紀錄');
      return;
    }
    const header = ['時間', '模式', '樣式', '抽中座號', '抽中圖卡'];
    const lines = [header.join(',')];
    for (const h of rows) {
      const cols = [
        new Date(h.ts).toLocaleString('zh-TW', { hour12: false }),
        h.targetMode,
        h.drawStyle,
        (h.seats || []).join(' '),
        (h.cards || []).map(c => c.name).join(' ')
      ].map(v => '"' + String(v).replace(/"/g, '""') + '"');
      lines.push(cols.join(','));
    }
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, 'lucky_draw_history_' + new Date().toISOString().slice(0, 10) + '.csv');
    showToast('已匯出 CSV 抽籤紀錄！');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function syncWithGas(action) {
    const gasUrl = ($('inputGasUrl').value || '').trim();
    const sheetId = ($('inputSheetId').value || '').trim();
    const pin = ($('inputGasPin').value || '').trim();

    if (!Security.isValidGasUrl(gasUrl)) {
      showToast('請輸入合法的 Google Apps Script /exec 網址');
      return;
    }
    const whitelist = sheetId ? [sheetId] : store.getState().cloud.allowedSpreadsheetIds;
    if (!Security.isWhitelistedId(sheetId, whitelist)) {
      showToast('請輸入合法的試算表 ID 以鎖定白名單');
      return;
    }
    if (!pin) {
      showToast('請輸入管理員 PIN 碼（於雲端比對，不儲存在本機）');
      return;
    }

    store.setCloudConfig(gasUrl, whitelist);
    const statusEl = $('cloudStatus');
    statusEl.textContent = '連線驗證中…';

    try {
      const payload = {
        action,
        spreadsheetId: sheetId,
        pin,
        backupJson: action === 'push' ? store.exportBackup() : undefined
      };
      const resp = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json();
      if (!data || !data.ok) {
        statusEl.textContent = '雲端拒絕：' + (data && data.error ? data.error : '驗證失敗');
        return;
      }
      if (action === 'pull' && data.backupJson) {
        store.importBackup(data.backupJson);
        statusEl.textContent = '已從雲端試算表還原設定與紀錄！';
      } else {
        statusEl.textContent = '雲端同步成功（' + new Date().toLocaleTimeString('zh-TW') + '）';
      }
    } catch (err) {
      statusEl.textContent = '連線失敗：' + (err && err.message ? err.message : '網路錯誤');
    }
  }

  function renderAll() {
    syncTheme();
    renderHeader();
    renderModeControls();
    renderStage();
    renderSeatsTab();
    renderCardsTab();
    renderHistoryTab();
  }

  function bindEvents() {
    const selHomeDeck = $('selHomeDeck');
    if (selHomeDeck) {
      selHomeDeck.addEventListener('change', e => {
        if (isAnimating) return;
        const deckId = e.target.value;
        if (slotCtrl) slotCtrl.markReset();
        store.setActiveDeck(deckId);
        const found = store.getDecks().find(d => d.id === deckId);
        if (found) showToast('已切換圖卡資料夾：' + found.name);
      });
    }

    document.querySelectorAll('[data-slot-layout]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isAnimating) return;
        const layout = btn.dataset.slotLayout;
        const count = layout === '2' ? 2 : layout === '3' ? 3 : 1;
        if (slotCtrl) slotCtrl.markReset();
        store.updateSettings({ slotLayout: layout, drawCount: count });
      });
    });

    document.querySelectorAll('[data-reel-order]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isAnimating) return;
        const orderMode = btn.dataset.reelOrder;
        if (slotCtrl) {
          if (orderMode === 'random') slotCtrl.reshuffleStrips();
          else slotCtrl.markReset();
        }
        store.updateSettings({ reelOrderMode: orderMode });
        showToast(orderMode === 'random' ? '已切換為「隨機排列」並完成洗牌' : '已切換為「循序排列」');
      });
    });

    $('btnReshuffleReel').addEventListener('click', () => {
      if (isAnimating || !slotCtrl) return;
      slotCtrl.reshuffleStrips();
      Sound.flip(store.getState().settings.soundEnabled);
      renderStage();
      showToast('已重新隨機洗牌排列滾輪！');
    });

    $('btnOpenSettings').addEventListener('click', () => {
      $('settingsModal').classList.add('is-open');
    });
    $('btnCloseSettings').addEventListener('click', () => {
      $('settingsModal').classList.remove('is-open');
    });

    document.querySelectorAll('[data-target-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isAnimating) return;
        if (slotCtrl) slotCtrl.markReset();
        store.updateSettings({ targetMode: btn.dataset.targetMode });
      });
    });

    document.querySelectorAll('[data-draw-style]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isAnimating) return;
        if (slotCtrl) slotCtrl.markReset();
        store.updateSettings({ drawStyle: btn.dataset.drawStyle });
      });
    });

    $('chkAllowRepeat').addEventListener('change', e => {
      store.updateSettings({ allowRepeat: !!e.target.checked });
    });

    $('selDrawCount').addEventListener('change', e => {
      const cnt = parseInt(e.target.value, 10) || 1;
      const patch = { drawCount: cnt };
      if (store.getState().settings.drawStyle === 'slot') {
        if (cnt === 1 && store.getState().settings.slotLayout !== 'triple') patch.slotLayout = '1';
        else if (cnt === 2) patch.slotLayout = '2';
        else if (cnt >= 3) patch.slotLayout = '3';
        if (slotCtrl) slotCtrl.markReset();
      }
      store.updateSettings(patch);
    });

    $('selWinnerSec').addEventListener('change', e => {
      const sec = parseInt(e.target.value, 10);
      store.updateSettings({ winnerDisplaySec: Number.isFinite(sec) ? sec : 5 });
      showToast(sec > 0 ? ('已設定中獎放大展示 ' + sec + ' 秒') : '已設定中獎放大視窗需手動關閉');
    });

    $('btnResetPool').addEventListener('click', () => {
      if (isAnimating) return;
      if (slotCtrl) slotCtrl.markReset();
      store.resetDrawnPool();
      showToast('已重置本輪抽籤池，全部項目皆可重新抽取！');
    });

    document.querySelectorAll('[data-draw-trigger]').forEach(btn => {
      btn.addEventListener('click', () => triggerDraw());
    });

    $('btnShuffleDeck').addEventListener('click', () => {
      if (isAnimating || !cardDeckCtrl) return;
      Sound.flip(store.getState().settings.soundEnabled);
      cardDeckCtrl.shuffleAnim();
      showToast('已完成洗牌！');
    });

    $('btnUndo').addEventListener('click', () => {
      const label = store.undo();
      if (label) showToast('已復原：' + label);
    });

    $('btnSound').addEventListener('click', () => {
      const cur = store.getState().settings.soundEnabled;
      store.updateSettings({ soundEnabled: !cur });
    });

    const btnFullscreen = $('btnFullscreen');
    if (btnFullscreen) {
      const syncFullscreenUi = () => {
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        const active = !!fsEl || document.body.classList.contains('is-immersive-fullscreen');
        btnFullscreen.textContent = active ? '🗗 退出全螢幕' : '⛶ 全螢幕';
        btnFullscreen.classList.toggle('is-active', active);
        if (wheelCtrl && store.getState().settings.drawStyle === 'wheel') {
          setTimeout(() => wheelCtrl.resize(), 80);
        }
      };

      btnFullscreen.addEventListener('click', async () => {
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        const immersive = document.body.classList.contains('is-immersive-fullscreen');
        if (fsEl || immersive) {
          document.body.classList.remove('is-immersive-fullscreen');
          try {
            if (fsEl && document.exitFullscreen) await document.exitFullscreen();
            else if (fsEl && document.webkitExitFullscreen) document.webkitExitFullscreen();
          } catch (_) {}
          syncFullscreenUi();
          return;
        }
        document.body.classList.add('is-immersive-fullscreen');
        try {
          const rootEl = document.documentElement;
          if (rootEl.requestFullscreen) await rootEl.requestFullscreen();
          else if (rootEl.webkitRequestFullscreen) rootEl.webkitRequestFullscreen();
        } catch (_) {}
        syncFullscreenUi();
      });

      document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          document.body.classList.remove('is-immersive-fullscreen');
        }
        syncFullscreenUi();
      });
      document.addEventListener('webkitfullscreenchange', () => {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          document.body.classList.remove('is-immersive-fullscreen');
        }
        syncFullscreenUi();
      });
    }

    $('btnTheme').addEventListener('click', () => {
      const cur = store.getState().settings.theme;
      store.updateSettings({ theme: cur === 'dark' ? 'light' : 'dark' });
    });

    // Tabs
    document.querySelectorAll('[data-tab-btn]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tabBtn;
        document.querySelectorAll('[data-tab-btn]').forEach(b => b.classList.toggle('is-active', b === btn));
        document.querySelectorAll('[data-tab-pane]').forEach(p => p.classList.toggle('is-active', p.dataset.tabPane === target));
      });
    });

    // Seats Tab
    $('btnApplyRange').addEventListener('click', () => {
      const min = parseInt($('inputSeatMin').value, 10) || 1;
      const max = parseInt($('inputSeatMax').value, 10) || 30;
      const list = store.setSeatRange(min, max);
      $('inputSeatExpr').value = list[0] + '-' + list[list.length - 1];
      showToast('已更新座號範圍：' + list[0] + ' ~ ' + list[list.length - 1] + ' 號（共 ' + list.length + ' 人）');
    });

    $('btnApplyExpr').addEventListener('click', () => {
      const expr = $('inputSeatExpr').value;
      const res = store.applySeatExpression(expr);
      if (res.valid.length === 0) {
        showToast('請輸入 1-99 的有效座號或區間（例如 1-30 或 1, 5, 8-12）');
        return;
      }
      const warn = res.invalidTokens.length > 0 ? '（已略過無效項目：' + res.invalidTokens.join(',') + '）' : '';
      showToast('已套用 ' + res.valid.length + ' 個座號' + warn);
    });

    $('btnSavePreset').addEventListener('click', () => {
      const expr = $('inputSeatExpr').value.trim();
      const name = ($('inputPresetName').value || '').trim() || ('自訂 ' + expr);
      const saved = store.savePreset(name, expr);
      if (!saved) {
        showToast('請先輸入有效的 1-99 座號表達式');
        return;
      }
      $('inputPresetName').value = '';
      showToast('已儲存預設「' + saved.name + '」');
    });

    // Folder / Multi-file card import
    $('btnPickFolder').addEventListener('click', () => $('inputCardFolder').click());
    $('btnPickFiles').addEventListener('click', () => $('inputCardFiles').click());
    $('inputCardFolder').addEventListener('change', e => {
      importImageFiles(e.target.files);
      e.target.value = '';
    });
    $('inputCardFiles').addEventListener('change', e => {
      importImageFiles(e.target.files);
      e.target.value = '';
    });

    const dz = $('cardDropZone');
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('is-dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('is-dragover'));
    dz.addEventListener('drop', e => {
      e.preventDefault();
      dz.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files) importImageFiles(e.dataTransfer.files);
    });

    // History Tab
    $('btnExportCsv').addEventListener('click', exportHistoryCsv);
    $('btnClearHistory').addEventListener('click', () => {
      const n = store.clearHistorySoft();
      if (n > 0) showToast('已將 ' + n + ' 筆紀錄移至回收桶（可隨時還原）');
    });

    // Modals
    $('btnOpenTrash').addEventListener('click', () => {
      renderTrashModal();
      $('trashModal').classList.add('is-open');
    });
    $('btnCloseTrash').addEventListener('click', () => $('trashModal').classList.remove('is-open'));
    $('btnCloseWinner').addEventListener('click', closeWinnerModal);
    $('btnDrawAgainFromModal').addEventListener('click', () => {
      closeWinnerModal();
      triggerDraw();
    });

    $('btnCloudBackup').addEventListener('click', () => {
      const c = store.getState().cloud;
      $('inputGasUrl').value = c.gasUrl || '';
      $('inputSheetId').value = (c.allowedSpreadsheetIds && c.allowedSpreadsheetIds[0]) || '';
      $('cloudModal').classList.add('is-open');
    });
    $('btnCloseCloud').addEventListener('click', () => $('cloudModal').classList.remove('is-open'));

    $('btnExportJson').addEventListener('click', () => {
      const blob = new Blob([store.exportBackup()], { type: 'application/json' });
      downloadBlob(blob, 'lucky_picker_backup_' + new Date().toISOString().slice(0, 10) + '.json');
      showToast('已匯出 JSON 完整備份！');
    });
    $('btnImportJson').addEventListener('click', () => $('inputImportJson').click());
    $('inputImportJson').addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const text = await f.text();
        store.importBackup(text);
        showToast('備份還原成功！');
      } catch (_) {
        showToast('備份檔案格式無效！');
      }
      e.target.value = '';
    });

    $('btnGasPush').addEventListener('click', () => syncWithGas('push'));
    $('btnGasPull').addEventListener('click', () => syncWithGas('pull'));

    // Close modals when clicking backdrop
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) {
          if (backdrop.id === 'winnerModal') closeWinnerModal();
          else backdrop.classList.remove('is-open');
        }
      });
    });

    window.addEventListener('resize', () => {
      if (wheelCtrl && store.getState().settings.drawStyle === 'wheel') {
        wheelCtrl.resize();
      }
    });
  }

  async function init() {
    slotCtrl = SlotUI.createSlotController($('slotStageBox'), {
      onPull: () => triggerDraw()
    });
    wheelCtrl = WheelLib.createWheelController($('wheelCanvas'), { showImages: true });
    digitalCtrl = DigitalUI.createDigitalController($('digitalStageBox'));

    // Hydrate local cards from IndexedDB
    const idbCards = await Idb.loadAllCards();
    for (const row of idbCards) {
      store.hydrateLocalCardData(row.id, row.dataUrl);
    }

    store.subscribe(() => {
      if (!isAnimating) renderAll();
    });

    bindEvents();
    renderAll();

    // Register service worker only on http(s) origins (never file://)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
