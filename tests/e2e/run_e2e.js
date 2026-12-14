'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '../..');
const INDEX_URL = pathToFileURL(path.join(ROOT, 'index.html')).href;
const SHOT_DIR = path.join(ROOT, 'docs', 'images');

function findBrowserPath() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Edge or Chrome executable not found');
}

async function run() {
  const saveShots = process.argv.includes('--screenshots');
  if (saveShots && !fs.existsSync(SHOT_DIR)) {
    fs.mkdirSync(SHOT_DIR, { recursive: true });
  }

  const browser = await chromium.launch({
    executablePath: findBrowserPath(),
    headless: true
  });

  const errors = [];

  try {
    // 1. Desktop E2E on file:// standalone index.html
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();
    page.on('pageerror', err => errors.push('PAGEERROR: ' + err.message));
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push('CONSOLE_ERROR: ' + msg.text());
    });

    await page.goto(INDEX_URL, { waitUntil: 'load' });
    await page.waitForTimeout(200);

    // Verify clean focused homepage & playful educational title without 777/水果
    const pageTitle = await page.title();
    assert.ok(pageTitle.includes('魔法驚喜抽抽樂'));
    assert.equal(/777|水果/.test(pageTitle), false);

    const slotVisible = await page.isVisible('#stageSlot');
    assert.equal(slotVisible, true, 'Default startup page should be the Slot stage');
    const pillCardsInit = await page.textContent('#pillCards');
    assert.ok(pillCardsInit.includes('12 / 12'), 'Expected 12 / 12 default cards on startup, got ' + pillCardsInit);

    const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(overflowDesktop, false, 'Desktop should have no horizontal overflow');

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_desktop_slot.png'), fullPage: false });
    }

    // Open Settings Gear -> test switching independent card folders & slot layouts
    await page.click('#btnOpenSettings');
    await page.waitForSelector('#settingsModal.is-open');
    const deckOptions = await page.locator('#selHomeDeck option').allTextContents();
    assert.ok(deckOptions.some(t => t.includes('童小點地圖物品圖卡 (修12) (12)')), 'Should list 童小點地圖物品圖卡 (修12) (12)');
    assert.ok(deckOptions.some(t => t.includes('水果範例圖卡 (20)')), 'Should list 水果範例圖卡 (20)');
    assert.ok(deckOptions.some(t => t.includes('童小點地圖物品圖卡 (17)')), 'Should list 童小點地圖物品圖卡 (17)');

    await page.selectOption('#selHomeDeck', '童小點地圖物品圖卡');
    await page.waitForTimeout(200);
    const pillMapDeck = await page.textContent('#pillCards');
    assert.ok(pillMapDeck.includes('17 / 17'), 'Expected 17 / 17 for 童小點地圖物品圖卡, got ' + pillMapDeck);
    await page.click('#btnCloseSettings');
    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_map_deck_slot.png'), fullPage: false });
    }
    await page.click('#btnOpenSettings');
    await page.selectOption('#selHomeDeck', '水果範例圖卡');
    await page.waitForTimeout(150);
    const pillFruitDeck = await page.textContent('#pillCards');
    assert.ok(pillFruitDeck.includes('20 / 20'), 'Expected 20 / 20 for 水果範例圖卡, got ' + pillFruitDeck);
    await page.selectOption('#selHomeDeck', '童小點地圖物品圖卡 (修12)');
    await page.waitForTimeout(150);

    // Test 1格 / 2格並列 / 3格並列 / 三連驚喜 layouts on Slot Machine inside Settings
    await page.click('[data-slot-layout="1"]');
    assert.equal(await page.locator('.slot-reel-window').count(), 1, '1格 layout should show 1 reel');
    await page.click('[data-slot-layout="2"]');
    assert.equal(await page.locator('.slot-reel-window').count(), 2, '2格 layout should show 2 reels');
    await page.click('[data-slot-layout="triple"]');
    assert.equal(await page.locator('.slot-reel-window').count(), 3, 'triple layout should show 3 reels');
    await page.click('[data-slot-layout="3"]');
    assert.equal(await page.locator('.slot-reel-window').count(), 3, '3格 layout should show 3 reels');

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_advanced_settings.png'), fullPage: false });
    }
    await page.selectOption('#selWinnerSec', '2');
    await page.click('#btnCloseSettings');

    // Pull the right-side lever and verify ~5s spin + rainbow borders + zero card-swap + auto-close
    const t0 = Date.now();
    await page.click('.slot-lever-btn');
    await page.waitForSelector('#winnerModal.is-open', { timeout: 9000 });
    const elapsedMs = Date.now() - t0;
    assert.ok(elapsedMs >= 4600, 'Slot spin should take ~5s, elapsed=' + elapsedMs);

    const slotWinnerText = await page.textContent('#winnerShowcase');
    assert.ok(slotWinnerText.trim().length > 0, 'Slot winner modal should display drawn cards');

    // Verify rainbow borders (七彩框) on winning reel windows and winner modal boxes
    const rainbowReels = await page.locator('.slot-reel-window.is-winner-rainbow').count();
    assert.equal(rainbowReels, 3, 'All 3 winning reels should have rainbow frame');
    const rainbowBoxes = await page.locator('.winner-box.is-rainbow-winner').count();
    assert.equal(rainbowBoxes, 3, 'All 3 winner spotlight boxes should have rainbow frame');

    // Verify landed reels did NOT swap to another card after stopping, AND verify true sequential above/below neighbors!
    const reelStates = await page.evaluate(() => Array.from(document.querySelectorAll('.slot-reel-track')).map(t => ({
      above: t.dataset.aboveLabel,
      center: t.dataset.landedLabel,
      below: t.dataset.belowLabel
    })));
    assert.equal(reelStates.length, 3);
    const orderedNames = fs.readdirSync(path.join(ROOT, 'cards', '童小點地圖物品圖卡 (修12)'))
      .filter(f => f.endsWith('.webp'))
      .sort((a, b) => a.localeCompare(b, 'zh-Hant'))
      .map(f => f.replace(/\.webp$/, ''));
    for (const st of reelStates) {
      assert.ok(st.center && slotWinnerText.includes(st.center), 'Landed reel label "' + st.center + '" must match winner modal without swapping');
      const idx = orderedNames.indexOf(st.center);
      assert.ok(idx !== -1, 'Card should exist in ordered deck');
      const expectedAbove = orderedNames[(idx - 1 + orderedNames.length) % orderedNames.length];
      const expectedBelow = orderedNames[(idx + 1) % orderedNames.length];
      assert.equal(st.above, expectedAbove, 'Above neighbor must be real previous card');
      assert.equal(st.below, expectedBelow, 'Below neighbor must be real next card');
    }

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_winner_modal.png'), fullPage: false });
    }

    // Wait 2.5s and verify Winner Modal auto-closes cleanly!
    await page.waitForTimeout(2500);
    const stillOpen = await page.evaluate(() => document.getElementById('winnerModal').classList.contains('is-open'));
    assert.equal(stillOpen, false, 'Winner modal should auto-close after configured seconds');

    // Also test toggling Random Reel Order (隨機排列) inside Advanced Settings
    await page.click('#btnOpenSettings');
    await page.click('[data-reel-order="random"]');
    assert.equal(await page.isVisible('#btnReshuffleReel'), true, 'Reshuffle button should appear in random mode');
    await page.click('#btnReshuffleReel');
    await page.click('[data-reel-order="sequential"]');
    await page.click('#btnCloseSettings');

    // Verify seat badges have distinct seat-color-* classes and large readable font in Slot mode
    await page.click('#btnOpenSettings');
    await page.click('[data-tab-btn="mode"]');
    await page.click('[data-target-mode="seats"]');
    await page.click('[data-draw-style="slot"]');
    await page.click('#btnCloseSettings');
    await page.waitForTimeout(200);
    const seatColorClasses = await page.evaluate(() => Array.from(document.querySelectorAll('.slot-cell-num')).map(el => el.className));
    assert.ok(new Set(seatColorClasses).size >= 3, 'Seat badges should have distinct color backgrounds');
    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_slot_seats_colorful.png'), fullPage: false });
    }

    // Open Advanced Settings -> switch to Seats 1-99 + Wheel mode
    await page.click('#btnOpenSettings');
    await page.selectOption('#selWinnerSec', '5');
    await page.selectOption('#selDrawCount', '1');
    await page.click('[data-target-mode="seats"]');
    await page.click('[data-draw-style="wheel"]');
    await page.click('[data-tab-btn="seats"]');

    await page.fill('#inputSeatMin', '1');
    await page.fill('#inputSeatMax', '99');
    await page.click('#btnApplyRange');
    const pill99 = await page.textContent('#pillSeats');
    assert.ok(pill99.includes('99 / 99'), 'Expected 99 / 99 seats, got ' + pill99);

    await page.fill('#inputSeatMin', '1');
    await page.fill('#inputSeatMax', '12');
    await page.click('#btnApplyRange');

    // Soft-delete seat #5 and restore via Trash modal inside History tab
    await page.click('.seat-chip:has-text("5")');
    const trashBadge = await page.textContent('#trashCountBadge');
    assert.equal(trashBadge.trim(), '1');
    await page.click('[data-tab-btn="history"]');
    await page.click('#btnOpenTrash');
    await page.waitForSelector('#trashModal.is-open');
    await page.click('#trashModalBody button:has-text("還原")');
    await page.click('#btnCloseTrash');
    const pillRestored = await page.textContent('#pillSeats');
    assert.ok(pillRestored.includes('12 / 12'), 'Seat 5 should be restored');

    await page.click('#btnCloseSettings');
    await page.waitForTimeout(200);
    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_desktop_wheel.png'), fullPage: false });
    }

    // Spin Wheel
    await page.click('#btnSpinWheel');
    await page.waitForSelector('#winnerModal.is-open', { timeout: 9000 });
    await page.click('#btnCloseWinner');

    // Open Advanced Settings -> Cards + Flip Card mode + folder upload creates independent 'local' deck (1 card)
    await page.click('#btnOpenSettings');
    await page.click('[data-tab-btn="mode"]');
    await page.click('[data-target-mode="cards"]');
    await page.click('[data-draw-style="card"]');
    await page.click('[data-tab-btn="cards"]');
    await page.setInputFiles('#inputCardFiles', [path.join(ROOT, 'icon-192.png')]);
    await page.waitForTimeout(300);
    const pillCardsAfter = await page.textContent('#pillCards');
    assert.ok(pillCardsAfter.includes('1 / 1'), 'Uploaded folder creates independent local deck (1 / 1), got ' + pillCardsAfter);
    // Switch back to 水果範例圖卡 so remaining test draws cleanly
    await page.click('#deckButtons button:has-text("水果範例圖卡")');
    await page.click('#btnCloseSettings');

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_card_flip_mode.png'), fullPage: false });
    }

    await page.click('.flip-card >> nth=0');
    await page.waitForSelector('#winnerModal.is-open', { timeout: 5000 });
    await page.click('#btnCloseWinner');

    // Open Advanced Settings -> Combo + Digital + Dark Theme
    await page.click('#btnOpenSettings');
    await page.click('[data-tab-btn="mode"]');
    await page.click('[data-target-mode="combo"]');
    await page.click('[data-draw-style="digital"]');
    await page.click('#btnTheme');
    await page.click('#btnCloseSettings');

    await page.click('#btnStartDigital');
    await page.waitForSelector('#winnerModal.is-open', { timeout: 7000 });
    await page.click('#btnCloseWinner');

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_digital_dark.png'), fullPage: false });
    }

    // Verify 4 draw history records
    await page.click('#btnOpenSettings');
    await page.click('[data-tab-btn="history"]');
    const historyCount = await page.locator('#historyList .history-item').count();
    assert.equal(historyCount, 4, 'Should have 4 draw history records');
    await page.click('#btnCloseSettings');

    await context.close();

    // 2. iPad Portrait Viewport Check (768x1024) & Full-Screen Kiosk Verification
    const ipadCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const ipadPage = await ipadCtx.newPage();
    ipadPage.on('pageerror', err => errors.push('IPAD_PAGEERROR: ' + err.message));
    await ipadPage.goto(INDEX_URL, { waitUntil: 'load' });
    await ipadPage.waitForTimeout(250);
    const ipadPortraitMetrics = await ipadPage.evaluate(() => {
      const slot = document.querySelector('.slot-machine-wrap').getBoundingClientRect();
      const cardImg = document.querySelector('.slot-cell-img').getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        slotWidthRatio: slot.width / window.innerWidth,
        slotHeightRatio: slot.height / window.innerHeight,
        cardHeight: cardImg.height
      };
    });
    assert.equal(ipadPortraitMetrics.overflow, false, 'iPad portrait should have no horizontal overflow');
    assert.ok(ipadPortraitMetrics.slotWidthRatio >= 0.94, 'iPad portrait slot machine should span >=94% width, got ' + ipadPortraitMetrics.slotWidthRatio);
    assert.ok(ipadPortraitMetrics.slotHeightRatio >= 0.94, 'iPad portrait slot machine should span >=94% height, got ' + ipadPortraitMetrics.slotHeightRatio);
    assert.ok(ipadPortraitMetrics.cardHeight >= 220, 'iPad portrait card image should be >=220px tall, got ' + ipadPortraitMetrics.cardHeight);
    if (saveShots) {
      await ipadPage.screenshot({ path: path.join(SHOT_DIR, 'screen_ipad_portrait.png'), fullPage: false });
    }
    await ipadCtx.close();

    // 2b. iPad Landscape Viewport Check (1024x768) + Giant Readable Cards + Fullscreen Toggle inside Settings
    const ipadLandCtx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    const ipadLandPage = await ipadLandCtx.newPage();
    ipadLandPage.on('pageerror', err => errors.push('IPAD_LAND_PAGEERROR: ' + err.message));
    await ipadLandPage.goto(INDEX_URL, { waitUntil: 'load' });
    await ipadLandPage.waitForTimeout(250);
    const ipadLandMetrics = await ipadLandPage.evaluate(() => {
      const slot = document.querySelector('.slot-machine-wrap').getBoundingClientRect();
      const cardImg = document.querySelector('.slot-cell-img').getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        slotWidthRatio: slot.width / window.innerWidth,
        slotHeightRatio: slot.height / window.innerHeight,
        cardHeight: cardImg.height
      };
    });
    assert.equal(ipadLandMetrics.overflow, false, 'iPad landscape should have no horizontal overflow');
    assert.ok(ipadLandMetrics.slotWidthRatio >= 0.95, 'iPad landscape slot machine should span >=95% width, got ' + ipadLandMetrics.slotWidthRatio);
    assert.ok(ipadLandMetrics.slotHeightRatio >= 0.94, 'iPad landscape slot machine should span >=94% height, got ' + ipadLandMetrics.slotHeightRatio);
    assert.ok(ipadLandMetrics.cardHeight >= 260, 'iPad landscape card image should be >=260px tall, got ' + ipadLandMetrics.cardHeight);
    if (saveShots) {
      await ipadLandPage.screenshot({ path: path.join(SHOT_DIR, 'screen_ipad_landscape.png'), fullPage: false });
    }
    await ipadLandPage.click('#btnOpenSettings');
    await ipadLandPage.click('#btnFullscreen');
    await ipadLandPage.waitForTimeout(150);
    const isImmersive = await ipadLandPage.evaluate(() => document.body.classList.contains('is-immersive-fullscreen'));
    assert.equal(isImmersive, true, 'Fullscreen button should activate immersive full-screen mode');
    await ipadLandPage.click('#btnFullscreen');
    await ipadLandPage.click('#btnCloseSettings');
    await ipadLandCtx.close();

    // 3. iPhone Portrait Viewport Check (390x844)
    const iphoneCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const iphonePage = await iphoneCtx.newPage();
    iphonePage.on('pageerror', err => errors.push('IPHONE_PAGEERROR: ' + err.message));
    await iphonePage.goto(INDEX_URL, { waitUntil: 'load' });
    await iphonePage.waitForTimeout(250);
    const overflowIphone = await iphonePage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(overflowIphone, false, 'iPhone portrait should have no horizontal overflow');
    if (saveShots) {
      await iphonePage.screenshot({ path: path.join(SHOT_DIR, 'screen_iphone_portrait.png'), fullPage: false });
    }
    await iphoneCtx.close();

    assert.equal(errors.length, 0, 'Console/Page errors occurred:\n' + errors.join('\n'));
    console.log('ALL E2E TESTS PASSED (Focused Home, 5s Slow-Fast-Slow Glide, Rainbow Frame, Advanced Settings, Desktop/iPad/iPhone, file://)');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('E2E FAILED:', err);
  process.exit(1);
});
