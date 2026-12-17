# 專案架構

## 現有可建置路徑

```text
citadel/index.html ── 依宣告次序載入 JS 與 CSS
citadel/common/    ── 背包、合成、裝備與共用規則
citadel/title/     ── 開始畫面
citadel/web/       ── 載入與材質處理
UI/、scene/、grove/、items.js ── 跨目錄相依
citadel/web.py + citadel/build.py ── 獨立輸出至 dist/
tools/director/    ── 路徑、版本、發布及模擬
tests/director/    ── 協作工具與打包版啟動驗收
docs/              ── 設計、工程、測試、交接、協作
.github/           ── 任務、審查及 CI
```

本機歷代原型及美術原稿中有未受 Git 管理的內容。不要從工作目錄打包整棵樹。程式庫的來源以 Git 追蹤檔案為準。私人原稿留在本機。

## 分階段遷移

| 階段 | 來源 → 目標 | 退出條件 |
|---|---|---|
| 1 | 測試和建置工具 → tests/、tools/ | 已新增的檢查先行，保留現有 npm 入口與相對路徑 |
| 2 | 平衡數值、掉落表、語言 → data/、locales/ | 舊資料可讀，固定種子樣本一致 |
| 3 | 版本遷移與存檔 → src/save/ | 通過損壞、舊檔及渠道隔離測試 |
| 4 | 場景與輸入 → src/ui/、src/input/、src/rendering/、src/audio/ | 依賴順序、鍵鼠、觸控及手掣驗證 |
| 5 | 系統 → src/core/、world/、characters/、enemies/、combat/、inventory/、loot/、progression/、ai/、debug/ | 逐模組等價驗證，遊戲計算與視覺分開 |
| 6 | 已獲發布准許的資源 → assets/ | 授權、載入、大小與快取驗證，核准後才搬動原型 |

每次只搬一個可單獨驗證的單元。先列出 HTML、Python、樣式及測試內的引用，同一 PR 更新打包規則、路徑白名單、areas.json 和測試。先跑等價驗證，再改玩法。不要為了對齊目錄圖一次搬動 #2 正在編輯的程式。
