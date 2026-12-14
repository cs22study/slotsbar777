'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Security = require('../src/js/security.js');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const CARDS_DIR = path.join(ROOT, 'cards');

const JS_ORDER = [
  'security.js',
  'random.js',
  'store.js',
  'idb.js',
  'sound.js',
  'slot.js',
  'wheel.js',
  'cards.js',
  'digital.js',
  'app.js'
];

const MIME_MAP = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml'
};

function readCardsInDirectory(dirPath, deckId, deckName) {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const cards = [];

  for (const ent of entries.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'))) {
    if (!ent.isFile()) continue;
    const ext = Security.getFileExt(ent.name);
    if (!MIME_MAP[ext]) continue;

    const fullPath = path.join(dirPath, ent.name);
    let dataUrl = '';
    if (ext === 'svg') {
      const rawSvg = fs.readFileSync(fullPath, 'utf8');
      const safeSvg = Security.sanitizeSvg(rawSvg);
      if (!safeSvg) continue;
      dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(safeSvg);
    } else {
      const buf = fs.readFileSync(fullPath);
      dataUrl = 'data:' + MIME_MAP[ext] + ';base64,' + buf.toString('base64');
    }

    if (!Security.isSafeImageDataUrl(dataUrl)) continue;
    const safeDeck = deckId.replace(/[^a-zA-Z0-9\u4e00-\u9fff_-]/g, '_');
    const safeFile = ent.name.replace(/[^a-zA-Z0-9\u4e00-\u9fff_-]/g, '_');
    cards.push({
      id: 'bundled_' + safeDeck + '__' + safeFile,
      deckId,
      deckName,
      name: Security.sanitizeLabel(Security.stripExt(ent.name), 48),
      dataUrl,
      source: 'bundled',
      enabled: true,
      deletedAt: null
    });
  }
  return cards;
}

/**
 * Scans cards/ subdirectories as independent decks, plus any root-level images if present.
 */
function scanCardDecks(cardsDir) {
  if (!fs.existsSync(cardsDir)) return { decks: [], cards: [] };
  const entries = fs.readdirSync(cardsDir, { withFileTypes: true });
  const decks = [];
  const allCards = [];

  // Preferred display order: 童小點地圖物品圖卡 (修12) first (default), 水果範例圖卡 second, 童小點地圖物品圖卡 (17) third
  const subdirs = entries
    .filter(e => e.isDirectory())
    .sort((a, b) => {
      const priority = name => (name.includes('修12') ? 0 : name.includes('水果') ? 1 : name.includes('童小點') ? 2 : 3);
      const pa = priority(a.name);
      const pb = priority(b.name);
      return pa !== pb ? pa - pb : a.name.localeCompare(b.name, 'zh-Hant');
    });

  for (const dir of subdirs) {
    const deckCards = readCardsInDirectory(path.join(cardsDir, dir.name), dir.name, dir.name);
    if (deckCards.length > 0) {
      decks.push({ id: dir.name, name: dir.name, count: deckCards.length });
      allCards.push(...deckCards);
    }
  }

  const rootCards = readCardsInDirectory(cardsDir, 'default', '預設圖卡');
  if (rootCards.length > 0) {
    decks.push({ id: 'default', name: '預設圖卡', count: rootCards.length });
    allCards.push(...rootCards);
  }

  return { decks, cards: allCards };
}

function scanCardsFolder(cardsDir) {
  return scanCardDecks(cardsDir).cards;
}

function buildStandaloneHtml() {
  const template = fs.readFileSync(path.join(SRC_DIR, 'template.html'), 'utf8');
  const css = fs.readFileSync(path.join(SRC_DIR, 'css', 'styles.css'), 'utf8');
  const scanned = scanCardDecks(CARDS_DIR);

  const jsBundle = JS_ORDER
    .map(file => '/* --- ' + file + ' --- */\n' + fs.readFileSync(path.join(SRC_DIR, 'js', file), 'utf8'))
    .join('\n\n');

  const cardsScript =
    'window.__BUNDLED_DECKS__ = ' + JSON.stringify(scanned.decks) + ';\n' +
    'window.__BUNDLED_CARDS__ = ' + JSON.stringify(scanned.cards) + ';';

  let pwaLinks = '';
  const icon192Path = path.join(ROOT, 'icon-192.png');
  if (fs.existsSync(icon192Path)) {
    const b64 = fs.readFileSync(icon192Path).toString('base64');
    pwaLinks += `<link rel="apple-touch-icon" href="data:image/png;base64,${b64}">\n  <link rel="icon" type="image/png" href="data:image/png;base64,${b64}">`;
  }
  pwaLinks += `\n  <script>if(location.protocol==='http:'||location.protocol==='https:'){var l=document.createElement('link');l.rel='manifest';l.href='./manifest.json';document.head.appendChild(l);}</script>`;

  const output = template
    .replace('<!--PWA_LINKS-->', pwaLinks)
    .replace('/*INLINE_CSS*/', css)
    .replace('/*INLINE_BUNDLED_CARDS*/', cardsScript)
    .replace('/*INLINE_JS*/', jsBundle);

  const outPath = path.join(ROOT, 'index.html');
  fs.writeFileSync(outPath, output, 'utf8');
  return {
    outPath,
    deckCount: scanned.decks.length,
    bundledCount: scanned.cards.length,
    sizeKb: Math.round(Buffer.byteLength(output, 'utf8') / 1024)
  };
}

if (require.main === module) {
  const res = buildStandaloneHtml();
  console.log(`Built standalone ${res.outPath} (${res.sizeKb} KB, ${res.deckCount} decks, ${res.bundledCount} bundled cards)`);
}

module.exports = { scanCardDecks, scanCardsFolder, buildStandaloneHtml };
