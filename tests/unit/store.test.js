'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const StoreLib = require('../../src/js/store.js');
const { scanCardDecks, scanCardsFolder } = require('../../scripts/build_standalone.js');

function createMemStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test('store separates independent card decks, defaults to 12-card deck, and draws without replacement', () => {
  const storage = createMemStorage();
  const scanned = scanCardDecks(path.resolve(__dirname, '../../cards'));
  assert.equal(scanned.decks.length, 3, 'Should have 3 independent bundled card decks');
  assert.equal(scanned.decks[0].id, '童小點地圖物品圖卡 (修12)');
  assert.equal(scanned.decks[0].count, 12);
  assert.equal(scanned.decks[1].id, '水果範例圖卡');
  assert.equal(scanned.decks[1].count, 20);
  assert.equal(scanned.decks[2].id, '童小點地圖物品圖卡');
  assert.equal(scanned.decks[2].count, 17);

  const store = StoreLib.createStore({ storage, bundledDecks: scanned.decks, bundledCards: scanned.cards });
  assert.equal(store.getState().settings.drawStyle, 'slot');
  assert.equal(store.getState().settings.targetMode, 'cards');
  assert.equal(store.getState().settings.activeDeckId, '童小點地圖物品圖卡 (修12)');
  assert.equal(store.getActiveCards().length, 12);

  assert.equal(store.setActiveDeck('童小點地圖物品圖卡'), true);
  assert.equal(store.getActiveCards().length, 17);
  assert.equal(store.setActiveDeck('水果範例圖卡'), true);
  assert.equal(store.getActiveCards().length, 20);
  assert.equal(store.setActiveDeck('童小點地圖物品圖卡 (修12)'), true);
  assert.equal(store.getActiveCards().length, 12);
  assert.equal(store.getState().settings.slotLayout, '3');
  assert.equal(store.getState().settings.drawCount, 3);
  assert.equal(store.getState().settings.winnerDisplaySec, 5);

  // Legacy storage without deckSchemaVersion upgrades to 12-card default once
  const legacyStorage = createMemStorage();
  legacyStorage.setItem('lucky_picker_state_v4', JSON.stringify({
    settings: { activeDeckId: '水果範例圖卡' }
  }));
  const migratedStore = StoreLib.createStore({ storage: legacyStorage, bundledDecks: scanned.decks, bundledCards: scanned.cards });
  assert.equal(migratedStore.getState().settings.activeDeckId, '童小點地圖物品圖卡 (修12)');
  assert.equal(migratedStore.getState().settings.deckSchemaVersion, 2);
  migratedStore.setActiveDeck('水果範例圖卡');
  const persistedStore = StoreLib.createStore({ storage: legacyStorage, bundledDecks: scanned.decks, bundledCards: scanned.cards });
  assert.equal(persistedStore.getState().settings.activeDeckId, '水果範例圖卡');

  store.updateSettings({ targetMode: 'seats', drawCount: 1 });
  store.setSeatRange(1, 5);
  assert.equal(store.getAvailableSeats().length, 5);

  const r1 = store.drawResults();
  assert.equal(r1.ok, true);
  assert.equal(r1.pickedSeats.length, 1);
  assert.equal(store.getAvailableSeats().length, 4);

  store.resetDrawnPool();
  assert.equal(store.getAvailableSeats().length, 5);

  // Persistence check
  const store2 = StoreLib.createStore({ storage, bundledDecks: scanned.decks, bundledCards: scanned.cards });
  assert.equal(store2.getState().history.active.length, 1);
});

test('soft-delete & restore works for seats, cards, history, and undo', () => {
  const storage = createMemStorage();
  const scanned = scanCardDecks(path.resolve(__dirname, '../../cards'));
  const store = StoreLib.createStore({ storage, bundledDecks: scanned.decks, bundledCards: scanned.cards });

  // Seat soft delete & restore
  assert.equal(store.excludeSeat(7, '請假'), true);
  assert.equal(store.getState().seats.active.includes(7), false);
  assert.equal(store.getTrashSummary().seats.length, 1);
  assert.equal(store.restoreSeat(7), true);
  assert.equal(store.getState().seats.active.includes(7), true);

  // Card soft delete & restore
  const firstCardId = scanned.cards[0].id;
  assert.equal(store.softDeleteCard(firstCardId), true);
  assert.equal(store.getTrashSummary().cards.length, 1);
  assert.equal(store.restoreCard(firstCardId), true);
  assert.equal(store.getTrashSummary().cards.length, 0);

  // History soft delete & undo
  store.drawResults();
  const histId = store.getState().history.active[0].id;
  assert.equal(store.softDeleteHistory(histId), true);
  assert.equal(store.getState().history.active.length, 0);
  assert.equal(store.getTrashSummary().history.length, 1);
  assert.ok(store.undo());
  assert.equal(store.getState().history.active.length, 1);
});

test('combo mode draws both seat and card simultaneously', () => {
  const storage = createMemStorage();
  const scanned = scanCardDecks(path.resolve(__dirname, '../../cards'));
  const store = StoreLib.createStore({ storage, bundledDecks: scanned.decks, bundledCards: scanned.cards });
  store.updateSettings({ targetMode: 'combo', drawCount: 2 });
  const res = store.drawResults();
  assert.equal(res.ok, true);
  assert.equal(res.pickedSeats.length, 2);
  assert.equal(res.pickedCards.length, 2);
});

test('slot easing curve starts slow, accelerates in middle, and glides slowly to stop', () => {
  const SlotUI = require('../../src/js/slot.js');
  const ease = SlotUI.easeSlowFastSlow;
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);

  const startSpeed = (ease(0.1) - ease(0)) / 0.1;
  const midSpeed = (ease(0.4) - ease(0.25)) / 0.15;
  const endSpeed = (ease(1.0) - ease(0.85)) / 0.15;

  assert.ok(midSpeed > startSpeed * 2, 'Middle should be significantly faster than slow start');
  assert.ok(midSpeed > endSpeed * 4, 'End tail should glide slowly compared to middle');
});

test('buildCircularTrackItems preserves authentic above and below neighbors with wrap-around', () => {
  const SlotUI = require('../../src/js/slot.js');
  const strip = Array.from({ length: 20 }, (_, i) => ({ id: 'c' + (i + 1), label: 'Card_' + (i + 1) }));

  // Stop at first item -> above is Card_20, below is Card_2
  const atFirst = SlotUI.buildCircularTrackItems(strip, strip[0], 22);
  assert.equal(atFirst.above.label, 'Card_20');
  assert.equal(atFirst.center.label, 'Card_1');
  assert.equal(atFirst.below.label, 'Card_2');

  // Stop at Card_11 (index 10) -> above is Card_10, below is Card_12
  const atMid = SlotUI.buildCircularTrackItems(strip, strip[10], 22);
  assert.equal(atMid.above.label, 'Card_10');
  assert.equal(atMid.center.label, 'Card_11');
  assert.equal(atMid.below.label, 'Card_12');

  // Stop at last item (index 19) -> above is Card_19, below is Card_1
  const atLast = SlotUI.buildCircularTrackItems(strip, strip[19], 22);
  assert.equal(atLast.above.label, 'Card_19');
  assert.equal(atLast.center.label, 'Card_20');
  assert.equal(atLast.below.label, 'Card_1');
});

test('standalone index.html exists and contains zero external script/stylesheet URLs or forbidden words', () => {
  const htmlPath = path.resolve(__dirname, '../../index.html');
  assert.equal(fs.existsSync(htmlPath), true);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.includes('window.__BUNDLED_CARDS__'));
  assert.equal(/<script[^>]+src=["']https?:/i.test(html), false);
  assert.equal(/<link[^>]+href=["']https?:/i.test(html), false);

  const uiOnly = html
    .replace(/window\.__BUNDLED_DECKS__\s*=\s*\[[\s\S]*?\];/, '')
    .replace(/window\.__BUNDLED_CARDS__\s*=\s*\[[\s\S]*?\];/, '')
    .replace(/data:image\/[^"']+/g, '')
    .replace(/if\s*\(a\.slotLayout\s*===\s*'777'\)/g, '');
  assert.equal(/777/.test(uiOnly), false, 'UI must not contain 777');
  assert.equal(/水果/.test(uiOnly), false, 'UI must not contain 水果');
});
