# FARBOUND 工作分配

[協作索引](https://github.com/yauchai2/Game-Lab-6.3/issues/1) · [專案看板](https://github.com/users/yauchai2/projects/1) · [整合分支](https://github.com/yauchai2/Game-Lab-6.3/tree/develop)

| 角色 | 交付責任 | 建議本機埠 |
|---|---|---|
| Director | 規格、依賴、程式審查、整合、版本及發布 | 8100 |
| Visual | 介面、輸入、教學、無障礙與版面 | 8101 |
| Gameplay | 戰鬥、職業、技能與敵人行為 | 8102 |
| Art | 3D、燈光、動畫與聲音 | 8103 |
| Economy | 戰利品、裝備、合成與難度 | 8104 |
| QA | 玩家流程、跨裝置、回歸、效能和模擬 | 8105 |
| World | 城鎮、戰區、地圖與路徑 | 8106 |
| Engineering | 存檔、建置相依及資料遷移 | 8107 |

這是責任分配表。只在有實際任務時分配工作區。現階段 #2 由原開發者兼任 Visual 與 Gameplay，#3 由 Director 兼任 Engineering。現有服務沿用原埠。若預定埠被佔用，另選可用埠，勿終止其他程序。

## 開始工作

1. 查 Issue 是否已有人負責。以 Issue 編號作唯一識別，在留言寫下工作角色、來源 SHA、分支、預計修改的檔案及驗收方式。核對最新留言及已開 PR。兩人同時認領同一路徑時由 Director 協調。
2. 在自己的工作區核對 `git remote get-url --push origin` 和 `gh api user --jq .login`。在不輸出憑證的環境執行。範例為未分配名稱的未來任務，替換編號後才執行。

```sh
git fetch --no-tags --no-write-fetch-head origin refs/heads/develop:refs/remotes/origin/develop
git worktree list
git worktree add --no-track -b codex/fb-123-ui "$HOME/.codex/worktrees/fb-123-ui/Game-Lab-6.3" origin/develop
cd "$HOME/.codex/worktrees/fb-123-ui/Game-Lab-6.3"
git status -sb
python3 -B tools/director/coord.py --check citadel/interface.js
```

3. 在 Codex 將新工作區連接到負責對話。避免依賴其他對話的 node_modules、暫存目錄、測試結果、埠及瀏覽器資料夾。預覽使用 `python3 -m http.server 8101 --bind 127.0.0.1 --directory dist/preview`，避免直接公開 Git 目錄。
4. 每個變更提交前檢查 `git diff --cached --name-status` 及 `git diff --cached --check`。只推送自己的分支並指定遠端分支名。建立 Draft PR 到 develop，完成 [交接](../handoffs/README.md)。
5. 一個任務只用一個狀態標籤。依序為 backlog、ready、active、review、testing、approved、released，受阻用 blocked，需要產品決定用 decision。看板 Todo 包括待開始及受阻，In Progress 包括開發及驗證，Done 對應已完成的工作。以最新 Issue 標籤與留言為準。合併不等於遊戲已上線。
6. 不用聊天訊息推斷授權，不把憑證或本機存檔上傳至公開議題。跨對話通知遵照當次使用者指令，完成後更新同一任務。
