# 03_WORK_LOG — 開發與測試工作日誌

## 2026-12-11
### 完成項目
1. **專案初始化與版控**：
   - 初始化 Git 儲存庫，建立 `.gitignore`（排除 `node_modules/`、`.clasp.json` 等敏感或大型暫存目錄）。
   - 建立 `package.json`，配置 `build`、`test:unit`、`test:e2e`、`docs:manual` 指令。
2. **核心引擎與安全模組 (`src/js/`)**：
   - 完成 `security.js`（XSS 跳脫、SVG 淨化、MIME/DataURL 驗證、GAS URL 與 ID 白名單驗證）。
   - 完成 `random.js`（基於 `crypto.getRandomValues` 的拒絕採樣均勻隨機數、Fisher-Yates 洗牌、1-99 區間與跳號解析器）。
   - 完成 `store.js`（座號/圖卡/歷史狀態管理、軟刪除回收桶、30 步 Undo 復原、JSON 備份匯出入）。
   - 完成 `idb.js`（IndexedDB 本機離線圖卡庫，突破 localStorage 5MB 上限）。
   - 完成 `sound.js`（Web Audio API 零外部音檔合成音效）。
3. **三種抽牌樣式與 RWD 介面**：
   - 完成 `wheel.js`（高 DPI Canvas 幸運大轉盤、指針撥動動態、圖卡縮圖嵌入）。
   - 完成 `cards.js`（3D 翻牌動畫、洗牌特效、單張點擊翻牌與一鍵隨機抽牌）。
   - 完成 `digital.js`（LED 數位滾輪選號機，支援亮/暗雙主題）。
   - 完成 `styles.css` 與 `template.html`（Safe-Area 適配 iPhone 瀏海與 iPad、觸控最小 40px+ 按鈕）。
4. **預設圖卡與單機打包器**：
   - 產生 20 張中英雙語向量水果圖卡於 `cards/`（`01_Apple_蘋果.svg` ～ `20_Melon_哈密瓜.svg`，原 8 張幸運卡備份於 `cards_lucky_backup/`）。
   - 透過 `scripts/generate_icons.js` 產出 `icon-192.png` 與 `icon-512.png`。
   - 透過 `scripts/build_standalone.js` 封裝出自包含單一檔案 `index.html`（約 229 KB）。
5. **教育版「魔法驚喜抽抽樂」與進階設定重構 (`slot.js` / `template.html` / `app.js`)**：
   - 首頁簡潔專注呈現拉吧舞台與 `1 格 / 2 格並列 / 3 格並列 / 三連驚喜` 切換，其餘功能（模式切換、圖卡資料夾、座號 1-99、紀錄、軟刪除回收桶、備份同步）統一收整至「⚙️ 進階設定與管理中心」。
   - 實作約 5 秒「慢速啟動 → 中段加速 → 尾段緩慢滑動停定」S 型曲線 (`easeSlowFastSlow`)，停定不跳換圖卡，並為中籤滾軸與 5 秒放大視窗加上動態「七彩框」。
   - 新增「📋 循序排列」與「🔀 隨機排列（可重洗牌）」環形滾輪帶 (`buildCircularTrackItems`)，停止後上下緣真實呈現該排列之相鄰上下張圖卡；右側升級為具金屬接頭、凹槽陰影、高光紅球與彈性壓縮動畫的 3D 立體拉桿。
   - 座號模式 (1-99) 新增 12 色漸層高對比大型數字徽章（`.seat-color-0`～`11`），於拉吧、座號網格與放大展示窗皆清晰醒目。
   - 新增獨立範例圖卡資料夾支援（`scanCardDecks` + `activeDeckId`）：完成 `cards/童小點地圖物品圖卡/` 17 張掃描圖裁切去白邊並加上英文單字與繁體中文名稱（`01_Cake_蛋糕.webp`～`17_Dog_方塊小狗.webp`），與 `cards/水果範例圖卡/`（20 張）各自獨立，可於首頁或進階設定自由切換。
   - 對接 GitHub 儲存庫 `https://github.com/cs22study/slotsbar777`（合併 `origin/main` 與 `.nojekyll`，便於 GitHub Pages 靜態網頁全球發布）。
   - 全介面移除 `777` 與 `水果` 字樣，網頁名稱更新為活潑的教育友善品牌「魔法驚喜抽抽樂｜趣味拉吧＆幸運轉盤」。
6. **GAS 選用雲端模組 (`gas/`)**：
   - 建立 `gas/Code.gs`、`gas/appsscript.json`、`.claspignore`、`.clasp.json.example`。
7. **自動化測試**：
   - `tests/unit/*.test.js`：11 項單元測試全數通過。
   - `tests/e2e/run_e2e.js`：驗證 `file://` 單機啟動、預設 777 拉吧＋20 張水果圖卡、Desktop/iPad/iPhone 版面、1-99 座號、軟刪除還原、圖卡資料夾上傳、轉盤/翻牌/數位模式與實機截圖。
