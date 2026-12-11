# 04_MODULE_SPECS — 模組規格與職責對照

| 模組路徑 | 全域匯出名稱 | 核心職責 |
|---|---|---|
| `src/js/security.js` | `LuckySecurity` | HTML XSS 跳脫、SVG 惡意標籤與事件清除、圖檔副檔名/MIME 白名單、GAS URL 與試算表 ID 白名單檢核 |
| `src/js/random.js` | `LuckyRandom` | `crypto.getRandomValues` 拒絕採樣均勻隨機數、Fisher-Yates 洗牌、1-99 座號區間/逗號表達式解析 |
| `src/js/store.js` | `LuckyStore` | 單一可信狀態機 (座號、圖卡、歷史紀錄、預設名單、軟刪除回收桶、30 步 Undo、JSON 備份) |
| `src/js/idb.js` | `LuckyIdb` | IndexedDB (`lucky_picker_idb_v1`) 本機持久化大量使用者資料夾圖卡 |
| `src/js/sound.js` | `LuckySound` | Web Audio API 合成拉吧拉桿、滾軸鎖定、轉盤滴答、翻牌與中獎歡呼和弦 |
| `src/js/slot.js` | `LuckySlotUI` | 777 復古水果盤拉吧機台（預設起啟模式），含三軸垂直滾輪、實體感拉桿與逐軸鎖定 |
| `src/js/wheel.js` | `LuckyWheel` | 高解析度 Canvas 幸運大轉盤，支援 1-99 號或圖卡縮圖嵌入與五次方減速動畫 |
| `src/js/cards.js` | `LuckyCardsUI` | 3D CSS `rotateY(180deg)` 翻牌舞台與洗牌波浪動畫 |
| `src/js/digital.js` | `LuckyDigitalUI` | 數位 LED 滾輪選號面板，支援圖卡縮圖預覽與鎖定閃耀效果 |
| `src/js/app.js` | (IIFE 控制器) | 綁定 UI 事件、處理跨平台資料夾/批次圖卡讀取、CSV 匯出、GAS 選用同步 |
| `scripts/build_standalone.js` | CLI 建置腳本 | 掃描 `cards/` 資料夾並產出 100% 自包含離線單檔 `index.html` |
| `gas/Code.gs` | GAS Web App | 雲端白名單鎖定試算表 ID、加鹽 SHA-256 PIN 比對、軟刪除備份存取 |
