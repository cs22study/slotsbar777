# 05_TODO_LIST — 完成狀態與未來擴充清單

## 已完成項目 (v1.0.0)
- [x] 預設座號 1-99 任意範圍、逗號跳號與常用預設儲存
- [x] 指定資料夾 (`cards/`) 圖卡掃描與一鍵打包進單機 `index.html`
- [x] 網頁執行期即時載入資料夾圖卡（電腦/Android 資料夾選取 + iPad/iPhone 全選批次匯入 + 拖曳匯入 + IndexedDB 離線保存）
- [x] 三種抽牌樣式：幸運轉盤 (`wheel`)、3D 翻牌 (`card`)、數位滾輪 (`digital`)
- [x] 三種抽取對象：純座號 (`seats`)、純圖卡 (`cards`)、座號+圖卡雙重配對 (`combo`)
- [x] 連抽數量 (1/2/3/5) 與不放回/可重複切換
- [x] 軟刪除回收桶 (座號/圖卡/紀錄) + 一鍵還原 + 30 步 Undo + JSON 備份 + CSV 匯出
- [x] Apple iPad / iPhone Safe-Area 與響應式 RWD 適配、亮/暗雙主題、Web Audio 音效
- [x] 11 項單元測試 + Desktop / iPad / iPhone / `file://` E2E 自動化驗證
- [x] 圖文並茂 `.docx` / `.pdf` 操作手冊與操作流程圖

## 後續可選擴充建議
- [ ] Google Drive 指定資料夾一鍵同步匯入圖卡（於 GAS 端新增 `DriveApp.getFolderById` 白名單端點）
- [ ] 多班級分頁快速切換與匯入 Excel/CSV 學生姓名對應座號
- [ ] 投影機全螢幕簡報模式快捷鍵 (`F11` / 全螢幕按鈕)
