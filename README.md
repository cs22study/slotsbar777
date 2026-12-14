# 魔法驚喜抽抽樂｜趣味拉吧＆幸運轉盤（抽牌選號器）

跨平台、零花費、專為教學與活動打造的單檔離線圖卡與座號（1–99）抽籤工具，完整支援 **Apple iPad / iPhone、Android 手機平板與電腦網頁**。

- **GitHub Repository**：https://github.com/cs22study/slotsbar777
- **GitHub Pages 靜態網頁部署**：支援 `main` 分支根目錄一鍵發布 (`index.html` + `.nojekyll` + PWA `manifest.json`)。

## 核心特色
- **純淨全版面拉吧機 ＋ ⚙️ 齒輪集中設定**：一開啟即為佔滿整個 iPad / 電腦螢幕的「趣味拉吧」主舞台，所有進階選項（`1 格 / 2 格並列 / 3 格並列 / 三連驚喜`、抽取對象、樣式切換、圖卡資料夾、座號 1–99、音效與重置、全螢幕、紀錄與復原）皆整潔收錄於右上角浮動 **⚙️ 設定圖示** 視窗內；圖卡於滾軸內以 96% 滿版放大呈現，讓學生一眼直覺唸出英文單字。
- **支援 Apple iPad Sideload 原生 `.ipa` 封裝專案 (`ios/`)**：隨附原生 Swift `WKWebView` 離線全螢幕 App 專案與 `.github/workflows/build-ipa.yml`（GitHub Actions `macos-latest` 自動編譯產出無簽章 `LuckySlotApp-iPad.ipa`，可直接以 Sideloadly / AltStore 側載至 iPad）。
- **支援 Samsung / Android 平板原生 `.apk` 安裝檔 (`android/`)**：隨附原生 Android `WebView` 沉浸全螢幕專案、一鍵打包腳本 (`npm run build:apk`)、`.github/workflows/build-apk.yml` 與已簽章發行檔 [android/dist/LuckySlotApp-Android.apk](android/dist/LuckySlotApp-Android.apk)，三星平板下載即可直接離線安裝。
- **5 秒「慢 → 快 → 慢」流暢曲線與七彩中籤框**：拉吧轉動從緩慢啟動加速至中段，最後以長尾緩慢滑動精準停定（不跳換圖卡），並以閃耀 **七彩框** 標示中籤圖卡、放大展示 5 秒後自動關閉（秒數可自訂）。
- **教育友善命名**：全面採用活潑親切的「魔法驚喜抽抽樂／趣味拉吧」介面，無博弈或特定主題字詞限制，適合各科字卡、獎卡與班級活動。
- **三組獨立雙語圖卡資料夾（雲端與離線皆可即開即用）**：
  - [cards/童小點地圖物品圖卡 (修12)/](cards/童小點地圖物品圖卡%20(修12)/)（**預設首選**：精選 12 張雙語地圖物品圖卡 `01_Cake_蛋糕` ～ `12_Dog_方塊小狗`，直接綁定於 GitHub Pages 雲端與單機包，免於 iPad 手動重新上傳）
  - [cards/水果範例圖卡/](cards/水果範例圖卡/)（20 張雙語水果圖卡）
  - [cards/童小點地圖物品圖卡/](cards/童小點地圖物品圖卡/)（17 張完整版裁切去白邊雙語物件圖卡）
  - 支援在首頁或「⚙️ 進階設定」獨立切換各資料夾，亦可匯入自訂資料夾圖片並保存於本機 IndexedDB。
- **單檔離線執行**：根目錄 [index.html](index.html) 已封裝全部程式碼與 20 組預設水果圖卡，複製單一檔案至 iPad / iPhone / Android / 電腦雙擊即可離線使用（亦支援 GitHub Pages PWA 安裝至主畫面）。
- **座號 1–99 自由設定**：支援起訖範圍（1–99 任意數）、跳號區間（如 `1-15, 18, 20-25`）、常用預設存檔與單號軟刪除（請假/停用）。
- **資料夾圖卡整合**：
  1. 事前將圖卡放入 `cards/` 執行 `npm run build` 自動封裝進 `index.html`。
  2. 網頁執行期直接點「選取整個資料夾 (PC/Android)」或「批次全選圖卡 (iPad/iPhone)」載入並快取於本機 IndexedDB。
- **四大抽牌樣式 & 三種抽取對象**：
  - 樣式：`🎰 777水果拉吧`（預設）、`🎡 幸運轉盤`、`🃏 3D 翻牌抽卡`、`⚡ 數位滾輪`
  - 對象：`🖼️ 資料夾圖卡`（預設）、`🔢 座號 (1-99)`、`✨ 雙重配對 (座號+圖卡)`
- **安全與可復原**：XSS 防護與 SVG 淨化、軟刪除回收桶 (`🗑️`)、30 步 `↩️ 復原`、JSON/CSV 匯出、選用 GAS 雲端試算表白名單同步。

## iPad 原生 `.ipa` 與三星 / Android 平板 `.apk` 安裝方式
1. **Apple iPad (`.ipa`)**：推送至 GitHub `main` 分支後，`.github/workflows/build-ipa.yml` 會於免費 `macos-latest` Runner 編譯 [ios/](ios/) 並產出 `LuckySlotApp-iPad.ipa`，請前往 GitHub **Actions** 頁籤下載 `LuckySlotApp-iPad-ipa` 並以 Sideloadly / AltStore 側載安裝。
2. **三星 / Android 平板 (`.apk`)**：直接下載專案內的 [android/dist/LuckySlotApp-Android.apk](android/dist/LuckySlotApp-Android.apk)（或由 GitHub **Actions → Build Android APK** 下載 `LuckySlotApp-Android-apk`），傳入三星平板點擊安裝即可全螢幕離線使用。

## 開發與建置指令
```bash
npm install
npm run build        # 掃描 cards/ 並重新打包單機 index.html
npm run build:apk    # 編譯並簽署 Android APK (android/dist/LuckySlotApp-Android.apk)
npm run test:unit    # 執行單元測試
npm run test:e2e     # 執行跨裝置 (Desktop / iPad / iPhone / file://) E2E 測試
npm run docs:manual  # 重建操作手冊 .docx
```

## 文件與手冊
- 交接索引：[docs/00_MASTER_INDEX.md](docs/00_MASTER_INDEX.md)
- 詳細操作手冊 (Word)：[docs/抽牌選號器_操作手冊.docx](docs/抽牌選號器_操作手冊.docx)
- 詳細操作手冊 (PDF)：[docs/抽牌選號器_操作手冊.pdf](docs/抽牌選號器_操作手冊.pdf)
- 簡要操作流程圖：[docs/images/workflow_overview.png](docs/images/workflow_overview.png)
