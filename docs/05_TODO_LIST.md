# 05_TODO_LIST — 完成狀態與未來擴充清單

## 已完成項目 (v1.0.0)
- [x] 預設座號 1-99 任意範圍、逗號跳號與常用預設儲存
- [x] 內建 20 組中英雙語水果向量圖卡 (`cards/`) 並一鍵打包進單機 `index.html`
- [x] 777 復古水果盤拉吧抽卡模式（含右側紅球拉桿與三軸逐一停定）作為預設起啟頁面
- [x] 網頁執行期即時載入資料夾圖卡（電腦/Android 資料夾選取 + iPad/iPhone 全選批次匯入 + 拖曳匯入 + IndexedDB 離線保存）
- [x] 四種抽牌樣式：777水果拉吧 (`slot`)、幸運轉盤 (`wheel`)、3D 翻牌 (`card`)、數位滾輪 (`digital`)
- [x] 三種抽取對象：純座號 (`seats`)、純圖卡 (`cards`)、座號+圖卡雙重配對 (`combo`)
- [x] 連抽數量 (1/2/3/5) 與不放回/可重複切換
- [x] 軟刪除回收桶 (座號/圖卡/紀錄) + 一鍵還原 + 30 步 Undo + JSON 備份 + CSV 匯出
- [x] Apple iPad / iPhone Safe-Area 與響應式 RWD 適配、亮/暗雙主題、Web Audio 音效
- [x] 11 項單元測試 + Desktop / iPad / iPhone / `file://` E2E 自動化驗證
- [x] 圖文並茂 `.docx` / `.pdf` 操作手冊與操作流程圖

## 後續可選擴充建議
- [x] iPad 全版面放大拉吧機與「⛶ 全螢幕」沉浸切換（解決 iPad 版面偏小問題）
- [x] 「童小點地圖物品圖卡 (修12)」12 張雙語圖卡直接綁定 GitHub Pages 雲端資料夾並設為首頁預設
- [ ] Google Drive 指定資料夾一鍵同步匯入圖卡（於 GAS 端新增 `DriveApp.getFolderById` 白名單端點）
- [ ] 多班級分頁快速切換與匯入 Excel/CSV 學生姓名對應座號
