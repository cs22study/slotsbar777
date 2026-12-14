# 00_MASTER_INDEX — 抽牌選號器_網頁轉盤看手氣lucky 總覽索引

> 最後更新：2026-12-14
> 專案狀態：已完成 iPad 全版面放大與全螢幕模式、12 張童小點精選圖卡綁定 GitHub Pages 雲端資料夾並設為預設、單機打包 (`index.html`)、跨裝置 RWD、軟刪除/復原、GAS 選用雲端模組與自動化測試均已完成並驗證通過。

## 1. 專案定位
- **名稱**：`抽牌選號器_網頁轉盤看手氣lucky`
- **目標平台**：Apple iPad / iPhone (Safari & 檔案 App)、Android 手機與平板、桌面瀏覽器 (Edge / Chrome / Safari / Firefox)
- **運行模式**：單一自包含網頁檔 `index.html` 可直接雙擊離線 (`file://`) 執行，亦支援 GitHub Pages PWA 安裝至主畫面。

## 2. 文件導覽清單
| 文件名稱 | 用途說明 |
|---|---|
| [00_MASTER_INDEX.md](./00_MASTER_INDEX.md) | 專案文件總索引與快速導航 |
| [01_ARCHITECTURE_BLUEPRINT.md](./01_ARCHITECTURE_BLUEPRINT.md) | 系統架構、離線打包與跨平台資料夾讀卡設計 |
| [02_HANDOVER_CONTEXT.md](./02_HANDOVER_CONTEXT.md) | 工作交接脈絡、關鍵技術決策與開發原則落實說明 |
| [03_WORK_LOG.md](./03_WORK_LOG.md) | 開發歷程與自動化測試驗證記錄 |
| [04_MODULE_SPECS.md](./04_MODULE_SPECS.md) | 各模組 API 與檔案職責規格 |
| [05_TODO_LIST.md](./05_TODO_LIST.md) | 已完成項目與後續可擴充建議 |
| [06_SECURITY_AND_COMPLIANCE.md](./06_SECURITY_AND_COMPLIANCE.md) | 資安防護清單 (XSS / PIN 雲端比對 / 白名單 ID) |
| [07_RECOVERY_RUNBOOK.md](./07_RECOVERY_RUNBOOK.md) | Git / clasp 雙向版控與軟刪除災難復原手冊 |
| `抽牌選號器_操作手冊.docx` | 圖文並茂之 Word 詳細操作手冊 |
| `抽牌選號器_操作手冊.pdf` | 同步輸出之 PDF 詳細操作手冊 |
| `童小點闖關遊戲玩法_3關卡.docx` | 童小點闖關遊戲玩法（1 格 / 2 格 / 3 格）可編輯 Word 說明卡 |
| `童小點闖關遊戲玩法_3關卡.pdf` | 童小點闖關遊戲玩法（1 格 / 2 格 / 3 格）3 頁 A4 橫式列印 PDF |
| `images/gameplay_level1_1slot.png` ～ `level3_3slots.png` | 3 張闖關遊戲玩法圖卡（1 格 / 2 格 / 3 格抽籤與童小點手把操控） |
| `images/workflow_overview.png` | 簡要系統操作流程圖 |
| `images/screen_*.png` | 電腦 / iPad 橫直式 / iPhone 實機測試截圖 |

## 3. 快速指令速查
```bash
# 重新掃描 cards/ 資料夾並打包單機 index.html
npm run build

# 打包三星 / Android 平板可安裝的已簽章 APK (android/dist/LuckySlotApp-Android.apk)
npm run build:apk

# 執行單元測試 (11 項)
npm run test:unit

# 執行無頭瀏覽器 E2E 跨裝置測試 (Desktop / iPad / iPhone / file://)
npm run test:e2e

# 產生操作流程圖與 docx / pdf 操作手冊
npm run docs:manual

# 產生童小點闖關 3 張遊戲玩法圖卡與 pdf / docx
npm run docs:gameplay
```
