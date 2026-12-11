# 07_RECOVERY_RUNBOOK — 軟刪除、Git 與 clasp 雙向復原手冊

## 1. 使用者操作層復原（零技術門檻）
- **誤刪座號 / 圖卡 / 抽籤紀錄**：
  1. 點擊上方「↩️ 復原」按鈕可立即回退最近一次操作（最多支援 30 步）。
  2. 點擊「🗑️ 回收桶」視窗，在對應分類點選「♻️ 還原」即可將項目恢復至原本位置。
- **跨裝置或重置前還原**：
  - 於「☁️ 備份/同步」點擊「📤 匯出備份檔」保存 `.json`，隨時可用「📥 匯入備份檔」還原。

## 2. 程式碼層復原 (Git 版控)
```bash
# 檢視提交紀錄
git log --oneline -n 10

# 還原單一檔案至最後一次穩定提交
git checkout -- index.html

# 若打包失敗需重建 index.html
node scripts/build_standalone.js
```

## 3. GAS 雲端腳本雙向版控 (clasp)
> 注意：`.clasp.json` 包含專案 scriptId，已列入 `.gitignore` 防止外洩；首次部署請複製 `.clasp.json.example` 為 `.clasp.json` 並填入您的 Script ID。

```bash
# 推送本地 gas/ 程式碼至 Google Apps Script
npx clasp push

# 從 Google Apps Script 拉取線上修改
npx clasp pull
```
首次啟用雲端驗證請於 GAS 編輯器執行一次：
`setupSecurityProperties("您的試算表ID", "您的管理員PIN碼")`
