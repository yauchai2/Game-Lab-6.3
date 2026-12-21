# FB-103 / FB-104 / FB-105 · Beta 15 玩法交接

Director，分支 `codex/bridge-journey-15`，基於 [#10](https://github.com/yauchai2/Game-Lab-6.3/pull/10) 的 0578b9c。目標為 develop 的草稿 PR。這次只更新公開 Beta，不合併正式來源線。部署 SHA 以 Pages 歷史及 PR 記錄為準。

## 接手點

- 22f59b0 和 e46430e 加入首章、場內四選一、十五把武器、合成、草靶、戰報、撤銷及復盤。共邊優先順序由 `Techniques.resolve` 決定。改彈道時一併檢查 `Practice` 和 `Sight`。
- c25d57c 和 427f21e 加入四章地形、路口與泉水、收藏試裝及挑戰。臨時演練不可寫回配置或掉落。
- cbca945 和 faabeec 加入選物 AI、恢復測試、瞄準點、十字弓和拳套修正。040f4d6 加入對照工具與模型打包快取檢查。
- 與本機 `codex/farbound-minimal-items` d4a79cc 有 11 條相同路徑。集中在 canvas-pack、common/gems、common/rules、field、first-steps、index、interface、passage、web 及 workshop。此分支沒有取用該工作區未發布素材。後續由 Director 分開審核拾取區定位、物品提示、打包器，再重跑回歸。不得用整檔覆蓋。可靠性分支所改的六條路徑獨立保留。
- 下一輪請先觀察玩家放分裂的意圖、是否會改站位、能否辨別收藏。保留操作紀錄與分支結果後才調數值。[驗收與指令](../testing/BETA-15.md)

## 存檔與部署範圍

新旅程使用 `run.rules15`，舊 Beta 存檔保留舊規則。舊版、候選、新手分槽、舊版、再進候選的回退測試已在 Chrome 和 WebKit 通過。測試也覆蓋舊旅程打完再開新旅程、營地重載、金幣與正式版哨兵。新規則的完整回退能力以實際測到的情境為限。遇到復原失敗先保留原檔。

站點 `yauchai2/yauchai2.github.io` 由 a887f63 更新至 68eb059（來源 e0f5a33，beta.1）。beta.2 修復使用者在 AI 整備中按接手時缺少四選一，並釐清除錯列的存檔標示。以 68eb059 為基準，僅改動 `farbound/beta/index.html` 與新增 `farbound/beta/assets/city.72146bf811a56dca.js`。保留所有舊資產。測試要在 AI 取物前後各接手一次，並用 Z 復原到相同四件。

經授權回退時以新提交只還原該入口，先驗證舊程式可讀現有旅程。若新進度無法安全讀入，優先向前修復。正式 `/farbound/`、站點首頁、dev、舊網址和共用檔案均不更動。
