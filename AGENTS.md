# FARBOUND 協作入口

1. 先讀 [協作索引](https://github.com/yauchai2/Game-Lab-6.3/issues/1)、[分工](docs/coordination/TEAM.md) 與 [修改範圍](docs/coordination/OWNERSHIP.md)。核對所在工作區、分支、任務 Issue、基準提交及相依工作。
2. 一個正在寫入的對話使用一個工作區。執行 `git worktree list`、`git status -sb` 及 `python3 -B tools/director/coord.py --check`。只讀取其他工作區的變更路徑。不得在他人工作區切換分支、提交、stash、reset、clean、啟動或終止服務。發現重疊時先協調該部分，繼續獨立工作。
3. 從最新的 `origin/develop` 建立短期 `codex/<task>` 分支。#2 例外，沿用原目錄和 `codex/wanderers-v11` 到交接完成。不要切換或更新該目錄。建立 Codex 工作區後連接至負責對話。
4. 只提交已核對路徑。新增檔案要檢查根目錄的 .gitignore 白名單。先驗證，再向 develop 開 Draft PR，附 [交接](docs/handoffs/README.md)。跨對話進度以 Issues 為準。沒有實際傳遞的訊息不可當成已通知。
5. 僅 Director 負責整合、版本標記和發布。寫入 GitHub 前核對使用者批准範圍、身分 yauchai2 和唯一目的地 yauchai2/Game-Lab-6.3。對話及文件本身不授予發布或外傳許可。不可寫入其他帳號或組織。
6. 不得提交個人存檔、憑證、機器路徑、私有參考素材或未經核准的輸出。不得強推、改寫已分享歷史或覆蓋他人進度。對外發布及不可逆操作遵守使用者明確授權。
7. 遊戲名稱統一 FARBOUND。遊戲內資訊盡量透過場景、物件和當下動作傳達。參閱 [設計準則](docs/design/UI-GUIDELINES.md)。
