# 02_HANDOVER_CONTEXT — 工作交接脈絡

## 1. 開發原則落實對照
1. **自行撰寫與完整自動化測試驗證**：
   - `tests/unit/*.test.js` 使用 Node 內建 `node:test` 驗證資安消毒、1-99 解析、`crypto.getRandomValues` 無偏差隨機、軟刪除與復原、不放回抽池。
   - `tests/e2e/run_e2e.js` 使用 `playwright-core` 驅動真實 Chromium/Edge 以 `file://` 開啟 `index.html`，驗證 Desktop (`1280x860`)、iPad (`768x1024`)、iPhone (`390x844`) 零溢位與三種抽牌模式流程。
2. **避免資料外洩與資安風險**：
   - 前端全面禁用 `innerHTML` 拼接動態內容，一律使用 `textContent` 與 `document.createElement`。
   - 匯入與打包 `.svg` 圖檔前均執行 `LuckySecurity.sanitizeSvg()`，移除 `<script>`、`on*` 事件與 `javascript:` URI。
   - 雲端同步 PIN 碼僅於輸入後即時傳送至 GAS 端比對 SHA-256 雜湊，不存於 `localStorage`，且試算表 ID 需通過 GAS 白名單驗證。
3. **隨時可復原**：
   - 座號停用、圖卡刪除、歷史紀錄刪除皆採「軟刪除 (`deletedAt`)」並集中於「🗑️ 回收桶」視窗一鍵還原，且支援 30 步操作 `↩️ 復原 (Undo)` 與 JSON 完整匯出/匯入。
   - 專案已初始化 Git 版控並附 `.claspignore` / `.clasp.json.example` 供 GAS 雙向版控。
4. **零花費**：
   - 無付費套件、無外部 API、無付費字型或 CDN；PWA 與靜態託管可直接部署至免費 GitHub Pages。
5. **節省 Token**：
   - 所有架構決策、API 規格與復原步驟均結構化寫入 `docs/`，後續接手視窗僅需閱讀 `docs/00_MASTER_INDEX.md` 與對應文件即可繼續開發。

## 2. 關鍵技術陷阱與解法紀錄
- **PowerShell `npm` 原則阻擋**：本機 Windows PowerShell 執行原則禁止 `.ps1`，指令中統一使用 `npm.cmd` 或 `node`。
- **`file://` 單機開檔 CORS 限制**：`<script type="module">` 與靜態 `<link rel="manifest">` 在 `file://` 協定下會受瀏覽器 CORS 阻擋。本專案以「經典 IIFE 模組拼接 + `location.protocol` 判斷動態掛載 manifest 與 Service Worker」徹底解決，`file://` 開檔零 Console Error。
- **iOS Safari `webkitdirectory` 相容性**：部分 iOS 版本對資料夾屬性支援有限，因此 UI 同時提供 PC/Android 專用「選取整個資料夾」與 iPad/iPhone 專用「批次全選圖卡」，確保全裝置皆能一次載入資料夾內全部圖卡。
