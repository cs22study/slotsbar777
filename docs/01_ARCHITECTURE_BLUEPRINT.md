# 01_ARCHITECTURE_BLUEPRINT — 系統架構藍圖

## 1. 零成本全靜態 + 單機打包架構
本系統嚴格遵守「零花費」與「可單機執行」原則，採雙層交付架構：

1. **原始碼開發層 (`src/`)**：模組化拆分安全性、隨機引擎、狀態管理、IndexedDB、Web Audio 音效、轉盤 Canvas、翻牌 3D、數位滾輪與主控制器，便於單元測試與維護。
2. **單機交付層 (`index.html`)**：透過 `scripts/build_standalone.js` 將 `src/css`、`src/js`、`icon-192.png` 及 `cards/` 資料夾內所有圖檔編碼為內嵌資源，產出單一自包含 `index.html`（無任何外部 CDN 或 `<script type="module">` 依賴，確保在 `file://` 及 iOS 檔案 App 離線直開 100% 正常）。

## 2. 跨平台圖卡載入機制設計
為解決不同作業系統對「讀取資料夾全部圖卡」之瀏覽器權限差異，設計三軌並存機制：
- **軌道 A（GitHub Pages 雲端資料夾與單機打包內嵌）**：將圖卡放入專案 `cards/` 獨立資料夾（預設優先載入 `cards/童小點地圖物品圖卡 (修12)/` 12 張精選圖卡，並包含 `水果範例圖卡` 20 張與 `童小點地圖物品圖卡` 17 張），執行 `npm run build` 後自動封裝進 `index.html` 的 `window.__BUNDLED_CARDS__` 與 `window.__BUNDLED_DECKS__`，推送至 GitHub Pages 後 iPad 開啟網址即可直接使用；同時 `sw.js` 採 Network-First 導覽策略確保線上更新即時生效。
- **軌道 B（PC / Android 資料夾直選）**：使用 `<input type="file" webkitdirectory directory multiple accept="image/*">` 一鍵載入指定資料夾內全部圖卡。
- **軌道 C（Apple iPad / iPhone 通用批次選取）**：iOS Safari 不支援 `webkitdirectory`，故提供專屬「批次全選圖卡」按鈕 (`multiple accept="image/*"`) 與拖曳上傳，在 iOS「檔案」App 進入目標資料夾後點「全選」即可一次載入全部圖卡並寫入 IndexedDB 離線保存。

## 3. 核心功能矩陣
| 抽取對象 (`targetMode`) | 抽牌樣式 (`drawStyle`) | 支援設定 |
|---|---|---|
| `seats` 座號 (1-99) | `wheel` 幸運轉盤 / `card` 翻牌 / `digital` 數位滾輪 | 範圍 (1-99)、跳號區間、自訂常用名單、單號軟刪除 |
| `cards` 資料夾圖卡 | `wheel` 幸運轉盤 / `card` 翻牌 / `digital` 數位滾輪 | 打包預設圖卡 + 執行期資料夾圖卡、個別啟用/停用/軟刪除 |
| `combo` 雙重配對 | `wheel` / `card` / `digital` | 同時抽取「座號 + 對應圖卡」，適合班級獎勵與活動抽獎 |

## 4. 選用雲端架構 (GAS + Google Sheets)
- 前端完全離線即可運作；若需跨設備備份設定或紀錄，可部署 `gas/Code.gs` 至免費 Google Apps Script。
- 透過 `PropertiesService` 儲存加鹽 SHA-256 PIN 雜湊與試算表白名單 ID，確保敏感資訊絕不出現在前端原始碼。
