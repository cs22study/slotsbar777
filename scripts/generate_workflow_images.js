'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const OUT_DIR = path.resolve(__dirname, '../docs/images');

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

const WORKFLOW_HTML = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; font-family: "Microsoft JhengHei", "PingFang TC", sans-serif; }
  body { margin: 0; padding: 28px; width: 1200px; background: linear-gradient(135deg, #f8fafc, #eef2ff); color: #0f172a; }
  .banner { text-align: center; margin-bottom: 24px; }
  .banner h1 { margin: 0; font-size: 30px; color: #312e81; font-weight: 900; }
  .banner p { margin: 6px 0 0; font-size: 16px; color: #475569; font-weight: 600; }
  .flow { display: flex; align-items: stretch; justify-content: space-between; gap: 14px; }
  .step { flex: 1; background: #fff; border-radius: 20px; padding: 20px 16px; border: 2px solid #e2e8f0; box-shadow: 0 10px 25px rgba(15,23,42,0.08); display: flex; flex-direction: column; align-items: center; text-align: center; }
  .badge { padding: 5px 14px; border-radius: 999px; color: #fff; font-weight: 800; font-size: 14px; margin-bottom: 12px; }
  .s1 .badge { background: #4f46e5; }
  .s2 .badge { background: #0ea5e9; }
  .s3 .badge { background: #f59e0b; }
  .s4 .badge { background: #10b981; }
  .icon { font-size: 46px; margin: 4px 0 10px; }
  .title { font-size: 20px; font-weight: 800; margin-bottom: 8px; color: #0f172a; }
  .desc { font-size: 14px; color: #475569; line-height: 1.55; }
  .tags { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
  .tag { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 3px 8px; font-size: 12px; font-weight: 700; color: #334155; }
  .arrow { display: flex; align-items: center; font-size: 28px; color: #6366f1; font-weight: 900; }
  .footer { margin-top: 20px; background: #fff; border: 1px solid #cbd5e1; border-radius: 14px; padding: 12px 18px; display: flex; justify-content: space-around; font-size: 14px; font-weight: 700; color: #334155; }
</style>
</head>
<body>
  <div class="banner">
    <h1>🎪 魔法驚喜抽抽樂 — 簡要操作流程圖</h1>
    <p>單一 index.html 離線可執行 ｜ 支援 Apple iPad / iPhone、Android 平板手機與電腦網頁</p>
  </div>
  <div class="flow">
    <div class="step s1">
      <div class="badge">STEP 1 開啟工具</div>
      <div class="icon">📱</div>
      <div class="title">單機免安裝開啟</div>
      <div class="desc">直接雙擊本機 <b>index.html</b>，或透過 GitHub Pages 加入手機主畫面 (PWA)，全程零花費離線運行。</div>
      <div class="tags"><span class="tag">iPad / iPhone</span><span class="tag">Android</span><span class="tag">Windows / Mac</span></div>
    </div>
    <div class="arrow">➜</div>
    <div class="step s2">
      <div class="badge">STEP 2 設定與圖卡</div>
      <div class="icon">⚙️</div>
      <div class="title">進階設定與圖卡座號</div>
      <div class="desc">預設直接綁定 <b>12 張童小點雲端圖卡</b>免重選；點「<b>⚙️ 進階設定</b>」可匯入自訂資料夾或設定 <b>1–99 座號</b>。</div>
      <div class="tags"><span class="tag">資料夾圖卡</span><span class="tag">座號 1-99</span><span class="tag">雙重配對</span></div>
    </div>
    <div class="arrow">➜</div>
    <div class="step s3">
      <div class="badge">STEP 3 啟動趣味拉吧</div>
      <div class="icon">🎪</div>
      <div class="title">5 秒慢→快→慢抽籤</div>
      <div class="desc">支援 <b>1 格 / 2 格 / 3 格 / 三連驚喜</b>；轉動由慢加速再緩慢停定，並可切換轉盤、翻牌與數位滾輪。</div>
      <div class="tags"><span class="tag">🎪 趣味拉吧</span><span class="tag">🎡 幸運轉盤</span><span class="tag">🃏 翻牌 / ⚡ 數位</span></div>
    </div>
    <div class="arrow">➜</div>
    <div class="step s4">
      <div class="badge">STEP 4 七彩框揭曉</div>
      <div class="icon">🌈</div>
      <div class="title">七彩框放大展示＆復原</div>
      <div class="desc">中籤圖卡以<b>七彩框</b>標示並放大展示（預設 5 秒可調整），支援 <b>CSV 匯出</b>與<b>軟刪除回收桶還原</b>。</div>
      <div class="tags"><span class="tag">七彩中籤框</span><span class="tag">軟刪除回收桶</span><span class="tag">CSV/JSON 匯出</span></div>
    </div>
  </div>
  <div class="footer">
    <span>🔒 資安防呆：XSS 過濾 + SVG 淨化 + 白名單 ID</span>
    <span>♻️ 隨時可復原：軟刪除機制 + Git / clasp 雙向版控</span>
    <span>💰 零花費架構：靜態網頁 + 免費 GAS / Sheets</span>
  </div>
</body>
</html>`;

const FOLDER_FLOW_HTML = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; font-family: "Microsoft JhengHei", "PingFang TC", sans-serif; }
  body { margin: 0; padding: 26px; width: 1120px; background: linear-gradient(135deg, #fffbeb, #f8fafc); color: #0f172a; }
  h1 { margin: 0 0 6px; text-align: center; font-size: 26px; color: #92400e; font-weight: 900; }
  .sub { text-align: center; font-size: 14px; color: #64748b; margin-bottom: 20px; font-weight: 600; }
  .cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
  .card { background: #fff; border: 2px solid #fde68a; border-radius: 18px; padding: 18px; box-shadow: 0 8px 20px rgba(15,23,42,0.06); }
  .head { display: flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 800; margin-bottom: 10px; color: #1e293b; }
  .pill { display: inline-block; padding: 3px 10px; border-radius: 8px; font-size: 12px; font-weight: 800; color: #fff; margin-bottom: 10px; }
  .p1 { background: #4f46e5; }
  .p2 { background: #0ea5e9; }
  .p3 { background: #f97316; }
  ol { margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.7; color: #334155; }
  .tip { margin-top: 12px; padding: 10px; border-radius: 10px; background: #f8fafc; border-left: 4px solid #f59e0b; font-size: 13px; color: #475569; }
</style>
</head>
<body>
  <h1>🖼️ 圖卡資料夾匯入三路徑操作圖解</h1>
  <div class="sub">支援 PNG / JPG / WebP / GIF / SVG（載入後自動快取於本機 IndexedDB，離線免重選）</div>
  <div class="cols">
    <div class="card">
      <span class="pill p1">方式一：一鍵打包成單機網頁</span>
      <div class="head">📦 打包進 index.html</div>
      <ol>
        <li>將圖卡全部放入專案 <b>cards/</b> 資料夾。</li>
        <li>在終端機執行 <b>npm run build</b>。</li>
        <li>系統自動將所有圖卡封裝進 <b>index.html</b>。</li>
        <li>只需複製單一 index.html 給任何裝置即可離線執行！</li>
      </ol>
      <div class="tip">最適合：老師預先做好卡組，傳到 iPad / USB 隨身碟直接開來抽。</div>
    </div>
    <div class="card">
      <span class="pill p2">方式二：電腦 / Android 瀏覽器</span>
      <div class="head">📁 選取整個圖卡資料夾</div>
      <ol>
        <li>開啟右側「<b>🖼️ 圖卡資料夾</b>」分頁。</li>
        <li>點擊「<b>選取整個資料夾 (PC/Android)</b>」。</li>
        <li>挑選存放圖卡的資料夾並確認授權。</li>
        <li>資料夾內全部圖卡立即匯入並永久記憶於本機！</li>
      </ol>
      <div class="tip">也可直接把電腦桌面多張圖檔「拖曳」進虛線框完成匯入。</div>
    </div>
    <div class="card">
      <span class="pill p3">方式三：Apple iPad / iPhone</span>
      <div class="head">🍏 檔案 App 一鍵全選圖卡</div>
      <ol>
        <li>點擊「<b>批次全選圖卡 (iPad/iPhone)</b>」。</li>
        <li>選擇「<b>選擇檔案</b>」進入您的圖卡資料夾。</li>
        <li>點右上角「<b>⋯ ➜ 全選</b>」（或選取照片圖庫）。</li>
        <li>點「開啟」，全部圖卡即離線保存於 Safari！</li>
      </ol>
      <div class="tip">突破 iOS Safari 資料夾權限限制，操作只需 3 秒鐘。</div>
    </div>
  </div>
</body>
</html>`;

async function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    executablePath: findBrowserPath(),
    headless: true
  });
  try {
    const p1 = await browser.newPage({ viewport: { width: 1200, height: 500 }, deviceScaleFactor: 2 });
    await p1.setContent(WORKFLOW_HTML);
    await p1.screenshot({ path: path.join(OUT_DIR, 'workflow_overview.png'), fullPage: true });
    await p1.close();

    const p2 = await browser.newPage({ viewport: { width: 1120, height: 420 }, deviceScaleFactor: 2 });
    await p2.setContent(FOLDER_FLOW_HTML);
    await p2.screenshot({ path: path.join(OUT_DIR, 'folder_cards_flow.png'), fullPage: true });
    await p2.close();
    console.log('Generated workflow_overview.png and folder_cards_flow.png');
  } finally {
    await browser.close();
  }
}

main().catch(err => { console.error(err); process.exit(1); });
