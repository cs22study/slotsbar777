'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  ImageRun, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  PageOrientation
} = require('docx');

const ROOT = path.resolve(__dirname, '..');
const IMG_DIR = path.join(ROOT, 'docs', 'images');
const OUT_PDF = path.join(ROOT, 'docs', '童小點闖關遊戲玩法_3關卡.pdf');
const OUT_DOCX = path.join(ROOT, 'docs', '童小點闖關遊戲玩法_3關卡.docx');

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

function toDataUri(filePath) {
  const ext = path.extname(filePath).toLowerCase().replace('.', '');
  const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

const LEVELS = [
  {
    id: 1,
    outPng: 'gameplay_level1_1slot.png',
    refImg: 'ref_1slot.jpg',
    badge: 'LEVEL 1 ｜ 第一關',
    title: '1 格抽籤大挑戰',
    subtitle: '單字唸讀 × 童小點手把單站導航',
    stars: '★☆☆ 入門關卡',
    theme: {
      bgGrad: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #ecfdf5 100%)',
      primary: '#0284c7',
      primaryDark: '#0369a1',
      accent: '#10b981',
      pillBg: 'linear-gradient(90deg, #0284c7, #0ea5e9)',
      cardBorder: '#7dd3fc',
      softBg: '#e0f2fe',
      stepBg1: '#0284c7',
      stepBg2: '#0d9488',
      stepBg3: '#2563eb'
    },
    drawCountText: '1 格',
    wordCountText: '1 個英文單字',
    targetCountText: '抽中的單字區（1 區）',
    sampleTitle: '畫面示範：1 格抽籤',
    samples: [
      { code: '04', en: 'Soccer', zh: '足球', icon: '⚽' }
    ],
    steps: [
      {
        num: '1',
        tag: '抽籤與發音',
        title: '拉動 1 格拉桿，大聲唸出抽中的英文單字',
        desc: '在「魔法驚喜抽抽樂（1 格抽籤）」按下或拖曳右側拉桿，等滾輪停定後，大聲唸出抽中的 <b>1 個英文單字</b>（例如：<code>Soccer</code> 足球）。'
      },
      {
        num: '2',
        tag: '童小點操控',
        title: '使用童小點手把，選用積木指令或搖控器移動',
        desc: '拿起 <b>童小點手把</b>，可自由選擇：<br>🧩 <b>點選積木方塊指令</b>（依序點擊前進、轉彎積木編程移動）<br>🎮 <b>把手搖控器模式</b>（直接以手把搖桿／方向控制即時駕駛）'
      },
      {
        num: '3',
        tag: '地圖闖關',
        title: '由「指定區」出發，前往抽中的「單字區」',
        desc: '將童小點放置在 <b>🚩 指定區（起點）</b>，操作前往地圖上對應的 <b>🎯 抽中單字區</b>，安全停進目標格即算挑戰過關！'
      }
    ],
    routeNodes: [
      { label: '指定區', sub: '起點出發', type: 'start' },
      { label: '單字區 1', sub: '例：Soccer ⚽', type: 'target' }
    ],
    checkItems: ['大聲唸出 1 個英文單字', '使用童小點手把（積木指令／搖控器）', '成功從指定區抵達單字區']
  },
  {
    id: 2,
    outPng: 'gameplay_level2_2slots.png',
    refImg: 'ref_2slots.jpg',
    badge: 'LEVEL 2 ｜ 第二關',
    title: '2 格抽籤雙重任務',
    subtitle: '雙單字唸讀 × 童小點手把雙站巡航',
    stars: '★★☆ 進階關卡',
    theme: {
      bgGrad: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 50%, #ffedd5 100%)',
      primary: '#d97706',
      primaryDark: '#b45309',
      accent: '#ea580c',
      pillBg: 'linear-gradient(90deg, #ea580c, #f59e0b)',
      cardBorder: '#fcd34d',
      softBg: '#fef3c7',
      stepBg1: '#ea580c',
      stepBg2: '#d97706',
      stepBg3: '#dc2626'
    },
    drawCountText: '2 格',
    wordCountText: '2 個英文單字',
    targetCountText: '抽中的 2 個單字區',
    sampleTitle: '畫面示範：2 格抽籤',
    samples: [
      { code: '05', en: 'House', zh: '小屋', icon: '🏠' },
      { code: '12', en: 'Dog', zh: '方塊小狗', icon: '🐶' }
    ],
    steps: [
      {
        num: '1',
        tag: '抽籤與發音',
        title: '拉動 2 格拉桿，依序唸出抽中的 2 個英文單字',
        desc: '切換至「魔法驚喜抽抽樂（2 格抽籤）」拉動拉桿，待雙格停定後，大聲唸出抽中的 <b>2 個英文單字</b>（例如：<code>House</code> 小屋、<code>Dog</code> 方塊小狗）。'
      },
      {
        num: '2',
        tag: '童小點操控',
        title: '使用童小點手把，選用積木指令或搖控器移動',
        desc: '拿起 <b>童小點手把</b>，可自由選擇：<br>🧩 <b>點選積木方塊指令</b>（規劃雙站路線，點選積木方塊指令移動）<br>🎮 <b>把手搖控器模式</b>（直接透過童小點手把搖控器駕駛前進）'
      },
      {
        num: '3',
        tag: '雙站闖關',
        title: '由「指定區」依序前往抽中的「2 個單字區」',
        desc: '從 <b>🚩 指定區（起點）</b> 出發，先前往第 1 個抽中單字區，再繼續前往第 2 個抽中單字區，<b>2 區皆抵達</b>即過關！'
      }
    ],
    routeNodes: [
      { label: '指定區', sub: '起點出發', type: 'start' },
      { label: '單字區 1', sub: '例：House 🏠', type: 'target' },
      { label: '單字區 2', sub: '例：Dog 🐶', type: 'target' }
    ],
    checkItems: ['正確唸出 2 個英文單字', '使用童小點手把（積木指令／搖控器）', '依序抵達抽中的 2 個單字區']
  },
  {
    id: 3,
    outPng: 'gameplay_level3_3slots.png',
    refImg: 'ref_3slots.jpg',
    badge: 'LEVEL 3 ｜ 第三關',
    title: '3 格抽籤終極連線',
    subtitle: '三單字唸讀 × 童小點手把三站大冒險',
    stars: '★★★ 魔王關卡',
    theme: {
      bgGrad: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 50%, #fce7f3 100%)',
      primary: '#7c3aed',
      primaryDark: '#5b21b6',
      accent: '#db2777',
      pillBg: 'linear-gradient(90deg, #7c3aed, #db2777)',
      cardBorder: '#d8b4fe',
      softBg: '#f3e8ff',
      stepBg1: '#7c3aed',
      stepBg2: '#9333ea',
      stepBg3: '#db2777'
    },
    drawCountText: '3 格',
    wordCountText: '3 個英文單字',
    targetCountText: '抽中的 3 個單字區',
    sampleTitle: '畫面示範：3 格抽籤',
    samples: [
      { code: '01', en: 'Cake', zh: '蛋糕', icon: '🎂' },
      { code: '03', en: 'Corn', zh: '玉米', icon: '🌽' },
      { code: '07', en: 'Bed', zh: '小床', icon: '🛏️' }
    ],
    steps: [
      {
        num: '1',
        tag: '抽籤與發音',
        title: '拉動 3 格拉桿，流利唸出抽中的 3 個英文單字',
        desc: '切換至「魔法驚喜抽抽樂（3 格抽籤）」拉動拉桿，待三格停定後，逐一唸出抽中的 <b>3 個英文單字</b>（例如：<code>Cake</code>、<code>Corn</code>、<code>Bed</code>）。'
      },
      {
        num: '2',
        tag: '童小點操控',
        title: '使用童小點手把，選用積木指令或搖控器移動',
        desc: '拿起 <b>童小點手把</b>，可自由選擇：<br>🧩 <b>點選積木方塊指令</b>（組合多步積木方塊指令完成長距離路徑）<br>🎮 <b>把手搖控器模式</b>（運用手把搖控器靈活轉向與移動）'
      },
      {
        num: '3',
        tag: '終極連線',
        title: '由「指定區」依序前往抽中的「3 個單字區」',
        desc: '從 <b>🚩 指定區（起點）</b> 出發，完成第 1、第 2 與第 3 個抽中單字區的三站巡禮，<b>3 區全數達陣</b>即獲頒過關印章！'
      }
    ],
    routeNodes: [
      { label: '指定區', sub: '起點出發', type: 'start' },
      { label: '單字區 1', sub: '例：Cake 🎂', type: 'target' },
      { label: '單字區 2', sub: '例：Corn 🌽', type: 'target' },
      { label: '單字區 3', sub: '例：Bed 🛏️', type: 'target' }
    ],
    checkItems: ['大聲唸出全部 3 個英文單字', '使用童小點手把（積木指令／搖控器）', '完成指定區 ➜ 3 個單字區路線']
  }
];

function renderRouteSvg(level) {
  const nodes = level.routeNodes;
  const count = nodes.length;
  const width = 700;
  const height = 112;
  const boxW = 112;
  const halfBox = boxW / 2;
  const padX = 78;
  const usable = width - padX * 2;
  const stepX = count > 1 ? usable / (count - 1) : 0;

  let linesSvg = '';
  for (let i = 0; i < count - 1; i++) {
    const x1 = padX + i * stepX + halfBox + 4;
    const x2 = padX + (i + 1) * stepX - halfBox - 6;
    const mx = (x1 + x2) / 2;
    linesSvg += `
      <line x1="${x1}" y1="42" x2="${x2}" y2="42" stroke="${level.theme.primary}" stroke-width="3.5" stroke-dasharray="7 5" stroke-linecap="round"/>
      <polygon points="${x2 + 4},42 ${x2 - 6},36 ${x2 - 6},48" fill="${level.theme.primary}"/>
      <circle cx="${mx}" cy="42" r="11" fill="#ffffff" stroke="${level.theme.primary}" stroke-width="2"/>
      <text x="${mx}" y="46" text-anchor="middle" font-size="11" font-weight="800" fill="${level.theme.primary}">${i + 1}</text>
    `;
  }

  let nodesSvg = '';
  nodes.forEach((n, idx) => {
    const cx = padX + idx * stepX;
    const isStart = n.type === 'start';
    const fill = isStart ? '#0f172a' : '#ffffff';
    const stroke = isStart ? '#0f172a' : level.theme.accent;
    const textFill = isStart ? '#ffffff' : level.theme.primaryDark;
    const emoji = isStart ? '🚩' : '🎯';
    nodesSvg += `
      <g>
        <rect x="${cx - halfBox}" y="14" width="${boxW}" height="54" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <text x="${cx}" y="37" text-anchor="middle" font-size="14" font-weight="900" fill="${textFill}">${emoji} ${n.label}</text>
        <text x="${cx}" y="57" text-anchor="middle" font-size="11.5" font-weight="700" fill="${isStart ? '#cbd5e1' : '#475569'}">${n.sub}</text>
      </g>
    `;
  });

  // Little controller + blocks badge at bottom
  return `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="16" fill="#ffffff" fill-opacity="0.92" stroke="${level.theme.cardBorder}" stroke-width="2"/>
      ${linesSvg}
      ${nodesSvg}
      <text x="${width / 2}" y="95" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">
        🤖 童小點手把操作：🧩 點選積木方塊指令  或  🎮 把手搖控器移動  （共需前往 ${level.targetCountText}）
      </text>
    </svg>
  `;
}

function buildCardHtml(level, refDataUri) {
  const t = level.theme;
  const sampleChips = level.samples.map(s => `
    <div class="word-chip">
      <span class="chip-icon">${s.icon}</span>
      <span class="chip-en">${s.en}</span>
      <span class="chip-zh">${s.zh}</span>
    </div>
  `).join('');

  const stepsHtml = level.steps.map((st, idx) => {
    const stepColors = [t.stepBg1, t.stepBg2, t.stepBg3];
    return `
      <div class="step-card">
        <div class="step-num" style="background:${stepColors[idx]}">${st.num}</div>
        <div class="step-body">
          <div class="step-top">
            <span class="step-tag" style="color:${stepColors[idx]};background:${t.softBg}">${st.tag}</span>
            <span class="step-title">${st.title}</span>
          </div>
          <div class="step-desc">${st.desc}</div>
        </div>
      </div>
    `;
  }).join('');

  const checksHtml = level.checkItems.map(c => `
    <div class="check-pill"><span class="check-box">☐</span> ${c}</div>
  `).join('');

  return `
    <section class="poster" style="background:${t.bgGrad}">
      <header class="header">
        <div class="header-left">
          <span class="level-badge" style="background:${t.pillBg}">${level.badge}</span>
          <h1>${level.title}</h1>
          <p class="subtitle">${level.subtitle}</p>
        </div>
        <div class="header-right">
          <div class="stars-pill" style="border-color:${t.primary};color:${t.primaryDark}">${level.stars}</div>
          <div class="mode-summary">
            <span>🎰 <b>${level.drawCountText}</b>抽籤</span>
            <span>🗣️ 唸出 <b>${level.wordCountText}</b></span>
            <span>🎯 抵達 <b>${level.targetCountText}</b></span>
          </div>
        </div>
      </header>

      <main class="main-grid">
        <div class="left-col">
          <div class="preview-frame" style="border-color:${t.cardBorder}">
            <div class="preview-head" style="background:${t.pillBg}">
              <span>📱 ${level.sampleTitle}</span>
              <span class="preview-note">魔法驚喜抽抽樂</span>
            </div>
            <div class="preview-img-wrap">
              <img src="${refDataUri}" alt="${level.sampleTitle}" />
            </div>
            <div class="sample-words-box">
              <div class="sample-label">🗣️ 抽中示範（先唸出英文單字再出發）：</div>
              <div class="word-chips">${sampleChips}</div>
            </div>
          </div>

          <div class="tools-box" style="border-color:${t.cardBorder}">
            <div class="tools-title">🕹️ 雙模式移動方式（二選一皆可過關）</div>
            <div class="tools-grid">
              <div class="tool-item">
                <div class="tool-ico">🧩</div>
                <div>
                  <div class="tool-name">點選積木方塊指令</div>
                  <div class="tool-sub">用童小點手把點擊前進／左轉／右轉等指令積木進行移動</div>
                </div>
              </div>
              <div class="tool-item">
                <div class="tool-ico">🎮</div>
                <div>
                  <div class="tool-name">把手搖控器移動</div>
                  <div class="tool-sub">直接操作童小點手把搖控器，即時控制小車前進與轉向</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="right-col">
          <div class="steps-wrap">
            ${stepsHtml}
          </div>

          <div class="route-wrap">
            ${renderRouteSvg(level)}
          </div>

          <div class="check-bar" style="border-color:${t.cardBorder}">
            <div class="check-title">🏅 過關檢核：</div>
            <div class="check-list">${checksHtml}</div>
          </div>
        </div>
      </main>
    </section>
  `;
}

const SHARED_CSS = `
  * { box-sizing: border-box; font-family: "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif; }
  html, body { margin: 0; padding: 0; background: #fff; }
  @page { size: A4 landscape; margin: 0; }
  .poster {
    width: 1280px;
    height: 904px;
    padding: 26px 32px 22px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
    page-break-after: always;
  }
  .poster:last-child { page-break-after: auto; }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: rgba(255,255,255,0.92);
    border: 2px solid rgba(255,255,255,0.9);
    border-radius: 20px;
    padding: 14px 22px;
    box-shadow: 0 8px 24px rgba(15,23,42,0.08);
    margin-bottom: 16px;
  }
  .level-badge {
    display: inline-block;
    color: #fff;
    font-size: 13px;
    font-weight: 900;
    letter-spacing: 0.8px;
    padding: 4px 14px;
    border-radius: 999px;
    margin-bottom: 4px;
  }
  .header h1 {
    margin: 2px 0 2px;
    font-size: 32px;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.15;
  }
  .subtitle {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    color: #475569;
  }
  .header-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
  }
  .stars-pill {
    background: #fff;
    border: 2.5px solid;
    border-radius: 999px;
    padding: 5px 16px;
    font-size: 16px;
    font-weight: 900;
  }
  .mode-summary {
    display: flex;
    gap: 10px;
    font-size: 13.5px;
    font-weight: 700;
    color: #334155;
  }
  .mode-summary span {
    background: #f1f5f9;
    padding: 5px 11px;
    border-radius: 10px;
    border: 1px solid #cbd5e1;
  }

  .main-grid {
    flex: 1;
    display: grid;
    grid-template-columns: 448px 1fr;
    gap: 20px;
    min-height: 0;
  }

  .left-col {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-height: 0;
  }
  .preview-frame {
    flex: 1;
    background: #fff;
    border: 3px solid;
    border-radius: 20px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    box-shadow: 0 10px 26px rgba(15,23,42,0.08);
    min-height: 0;
  }
  .preview-head {
    color: #fff;
    padding: 9px 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 15px;
    font-weight: 800;
  }
  .preview-note {
    font-size: 12px;
    background: rgba(255,255,255,0.22);
    padding: 2px 9px;
    border-radius: 999px;
  }
  .preview-img-wrap {
    flex: 1;
    background: linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
    min-height: 0;
    overflow: hidden;
  }
  .preview-img-wrap img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    border-radius: 14px;
    box-shadow: 0 10px 24px rgba(15,23,42,0.18);
  }
  .sample-words-box {
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    padding: 10px 14px;
  }
  .sample-label {
    font-size: 12.5px;
    font-weight: 800;
    color: #334155;
    margin-bottom: 6px;
  }
  .word-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .word-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: #fff;
    border: 1.5px solid #cbd5e1;
    border-radius: 10px;
    padding: 4px 10px;
    font-size: 13px;
    box-shadow: 0 2px 6px rgba(15,23,42,0.05);
  }
  .chip-en { font-weight: 900; color: #0f172a; }
  .chip-zh { font-weight: 700; color: #64748b; font-size: 12px; }

  .tools-box {
    background: rgba(255,255,255,0.94);
    border: 2.5px solid;
    border-radius: 18px;
    padding: 12px 14px;
    box-shadow: 0 6px 18px rgba(15,23,42,0.06);
  }
  .tools-title {
    font-size: 14px;
    font-weight: 900;
    color: #0f172a;
    margin-bottom: 8px;
  }
  .tools-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .tool-item {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 8px 9px;
  }
  .tool-ico { font-size: 22px; line-height: 1.1; }
  .tool-name { font-size: 13px; font-weight: 900; color: #1e293b; margin-bottom: 2px; }
  .tool-sub { font-size: 11.5px; font-weight: 600; color: #475569; line-height: 1.38; }

  .right-col {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
    min-height: 0;
  }
  .steps-wrap {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex: 1;
    justify-content: center;
  }
  .step-card {
    background: rgba(255,255,255,0.96);
    border: 2px solid #e2e8f0;
    border-radius: 18px;
    padding: 18px 20px;
    display: flex;
    align-items: flex-start;
    gap: 15px;
    box-shadow: 0 8px 20px rgba(15,23,42,0.06);
  }
  .step-num {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    color: #fff;
    font-size: 23px;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 4px 10px rgba(15,23,42,0.16);
  }
  .step-body { flex: 1; }
  .step-top {
    display: flex;
    align-items: center;
    gap: 9px;
    margin-bottom: 6px;
    flex-wrap: wrap;
  }
  .step-tag {
    font-size: 12.5px;
    font-weight: 900;
    padding: 3px 11px;
    border-radius: 999px;
  }
  .step-title {
    font-size: 20px;
    font-weight: 900;
    color: #0f172a;
  }
  .step-desc {
    font-size: 14.5px;
    font-weight: 600;
    color: #334155;
    line-height: 1.6;
  }
  .step-desc code {
    background: #fef3c7;
    color: #92400e;
    padding: 1px 6px;
    border-radius: 6px;
    font-family: Consolas, "Microsoft JhengHei", monospace;
    font-weight: 800;
  }

  .route-wrap {
    width: 100%;
  }

  .check-bar {
    background: rgba(255,255,255,0.95);
    border: 2px solid;
    border-radius: 14px;
    padding: 10px 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    box-shadow: 0 4px 12px rgba(15,23,42,0.05);
  }
  .check-title {
    font-size: 14px;
    font-weight: 900;
    color: #0f172a;
    white-space: nowrap;
  }
  .check-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    flex: 1;
  }
  .check-pill {
    background: #f8fafc;
    border: 1.5px solid #cbd5e1;
    border-radius: 10px;
    padding: 4px 9px;
    font-size: 12px;
    font-weight: 800;
    color: #1e293b;
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  .check-box {
    font-size: 15px;
    color: #4f46e5;
  }
`;

async function generateDocx() {
  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 80 },
      children: [
        new TextRun({
          text: '魔法驚喜抽抽樂 × 童小點闖關遊戲玩法（3 關卡）',
          font: 'Microsoft JhengHei',
          bold: true,
          size: 36,
          color: '1E293B'
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 180 },
      children: [
        new TextRun({
          text: '搭配「魔法驚喜抽抽樂（1 格 / 2 格 / 3 格抽籤）」與「童小點手把（積木方塊指令 / 手把搖控器）」之英語單字闖關說明圖卡',
          font: 'Microsoft JhengHei',
          size: 20,
          color: '475569'
        })
      ]
    })
  ];

  // Summary table of the 3 levels
  const summaryTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: ['關卡', '抽籤格數', '英文單字挑戰', '童小點操控方式', '移動目標'].map(h =>
          new TableCell({
            shading: { fill: '312E81', type: ShadingType.CLEAR },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: h, font: 'Microsoft JhengHei', bold: true, size: 20, color: 'FFFFFF' })]
            })]
          })
        )
      }),
      ...LEVELS.map((lv, idx) => new TableRow({
        children: [
          `第 ${lv.id} 關`,
          lv.drawCountText,
          `唸出抽中的 ${lv.wordCountText}`,
          '童小點手把（點選積木方塊指令 或 把手搖控器）',
          `由指定區前往${lv.targetCountText}`
        ].map(val =>
          new TableCell({
            shading: { fill: idx % 2 === 0 ? 'F8FAFC' : 'FFFFFF', type: ShadingType.CLEAR },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' }
            },
            margins: { top: 90, bottom: 90, left: 120, right: 120 },
            children: [new Paragraph({
              children: [new TextRun({ text: val, font: 'Microsoft JhengHei', size: 19, color: '1E293B' })]
            })]
          })
        )
      }))
    ]
  });

  children.push(summaryTable);

  for (const lv of LEVELS) {
    const imgPath = path.join(IMG_DIR, lv.outPng);
    const data = fs.readFileSync(imgPath);
    const origW = data.readUInt32BE(16);
    const origH = data.readUInt32BE(20);
    const targetW = 640;
    const targetH = Math.round((targetW * origH) / origW);

    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        pageBreakBefore: true,
        spacing: { before: 100, after: 100 },
        children: [
          new TextRun({
            text: `${lv.badge} — ${lv.title}`,
            font: 'Microsoft JhengHei',
            bold: true,
            size: 28,
            color: '1E293B'
          })
        ]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 60, after: 100 },
        children: [
          new ImageRun({
            data,
            transformation: { width: targetW, height: targetH },
            type: 'png'
          })
        ]
      }),
      new Paragraph({
        spacing: { before: 60, after: 120 },
        children: [
          new TextRun({
            text: `【玩法說明】切換至 ${lv.drawCountText}抽籤模式，拉動拉桿後唸出抽中的 ${lv.wordCountText}；使用童小點手把，運用點選積木方塊指令或把手搖控器來移動，由指定區前往${lv.targetCountText}。`,
            font: 'Microsoft JhengHei',
            size: 20,
            color: '334155'
          })
        ]
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 650, bottom: 650, left: 720, right: 720 }
          }
        },
        children
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(OUT_DOCX, buffer);
}

async function main() {
  if (!fs.existsSync(IMG_DIR)) fs.mkdirSync(IMG_DIR, { recursive: true });
  const browser = await chromium.launch({
    executablePath: findBrowserPath(),
    headless: true
  });

  try {
    const sections = [];
    for (const lv of LEVELS) {
      const refPath = path.join(IMG_DIR, lv.refImg);
      if (!fs.existsSync(refPath)) {
        throw new Error(`Reference image missing: ${refPath}`);
      }
      const refDataUri = toDataUri(refPath);
      const sectionHtml = buildCardHtml(lv, refDataUri);
      sections.push(sectionHtml);

      const page = await browser.newPage({
        viewport: { width: 1280, height: 904 },
        deviceScaleFactor: 2
      });
      await page.setContent(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><style>${SHARED_CSS}</style></head><body>${sectionHtml}</body></html>`);
      const outPath = path.join(IMG_DIR, lv.outPng);
      await page.screenshot({ path: outPath });
      await page.close();
      console.log(`Generated ${lv.outPng}`);
    }

    // Generate 3-page printable A4 landscape PDF
    const pdfPage = await browser.newPage({ viewport: { width: 1280, height: 904 } });
    await pdfPage.setContent(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><style>${SHARED_CSS}</style></head><body>${sections.join('\n')}</body></html>`);
    await pdfPage.pdf({
      path: OUT_PDF,
      width: '1280px',
      height: '904px',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 }
    });
    await pdfPage.close();
    console.log(`Generated ${path.basename(OUT_PDF)}`);
  } finally {
    await browser.close();
  }

  await generateDocx();
  console.log(`Generated ${path.basename(OUT_DOCX)}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
