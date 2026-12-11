# 魔法驚喜抽抽樂｜趣味拉吧＆幸運轉盤（抽牌選號器）

跨平台、零花費、專為教學與活動打造的單檔離線圖卡與座號（1–99）抽籤工具，完整支援 **Apple iPad / iPhone、Android 手機平板與電腦網頁**。

- **GitHub Repository**：https://github.com/cs22study/slotsbar777
- **GitHub Pages 靜態網頁部署**：支援 `main` 分支根目錄一鍵發布 (`index.html` + `.nojekyll` + PWA `manifest.json`)。

## 核心特色
- **簡潔首頁 ＋ 進階設定分流**：首頁專注呈現「趣味拉吧」抽籤舞台與 **1 格 / 2 格並列 / 3 格並列 / 三連驚喜** 切換；其他進階功能（抽取對象、樣式切換、圖卡資料夾、座號 1–99、紀錄與復原）皆整潔收錄於右上角「⚙️ 進階設定」。
- **5 秒「慢 → 快 → 慢」流暢曲線與七彩中籤框**：拉吧轉動從緩慢啟動加速至中段，最後以長尾緩慢滑動精準停定（不跳換圖卡），並以閃耀 **七彩框** 標示中籤圖卡、放大展示 5 秒後自動關閉（秒數可自訂）。
- **教育友善命名**：全面採用活潑親切的「魔法驚喜抽抽樂／趣味拉吧」介面，無博弈或特定主題字詞限制，適合各科字卡、獎卡與班級活動。
- **兩組獨立雙語圖卡資料夾**：
  - [cards/水果範例圖卡/](cards/水果範例圖卡/)（20 張雙語水果圖卡）
  - [cards/童小點地圖物品圖卡/](cards/童小點地圖物品圖卡/)（17 張裁切去白邊並附英文單字與繁體中文名稱之物件圖卡）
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

## 開發與建置指令
```bash
npm install
npm run build        # 掃描 cards/ 並重新打包單機 index.html
npm run test:unit    # 執行 11 項單元測試
npm run test:e2e     # 執行跨裝置 (Desktop / iPad / iPhone / file://) E2E 測試
npm run docs:manual  # 重建操作手冊 .docx
```

## 文件與手冊
- 交接索引：[docs/00_MASTER_INDEX.md](docs/00_MASTER_INDEX.md)
- 詳細操作手冊 (Word)：[docs/抽牌選號器_操作手冊.docx](docs/抽牌選號器_操作手冊.docx)
- 詳細操作手冊 (PDF)：[docs/抽牌選號器_操作手冊.pdf](docs/抽牌選號器_操作手冊.pdf)
- 簡要操作流程圖：[docs/images/workflow_overview.png](docs/images/workflow_overview.png)
