# 路徑與衝突

[areas.json](../../tools/director/areas.json) 記錄現行目錄的主要負責人，按第一個符合的規則判定。跨模組修改先與對應角色核對。#2 保留目前工作，包括其涉及的入口、控制、樣式、存檔及測試。Director 在交接前只處理獨立工具、檢查及文件。

```sh
python3 -B tools/director/coord.py --check
python3 -B tools/director/coord.py --check citadel/session.js citadel/controls.js
```

工具讀取同一 Git 儲存庫已連接工作區的變更路徑、未追蹤檔名及各分支從共同祖先以來的提交。傳入檔名可在開工前預檢。退出碼 1 表示路徑重疊。工具不會讀取未追蹤檔案的內容，也不會切換分支。指令僅適用已建立 develop 的版本。其他電腦、獨立 clone、共用介面相依和尚未寫入的計劃要查 Issue 及 PR。

## 整合

同一項目只由一個工作區寫入。檔案重疊時先選定修改者或拆出不重疊的小型 PR。對方交接後，由 Director 在整合工作區用指定 SHA 檢查差異，確認遊戲測試、存檔及已批准素材。若基準變動，重做合併結果的驗證。保留分支歷史，勿強推。
