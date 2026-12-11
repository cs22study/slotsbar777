# 抽牌選號器_網頁轉盤看手氣lucky

跨平台、零花費、可單檔離線執行的座號（1–99）與資料夾圖卡抽籤轉盤工具，完整支援 **Apple iPad / iPhone、Android 手機平板與電腦網頁**。

## 核心特色
- **預設 777 水果盤拉吧起啟頁面**：開啟即顯示復古水果拉霸機台與右側紅球拉桿，支援 **1 種 / 2 種並列 / 3 種並列 / 777 三連線** 切換、快停前慢速滑動漸停（停定後不跳換圖卡），並可自訂中獎放大展示秒數（預設 **5 秒**後自動關閉）。
- **內建 20 組中英雙語水果圖卡**：存放於 [cards/](cards/)（含水果插畫、英文單字與中文水果名，如 `Apple / 蘋果` ～ `Melon / 哈密瓜`）。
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
