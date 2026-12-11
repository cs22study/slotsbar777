'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'cards_raw_backup', '童小點地圖物品圖卡');
const OUT_DIR = path.join(ROOT, 'cards', '童小點地圖物品圖卡');

const ITEMS = [
  { src: '20261211141740_00001.jpg', out: '01_Cake_蛋糕.webp', en: 'CAKE', zh: '蛋糕' },
  { src: '20261211141740_00002.jpg', out: '02_Ghost_小幽靈.webp', en: 'GHOST', zh: '小幽靈' },
  { src: '20261211141740_00003.jpg', out: '03_Corn_玉米.webp', en: 'CORN', zh: '玉米' },
  { src: '20261211141740_00004.jpg', out: '04_Meat_大骨肉.webp', en: 'MEAT', zh: '大骨肉' },
  { src: '20261211141740_00005.jpg', out: '05_Carousel_旋轉木馬.webp', en: 'CAROUSEL', zh: '旋轉木馬' },
  { src: '20261211141740_00006.jpg', out: '06_Soccer_足球.webp', en: 'SOCCER', zh: '足球' },
  { src: '20261211141740_00007.jpg', out: '07_House_小屋.webp', en: 'HOUSE', zh: '小屋' },
  { src: '20261211141740_00008.jpg', out: '08_Book_故事書.webp', en: 'BOOK', zh: '故事書' },
  { src: '20261211141740_00009.jpg', out: '09_Bathtub_洗澡盆.webp', en: 'BATHTUB', zh: '洗澡盆' },
  { src: '20261211141740_00010.jpg', out: '10_Bed_小床.webp', en: 'BED', zh: '小床' },
  { src: '20261211141740_00011.jpg', out: '11_Fish_魚.webp', en: 'FISH', zh: '魚' },
  { src: '20261211142051_00001.jpg', out: '12_Bamboo_竹子.webp', en: 'BAMBOO', zh: '竹子' },
  { src: '20261211142051_00002.jpg', out: '13_Clown_小丑.webp', en: 'CLOWN', zh: '小丑' },
  { src: '20261211142051_00003.jpg', out: '14_Chick_方塊小雞.webp', en: 'CHICK', zh: '方塊小雞' },
  { src: '20261211142051_00004.jpg', out: '15_Cat_方塊貓咪.webp', en: 'CAT', zh: '方塊貓咪' },
  { src: '20261211142051_00005.jpg', out: '16_Panda_方塊熊貓.webp', en: 'PANDA', zh: '方塊熊貓' },
  { src: '20261211142051_00006.jpg', out: '17_Dog_方塊小狗.webp', en: 'DOG', zh: '方塊小狗' }
];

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

async function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  // Remove raw uncropped scans from OUT_DIR (safely backed up in cards_raw_backup/)
  for (const f of fs.readdirSync(OUT_DIR)) {
    if (f.endsWith('.jpg')) {
      fs.unlinkSync(path.join(OUT_DIR, f));
    }
  }

  const browser = await chromium.launch({
    executablePath: findBrowserPath(),
    headless: true
  });

  try {
    const page = await browser.newPage();

    for (const item of ITEMS) {
      const b64 = fs.readFileSync(path.join(RAW_DIR, item.src)).toString('base64');
      const dataUrl = await page.evaluate(({ srcUrl, en, zh }) => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            // Measure white-free inner square inside puzzle notches
            const tmp = document.createElement('canvas');
            tmp.width = img.width;
            tmp.height = img.height;
            const tctx = tmp.getContext('2d');
            tctx.drawImage(img, 0, 0);
            const d = tctx.getImageData(0, 0, img.width, img.height).data;
            const isWhite = (x, y) => {
              const i = (y * img.width + x) * 4;
              return d[i] > 236 && d[i + 1] > 236 && d[i + 2] > 236;
            };

            let leftSafe = 1480;
            for (let x = 1350; x < 2000; x += 6) {
              let ok = true;
              for (let y = 240; y < 1800; y += 16) {
                if (isWhite(x, y)) { ok = false; break; }
              }
              if (ok) { leftSafe = x + 10; break; }
            }
            let rightSafe = 3330;
            for (let x = 3450; x > 2800; x -= 6) {
              let ok = true;
              for (let y = 240; y < 1800; y += 16) {
                if (isWhite(x, y)) { ok = false; break; }
              }
              if (ok) { rightSafe = x - 10; break; }
            }
            let topSafe = 200;
            for (let y = 100; y < 600; y += 6) {
              let ok = true;
              for (let x = 1700; x < 3200; x += 16) {
                if (isWhite(x, y)) { ok = false; break; }
              }
              if (ok) { topSafe = y + 10; break; }
            }
            let botSafe = 1980;
            for (let y = 2150; y > 1600; y -= 6) {
              let ok = true;
              for (let x = 1700; x < 3200; x += 16) {
                if (isWhite(x, y)) { ok = false; break; }
              }
              if (ok) { botSafe = y - 10; break; }
            }

            // Build crisp 360x480 bilingual card
            const W = 360, H = 480;
            const card = document.createElement('canvas');
            card.width = W;
            card.height = H;
            const ctx = card.getContext('2d');

            const roundRectPath = (x, y, w, h, r) => {
              ctx.beginPath();
              ctx.moveTo(x + r, y);
              ctx.arcTo(x + w, y, x + w, y + h, r);
              ctx.arcTo(x + w, y + h, x, y + h, r);
              ctx.arcTo(x, y + h, x, y, r);
              ctx.arcTo(x, y, x + w, y, r);
              ctx.closePath();
            };

            // Card outer green grass gradient
            const grad = ctx.createLinearGradient(0, 0, W, H);
            grad.addColorStop(0, '#84cc16');
            grad.addColorStop(1, '#15803d');
            roundRectPath(0, 0, W, H, 28);
            ctx.fillStyle = grad;
            ctx.fill();

            // Inner white border frame
            roundRectPath(12, 12, W - 24, H - 24, 22);
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(255,255,255,0.75)';
            ctx.stroke();

            // Top cropped illustration window
            const artX = 20, artY = 20, artW = 320, artH = 314;
            ctx.save();
            roundRectPath(artX, artY, artW, artH, 18);
            ctx.clip();

            const sw = rightSafe - leftSafe;
            const sh = botSafe - topSafe;
            // Cover-fit source crop into artW x artH
            const scale = Math.max(artW / sw, artH / sh);
            const cropW = artW / scale;
            const cropH = artH / scale;
            const sx = leftSafe + (sw - cropW) / 2;
            const sy = topSafe + (sh - cropH) / 2;
            ctx.drawImage(img, sx, sy, cropW, cropH, artX, artY, artW, artH);
            ctx.restore();

            roundRectPath(artX, artY, artW, artH, 18);
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(255,255,255,0.88)';
            ctx.stroke();

            // Bottom bilingual label plaque
            roundRectPath(20, 346, 320, 112, 18);
            ctx.fillStyle = 'rgba(255,255,255,0.96)';
            ctx.fill();

            const enFontSize = en.length >= 8 ? 30 : 36;
            ctx.fillStyle = '#0f172a';
            ctx.font = '900 ' + enFontSize + 'px "Arial Black", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(en, W / 2, 386);

            ctx.fillStyle = '#334155';
            ctx.font = 'bold 34px "Microsoft JhengHei", "PingFang TC", sans-serif';
            ctx.fillText(zh, W / 2, 434);

            resolve(card.toDataURL('image/webp', 0.90));
          };
          img.onerror = reject;
          img.src = srcUrl;
        });
      }, { srcUrl: 'data:image/jpeg;base64,' + b64, en: item.en, zh: item.zh });

      const base64Out = dataUrl.replace(/^data:image\/webp;base64,/, '');
      const outPath = path.join(OUT_DIR, item.out);
      fs.writeFileSync(outPath, Buffer.from(base64Out, 'base64'));
      console.log('Cropped & labeled:', item.out, Math.round(fs.statSync(outPath).size / 1024), 'KB');
    }
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
