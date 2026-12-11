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

    // Verify default startup page is 777 Fruit Slot Machine + 20 fruit cards
    const slotVisible = await page.isVisible('#stageSlot');
    assert.equal(slotVisible, true, 'Default startup page should be 777 Fruit Slot Machine');
    const pillCardsInit = await page.textContent('#pillCards');
    assert.ok(pillCardsInit.includes('20 / 20'), 'Expected 20 / 20 fruit cards on startup, got ' + pillCardsInit);

    const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(overflowDesktop, false, 'Desktop should have no horizontal overflow');

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_desktop_slot.png'), fullPage: false });
    }

    // Test 1種 / 2種並列 / 3種並列 layouts on Slot Machine
    await page.click('[data-slot-layout="1"]');
    assert.equal(await page.locator('.slot-reel-window').count(), 1, '1種 layout should show 1 reel');
    await page.click('[data-slot-layout="2"]');
    assert.equal(await page.locator('.slot-reel-window').count(), 2, '2種 layout should show 2 reels');
    await page.click('[data-slot-layout="3"]');
    assert.equal(await page.locator('.slot-reel-window').count(), 3, '3種 layout should show 3 reels');

    // Set spotlight timer to 2s to verify configurable auto-close end-to-end
    await page.selectOption('#selWinnerSec', '2');

    // Pull the right-side lever on the 777 Fruit Slot Machine!
    await page.click('.slot-lever-btn');
    await page.waitForSelector('#winnerModal.is-open', { timeout: 9000 });
    const slotWinnerText = await page.textContent('#winnerShowcase');
    assert.ok(slotWinnerText.trim().length > 0, 'Slot winner modal should display drawn fruit card');

    // Verify landed reels did NOT swap to another card after stopping!
    const landedLabels = await page.evaluate(() => Array.from(document.querySelectorAll('.slot-reel-track')).map(t => t.dataset.landedLabel));
    assert.equal(landedLabels.length, 3);
    for (const lbl of landedLabels) {
      assert.ok(lbl && slotWinnerText.includes(lbl), 'Landed reel label "' + lbl + '" must match winner modal without swapping');
    }
    const cdVisible = await page.isVisible('#winnerCountdownWrap');
    assert.equal(cdVisible, true, 'Winner spotlight countdown bar should be visible');

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_winner_modal.png'), fullPage: false });
    }

    // Wait 2.5s and verify Winner Modal auto-closes cleanly!
    await page.waitForTimeout(2500);
    const stillOpen = await page.evaluate(() => document.getElementById('winnerModal').classList.contains('is-open'));
    assert.equal(stillOpen, false, 'Winner modal should auto-close after configured seconds');

    // Restore default 5s setting & 1-count for remaining tests
    await page.selectOption('#selWinnerSec', '5');
    await page.selectOption('#selDrawCount', '1');

    // Switch to Seats 1-99 + Wheel mode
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
    await page.waitForTimeout(200);

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_desktop_wheel.png'), fullPage: false });
    }

    // Soft-delete seat #5 and restore via Trash modal
    await page.click('.seat-chip:has-text("5")');
    const trashBadge = await page.textContent('#trashCountBadge');
    assert.equal(trashBadge.trim(), '1');
    await page.click('#btnOpenTrash');
    await page.waitForSelector('#trashModal.is-open');
    await page.click('#trashModalBody button:has-text("還原")');
    await page.click('#btnCloseTrash');
    const pillRestored = await page.textContent('#pillSeats');
    assert.ok(pillRestored.includes('12 / 12'), 'Seat 5 should be restored');

    // Spin Wheel
    await page.click('#btnSpinWheel');
    await page.waitForSelector('#winnerModal.is-open', { timeout: 9000 });
    await page.click('#btnCloseWinner');

    // Switch to Cards + Flip Card mode & test folder/file upload (20 -> 21 cards; note 3 cards were drawn in 3種並列 slot)
    await page.click('[data-target-mode="cards"]');
    await page.click('[data-draw-style="card"]');
    await page.click('[data-tab-btn="cards"]');
    await page.setInputFiles('#inputCardFiles', [path.join(ROOT, 'icon-192.png')]);
    await page.waitForTimeout(300);
    const pillCardsAfter = await page.textContent('#pillCards');
    assert.ok(pillCardsAfter.includes('18 / 21'), 'Expected 18 / 21 cards after 3 slot draws + 1 upload, got ' + pillCardsAfter);

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_card_flip_mode.png'), fullPage: false });
    }

    await page.click('.flip-card >> nth=0');
    await page.waitForSelector('#winnerModal.is-open', { timeout: 5000 });
    await page.click('#btnCloseWinner');

    // Switch to Combo + Digital mode + Dark Theme
    await page.click('[data-target-mode="combo"]');
    await page.click('[data-draw-style="digital"]');
    await page.click('#btnTheme');
    await page.click('#btnStartDigital');
    await page.waitForSelector('#winnerModal.is-open', { timeout: 7000 });
    await page.click('#btnCloseWinner');

    if (saveShots) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'screen_digital_dark.png'), fullPage: false });
    }

    // Verify 4 draw history records (wait briefly if any modal close animation)
    await page.waitForTimeout(150);
    await page.click('#btnTheme');
    await page.click('[data-tab-btn="history"]');
    const historyCount = await page.locator('#historyList .history-item').count();
    assert.equal(historyCount, 4, 'Should have 4 draw history records');

    await context.close();

    // 2. iPad Portrait Viewport Check (768x1024) showing default 777 Fruit Slot
    const ipadCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const ipadPage = await ipadCtx.newPage();
    ipadPage.on('pageerror', err => errors.push('IPAD_PAGEERROR: ' + err.message));
    await ipadPage.goto(INDEX_URL, { waitUntil: 'load' });
    await ipadPage.waitForTimeout(250);
    const overflowIpad = await ipadPage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(overflowIpad, false, 'iPad portrait should have no horizontal overflow');
    if (saveShots) {
      await ipadPage.screenshot({ path: path.join(SHOT_DIR, 'screen_ipad_portrait.png'), fullPage: false });
    }
    await ipadCtx.close();

    // 3. iPhone Portrait Viewport Check (390x844) showing default 777 Fruit Slot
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
    console.log('ALL E2E TESTS PASSED (777 Slot Startup, 20 Bilingual Fruit Cards, Desktop file://, iPad 768x1024, iPhone 390x844, Wheel, Card Flip, Digital, Soft-Delete/Restore, Folder Upload)');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('E2E FAILED:', err);
  process.exit(1);
});
