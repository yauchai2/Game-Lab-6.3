# Director 驗證

每次加入對白、物品名稱或雙人提示後，在安裝了 `fonttools` 與 `brotli` 的 Python 環境執行 `npm --prefix citadel run test:type`。檢查範圍涵蓋遊戲內嵌的兩套字型及加入頁字型，另有八個獨立圖示沿用系統符號。缺字時用 `citadel/web/type_assets.py` 註明的來源版本重建字型，避免把整份字庫放進啟動畫面。

`npm --prefix citadel run test:post` 涵蓋郵路、回信、野餐、旅裝及試招。`npm --prefix citadel run test:safety` 會真的下載再匯入戰鬥備份。前置 `WK=1` 會將支援切換引擎的測例改用 WebKit。

- `npm --prefix citadel run test:journey` 驗證目前五章和大航路的單人、同屏旅程。可指定 `SRC` 為遊戲 HTML 絕對路徑或使用 `URL`。用 `CASES=05 PLAYERS=2` 僅測同屏首章和大航路。舊 `playtest.cjs` 可用 `test:journey:vintage` 對照舊版固定十二波的原型，不適用本版。
- `npm --prefix citadel run test:scenes` 以獨立使用者資料和本機伺服器，同時打開 Studio 常規試玩與指定片段，檢查回報及存檔隔離。加 `FULL=1` 會逐一載入章節各路線及城鎮標記。

[Beta 19.3 · 大潮遠征、存檔相容與同屏合作](BETA-19-3.md)

[Beta 19.2 · 角色模型、環境材質和即時光影](BETA-19-2.md)

[Beta 19.1 · 連線、區網畫面與主城效能](BETA-19-1.md)

[Beta 19 · 風渡城與五境的重拍、效能及驗收](BETA-19.md)

[Beta 18.1 · 回信與實地重現](BETA-18-1.md)

[Beta 18 · 群島、郵路、雙人及離線遊戲](BETA-18.md)

[Beta 16 追擊與試配](BETA-16.md) · [Beta 15 玩法對照、測試入口與樣本限制](BETA-15.md) · [Beta 14 回退基準](BETA-14.md)

在獨立工作區根目錄，使用 Node 22、Python 3.10 以上及 Google Chrome。WebKit 測試需另備 Playwright 對應版本的 WebKit。輸出目錄每次使用新名稱。

```sh
npm ci --prefix citadel --ignore-scripts --no-audit --no-fund
python3 -B -m unittest discover -s tests/director
python3 -B tools/director/verify.py
python3 -B citadel/web.py --out dist/preview
python3 -B tools/director/verify.py dist/preview
node tests/director/launch.cjs dist/preview
WK=1 node tests/director/launch.cjs dist/preview
node citadel/migration8-check.cjs
python3 -B tools/director/matrix.py smoke test-results/first
npm --prefix citadel test
```

啟動測試自建本機服務及臨時瀏覽器資料，點擊或觸碰封面後檢查新手主城，再用 Enter 出戰。模擬手機版面不能代替實機效能和完整觸控驗證。

| 模式 | 局數 | 用途 |
|---|---:|---|
| smoke | 300 | 提交檢查，5 章 × 4 水平 × 5 職業 × 3 姿態 |
| beta | 1,500 | 每組 5 個種子，覆蓋五流派 |
| release | 30,000 | 每組 100 個種子，大型正式版驗收 |

以 beta 或 release 取代 smoke，另選輸出目錄。可按資源指定 --workers 2。保留 report.json 和各組原始 JSONL 在本機。比較相同模式、種子、FPS 及裝備設定。時間為模擬遊戲時間。AI 運行真實戰鬥與配裝邏輯，略過繪圖及持久寫入，不能驗證畫面或推斷真人通關率。候選版再做實際控制、前十分鐘、存檔及跨裝置比較。

CI 對 develop、main 的 PR 及 main 提交執行版本、引用、打包、內容雜湊、Chrome、舊檔讀取及 300 局檢查。正式版 PR 另有 npm 完整回歸。測試結果可在 Actions 下載。未解問題見 [基準紀錄](BASELINE.md)。
