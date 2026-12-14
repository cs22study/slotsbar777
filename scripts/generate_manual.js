'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  ImageRun, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  Header, Footer, PageNumber
} = require('docx');

const ROOT = path.resolve(__dirname, '..');
const IMG_DIR = path.join(ROOT, 'docs', 'images');
const OUT_DOCX = path.join(ROOT, 'docs', '抽牌選號器_操作手冊.docx');

function loadImageRun(filename, targetWidthPx) {
  const fullPath = path.join(IMG_DIR, filename);
  const data = fs.readFileSync(fullPath);
  const origW = data.readUInt32BE(16);
  const origH = data.readUInt32BE(20);
  const height = Math.round((targetWidthPx * origH) / origW);
  return new ImageRun({
    data,
    transformation: { width: targetWidthPx, height },
    type: 'png'
  });
}

function pText(text, opts) {
  const o = opts || {};
  return new Paragraph({
    spacing: { before: o.before || 80, after: o.after || 120, line: 320 },
    alignment: o.align || AlignmentType.LEFT,
    children: [
      new TextRun({
        text,
        font: 'Microsoft JhengHei',
        size: o.size || 22,
        bold: !!o.bold,
        color: o.color || '1E293B'
      })
    ]
  });
}

function pHeading(text, level) {
  return new Paragraph({
    heading: level,
    spacing: { before: level === HeadingLevel.HEADING_1 ? 300 : 200, after: 120 },
    children: [
      new TextRun({
        text,
        font: 'Microsoft JhengHei',
        bold: true,
        color: level === HeadingLevel.HEADING_1 ? '312E81' : '0F172A',
        size: level === HeadingLevel.HEADING_1 ? 32 : 26
      })
    ]
  });
}

function pBullet(lead, body) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 40, after: 80, line: 300 },
    children: [
      new TextRun({ text: lead, font: 'Microsoft JhengHei', bold: true, size: 22, color: '1E293B' }),
      new TextRun({ text: body, font: 'Microsoft JhengHei', size: 22, color: '334155' })
    ]
  });
}

function pImageBlock(filename, widthPx, caption) {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 60 },
      children: [loadImageRun(filename, widthPx)]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 180 },
      children: [
        new TextRun({
          text: caption,
          font: 'Microsoft JhengHei',
          size: 18,
          italics: true,
          color: '64748B'
        })
      ]
    })
  ];
}

function makeCallout(title, lines) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: 'EEF2FF', type: ShadingType.CLEAR },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: '6366F1' },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: '6366F1' },
              left: { style: BorderStyle.SINGLE, size: 18, color: '4F46E5' },
              right: { style: BorderStyle.SINGLE, size: 6, color: '6366F1' }
            },
            margins: { top: 140, bottom: 140, left: 200, right: 200 },
            children: [
              new Paragraph({
                spacing: { after: 60 },
                children: [new TextRun({ text: title, font: 'Microsoft JhengHei', bold: true, size: 22, color: '312E81' })]
              }),
              ...lines.map(line => new Paragraph({
                spacing: { after: 40 },
                children: [new TextRun({ text: line, font: 'Microsoft JhengHei', size: 20, color: '1E293B' })]
              }))
            ]
          })
        ]
      })
    ]
  });
}

function makeFeatureTable(headers, rows) {
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
  const borders = { top: border, bottom: border, left: border, right: border };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map(h => new TableCell({
          shading: { fill: '312E81', type: ShadingType.CLEAR },
          borders,
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children: [new Paragraph({
            children: [new TextRun({ text: h, font: 'Microsoft JhengHei', bold: true, size: 20, color: 'FFFFFF' })]
          })]
        }))
      }),
      ...rows.map((r, idx) => new TableRow({
        children: r.map(cell => new TableCell({
          shading: { fill: idx % 2 === 0 ? 'FFFFFF' : 'F8FAFC', type: ShadingType.CLEAR },
          borders,
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({
            children: [new TextRun({ text: cell, font: 'Microsoft JhengHei', size: 20, color: '1E293B' })]
          })]
        }))
      }))
    ]
  });
}

async function main() {
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, bottom: 900, left: 950, right: 950 }
          }
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: '魔法驚喜抽抽樂（抽牌選號器）— 使用者詳細操作手冊',
                    font: 'Microsoft JhengHei',
                    size: 18,
                    color: '64748B'
                  })
                ]
              })
            ]
          })
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: '第 ', font: 'Microsoft JhengHei', size: 18, color: '64748B' }),
                  new TextRun({ children: [PageNumber.CURRENT], font: 'Microsoft JhengHei', size: 18, color: '64748B' }),
                  new TextRun({ text: ' 頁 / 共 ', font: 'Microsoft JhengHei', size: 18, color: '64748B' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Microsoft JhengHei', size: 18, color: '64748B' }),
                  new TextRun({ text: ' 頁', font: 'Microsoft JhengHei', size: 18, color: '64748B' })
                ]
              })
            ]
          })
        },
        children: [
          // Cover Header Block
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 240, after: 100 },
            children: [
              new TextRun({
                text: '🎪 魔法驚喜抽抽樂｜趣味拉吧＆幸運轉盤',
                font: 'Microsoft JhengHei',
                size: 40,
                bold: true,
                color: '312E81'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 200 },
            children: [
              new TextRun({
                text: '專為教學與活動設計的跨平台單機離線抽籤工具 — 詳細操作手冊',
                font: 'Microsoft JhengHei',
                size: 25,
                bold: true,
                color: '4F46E5'
              })
            ]
          }),
          makeCallout('📌 系統核心特色一覽', [
            '• 一進 App 即是整個拉吧機：首頁移除頂部工具列與多餘外框，讓趣味拉吧機台直接佔滿整個 iPad / 電腦螢幕；所有設定（1/2/3 格切換、資料夾、音效、重置、全螢幕與進階選項）統一收錄於右上角浮動「⚙️ 設定圖示」。',
            '• 超大圖卡一眼直覺讀字：滾軸採用中心放大焦點視窗，內建雙語圖卡以 96% 滿版高度呈現，英文單字清晰醒目，適合全班共讀。',
            '• 5 秒「慢 → 快 → 慢」流暢曲線與七彩中籤框：啟動緩慢加速、中段快轉、尾段慢速滑動停定，停定後以閃耀七彩框標示中籤圖卡並放大展示 5 秒（秒數可調）。',
            '• 內建三組獨立圖卡資料夾（預設 12 張雲端即開即用）：預設直接綁定「童小點地圖物品圖卡 (修12)（12 張精選雙語圖卡）」，並保留「水果範例圖卡（20 張）」與「童小點地圖物品圖卡（17 張）」可於 ⚙️ 設定切換。',
            '• 支援 iPad `.ipa`、三星/Android `.apk` 與單檔離線多用：除單一 index.html 與 GitHub Pages PWA 外，專案內附 ios/（GitHub Actions 自動產出 LuckySlotApp-iPad.ipa 供 Sideloadly 側載）與 android/dist/LuckySlotApp-Android.apk（三星等 Android 平板直接安裝）。',
            '• 資安與防呆復原：XSS 過濾、軟刪除回收桶（隨時還原）、30 步 ↩️ 復原、CSV / JSON 匯出、選用 GAS 雲端白名單同步。'
          ]),

          // Section 1: Overview & Workflow
          pHeading('一、簡要操作流程圖與總覽', HeadingLevel.HEADING_1),
          pText('無論您是在教室投影電腦、手持 Apple iPad / iPhone 或 Android 手機平板，皆可依以下四步驟快速完成抽籤互動：'),
          ...pImageBlock('workflow_overview.png', 560, '圖 1：魔法驚喜抽抽樂簡要操作四步驟流程圖'),

          // Section 2: Cross-Device Execution
          pHeading('二、跨裝置開啟與單機執行方式', HeadingLevel.HEADING_1),
          makeFeatureTable(
            ['使用裝置', '單機離線開啟方式 (直接開 index.html)', '網頁版 / PWA 加入主畫面 (GitHub Pages)'],
            [
              ['Windows / Mac 電腦', '將 index.html 複製到桌面或隨身碟，雙擊以 Chrome / Edge / Safari 開啟。', '開啟網址後點瀏覽器網址列右側「安裝應用程式」圖示。'],
              ['Apple iPad / iPhone', '透過 AirDrop 或雲端存進「檔案 App」，點選 index.html 即可於預覽或 Safari 執行。', '以 Safari 開啟網址，點底部分享鈕 ➜「加入主畫面」，即成獨立 App。'],
              ['Android 手機 / 平板', '將 index.html 放入手機資料夾，使用 Chrome 或檔案管理員開啟。', '以 Chrome 開啟網址，點右上選單 ➜「安裝應用程式 / 加到主畫面」。']
            ]
          ),
          pText('提示：若您將個人圖卡打包進 index.html（詳見第四章），只要傳送這「單一個 index.html 檔案」給平板或手機，即可 100% 離線使用所有圖卡，完全不需要額外資料夾！'),

          // Section 3: Focused Homepage & Advanced Settings
          pHeading('三、純全版面拉吧首頁與右上角「⚙️ 設定圖示」', HeadingLevel.HEADING_1),
          pText('一進入 App 即呈現佔滿螢幕的「趣味拉吧」機台，圖卡以超大滿版比例顯示英文單字與插畫，學生一眼即可直覺唸讀；點擊右上角浮動「⚙️ 設定圖示」，即可開啟設定與管理中心調整拉吧格數（1 格 / 2 格並列 / 3 格並列 / 三連驚喜）、切換圖卡資料夾、開關音效、重置待抽池、全螢幕或管理 1–99 座號。'),
          ...pImageBlock('screen_desktop_slot.png', 550, '圖 2：一進畫面即為全版面拉吧舞台 — 超大圖卡清晰顯示英文單字與中文'),
          ...pImageBlock('screen_map_deck_slot.png', 540, '圖 3：切換至獨立資料夾「童小點地圖物品圖卡（17 張）」之拉吧實機畫面'),
          ...pImageBlock('screen_slot_seats_colorful.png', 540, '圖 4：座號模式（1-99）於趣味拉吧中之 12 色高對比大型數字徽章顯示'),
          ...pImageBlock('screen_advanced_settings.png', 540, '圖 5：進階設定與管理中心（含抽取對象、樣式切換、放大秒數、資料夾圖卡、座號 1-99 與紀錄復原）'),
          ...pImageBlock('screen_desktop_wheel.png', 540, '圖 6：於進階設定切換至「座號 (1-99) ＋ 幸運轉盤」後之舞台畫面'),
          pHeading('3.1 設定 1–99 座號池的 4 種方法（「⚙️ 進階設定」➜「🔢 座號 (1-99)」）', HeadingLevel.HEADING_2),
          pBullet('快速範圍設定：', '在「座號設定」分頁輸入「起」與「迄」（1–99 任意整數），按下「套用範圍」即可生成名單。'),
          pBullet('一鍵常用預設：', '點擊「標準班級 1-30 號」、「大型班級 1-35 號」或「全區號段 1-99 號」快速切換。'),
          pBullet('進階跳號與區間語法：', '在自訂輸入框填入「1-15, 18, 20-25」按「套用」，並可輸入名單名稱後按「💾 存為預設」重複使用。'),
          pBullet('單號暫時停用（軟刪除）：', '若有學生請假或缺席，直接點擊下方座號方塊，該座號會移入「🗑️ 回收桶」，日後隨時可一鍵還原。'),

          // Section 4: Folder Cards
          pHeading('四、獨立圖卡資料夾（水果範例 / 童小點地圖物品）與自訂匯入教學', HeadingLevel.HEADING_1),
          pText('專案 cards/ 內建三組完全獨立的雙語資料夾：「cards/童小點地圖物品圖卡 (修12)/（預設 12 張，GitHub Pages 開啟即用）」、「cards/水果範例圖卡/（20 張）」與「cards/童小點地圖物品圖卡/（17 張）」，您可直接在首頁狀態列或進階設定一鍵切換，亦支援透過以下三種路徑匯入自己的圖卡資料夾：'),
          ...pImageBlock('folder_cards_flow.png', 560, '圖 5：資料夾圖卡匯入三路徑操作圖解（支援 PNG / JPG / WebP / GIF / SVG）'),
          pBullet('路徑 A（事前打包，最適合平板離線單檔）：', '將圖檔全部放進專案 cards/ 資料夾，執行 npm run build，即可全部封裝進 index.html。'),
          pBullet('路徑 B（電腦 / Android 網頁直讀資料夾）：', '點「🖼️ 圖卡資料夾」分頁 ➜「📁 選取整個資料夾」，一次挑選目標資料夾，或直接把多張圖卡拖曳至虛線框內。'),
          pBullet('路徑 C（Apple iPad / iPhone 批次全選）：', '點擊「🖼️ 批次全選圖卡 (iPad/iPhone)」➜「選擇檔案」➜ 進入您的圖卡資料夾後點右上角「⋯ ➜ 全選」➜「開啟」，即可將整個資料夾全部圖卡一次載入並保存於本機 IndexedDB。'),

          // Section 5: Draw Styles
          pHeading('五、四大抽牌樣式、七彩框與雙重配對操作', HeadingLevel.HEADING_1),
          pHeading('5.1 🎪 趣味拉吧（預設）與 🎡 幸運大轉盤', HeadingLevel.HEADING_2),
          pText('「趣味拉吧」在首頁提供「1 格 / 2 格並列 / 3 格並列 / 三連驚喜」切換，並於右側配備立體金屬質感與動態陰影拉桿；在「⚙️ 進階設定」可切換「📋 循序排列」或「🔀 隨機排列」（含一鍵重新洗牌），無論停在哪一張圖卡，上緣與下緣皆會真實呈現該排列的上一張與下一張圖卡。按下拉桿後，滾輪在約 5 秒內呈現「慢速啟動 → 中段加速 → 尾段緩慢滑動停定」，停定後機台滾軸框與放大展示窗皆會亮起動態「七彩框」，並預設放大展示 5 秒後自動關閉（可於進階設定調整秒數或改為手動關閉）。'),
          ...pImageBlock('screen_winner_modal.png', 520, '圖 6：七彩框中籤放大展示視窗（含倒數自動關閉進度條與彩帶慶祝）'),

          pHeading('5.2 🃏 3D 神秘翻牌抽卡', HeadingLevel.HEADING_2),
          pText('於進階設定切換至「翻牌抽卡」後，畫面顯示神秘卡片陣列。可先按「🔀 洗牌特效」增加互動感，接著直接點擊任一張卡片或按「🃏 一鍵隨機翻牌！」以 3D 翻轉揭曉結果。'),
          ...pImageBlock('screen_card_flip_mode.png', 540, '圖 7：3D 翻牌抽卡舞台畫面'),

          pHeading('5.3 ⚡ 數位滾輪選號機 & ✨ 雙重配對模式', HeadingLevel.HEADING_2),
          pText('「數位滾輪」以高速跳動 LED 面板呈現，適合大量座號 (1–99) 快速鎖定；若將抽取對象切換為「✨ 雙重配對」，則每次抽籤會同時抽出「幸運座號 × 雙語圖卡」，並可切換深色主題配合教室投影！'),
          ...pImageBlock('screen_digital_dark.png', 540, '圖 8：雙重配對 ＋ 數位滾輪 ＋ 夜間深色主題畫面'),

          // Section 6: Mobile / iPad / iPhone Views
          pHeading('六、iPad 全版面與 iPhone 實機響應式介面展示', HeadingLevel.HEADING_1),
          pText('本工具針對 Apple iPad 橫直式大版面與觸控螢幕安全區 (Safe Area) 最佳化，拉吧機可自動填滿平板畫面並支援「⛶ 全螢幕」一鍵沉浸顯示，所有按鈕均達 40px 以上觸控標準且絕無水平跑版：'),
          ...pImageBlock('screen_ipad_landscape.png', 540, '圖 9：Apple iPad 橫式 (1024×768) 全版面沉浸拉吧畫面'),
          ...pImageBlock('screen_ipad_portrait.png', 360, '圖 10：Apple iPad 直立 (768×1024) 全版面拉吧畫面'),
          ...pImageBlock('screen_iphone_portrait.png', 250, '圖 11：Apple iPhone (390×844) 首頁直立畫面'),

          // Section 7: Soft Delete, Backup & GAS
          pHeading('七、軟刪除復原、歷史匯出與雲端白名單同步', HeadingLevel.HEADING_1),
          pBullet('1. 不放回與重置抽池：', '預設為「不重複抽取」，已抽中的座號或圖卡不會重複出現；若要開啟新回合，按「🔄 重置已抽池」即可全部恢復待抽。'),
          pBullet('2. 一步復原 & 軟刪除回收桶：', '誤按停用座號、刪除圖卡或清空紀錄時，可點右上角「↩️ 復原」回退，或開啟「🗑️ 回收桶」點「♻️ 還原」。'),
          pBullet('3. CSV 與 JSON 匯出：', '在「📜 中籤紀錄」按「📥 匯出 CSV」可直接用 Excel 開啟（含 UTF-8 BOM 不亂碼）；在「☁️ 備份/同步」可匯出完整 JSON 備份檔搬移至其他平板。'),
          pBullet('4. 選用 GAS 雲端試算表同步：', '若機構需要雲端備份，可依 docs/07_RECOVERY_RUNBOOK.md 部署免費 gas/Code.gs，並於 GAS 端以 PropertiesService 設定白名單試算表 ID 與加鹽 SHA-256 PIN 碼，前端不保存任何密碼。')
        ]
      }
    ]
  });

  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(OUT_DOCX, buf);
  console.log('Generated DOCX manual:', OUT_DOCX, Math.round(buf.length / 1024), 'KB');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
