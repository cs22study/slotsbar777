# 06_SECURITY_AND_COMPLIANCE — 資安與合規檢查表

1. **XSS 防護**：
   - 前端所有動態文字皆經 `textContent` 寫入 DOM，杜絕 `innerHTML` 字串拼接。
   - 使用者上傳或打包之 `.svg` 圖卡皆經 `LuckySecurity.sanitizeSvg()` 強制移除 `<script>`、`<iframe>`、`<foreignObject>`、`on*` 事件與 `javascript:` URI。
2. **敏感密碼雲端比對**：
   - 選用之 GAS 雲端同步模組在瀏覽器端不保存 PIN 碼（`<input type="password">` 僅即時傳送後不寫入 `localStorage`）。
   - GAS 端使用 `PropertiesService.getScriptProperties()` 保存 `ADMIN_PIN_SALT` 與 `ADMIN_PIN_HASH`（SHA-256），並以固定時間比較函式 `constantTimeEquals_()` 防止時序攻擊。
3. **白名單鎖定 ID**：
   - `gas/Code.gs` 透過 `isAllowedSpreadsheet_()` 檢查傳入之 `spreadsheetId` 是否存在於 `ALLOWED_SPREADSHEET_IDS` Script Property 白名單內。
   - 前端亦以 `LuckySecurity.isValidGasUrl()` 限制僅能連線至 `https://script.google.com/macros/s/.../exec`。
4. **零外部追蹤與資料不外洩**：
   - 單機執行時不發送任何網路請求，所有座號、圖卡與紀錄均存於使用者裝置本機 (`localStorage` + `IndexedDB`)。
