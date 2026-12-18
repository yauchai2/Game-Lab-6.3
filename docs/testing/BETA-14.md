# FARBOUND 14.0.0-beta.1 驗收

候選程式 b2d0566，以 1393625 為基準。此版只部署到 [公開 Beta](https://yauchai2.github.io/farbound/beta/)。正式入口、開發版、其他舊版及原有共用資產均不在修改範圍。

## 結果

- 目前版本 29 項回歸測試全部通過，另有 4 項 Director 單元測試及 110 個前端相依檔案通過檢查。
- 30,000 局同種子對照，24,807 勝。逐局比對結果改變 0 局。另用獨立種子跑 40,200 局，包含 30,000 局標準難度 24,942 勝、三個進階難度各 3,000 局分別勝 2,293、1,981、1,739 場，以及 1,200 局遠征勝 637 場。詳見 [前次測量方法](STABILITY.md)。
- 五職業各三種開局通過。首章腳本採用較慢操作節奏時，第一次回城為 278–287 秒，完成強化後再次出發為 385–394 秒。真人體驗仍需觀察，未以拖長戰鬥調整時間。
- Chrome 1280×720 原速執行 7,201.7 秒，75 場完成，430,744 幀，平均 59.81 FPS。每 30 秒取樣，最差區間的 p95 幀間隔 16.8 ms。四個半小時區間的 JS heap 最低值分別為 206、210、206、211 MB。此為本機瀏覽器觀測值，不能推斷所有裝置的效能。測試所用 rc2 與候選版的 city 遊戲程式逐位元相同，正式 Beta 儲存轉接程式另行測試。
- 100 次章節重設、1,000 次面板開關及 WebGL 遺失後復原通過。Chrome 與 WebKit 使用 1280×720、390×844 驗證開始頁至首戰，WebKit 另驗證 20 次預覽、確認、撤銷、重載與過區。
- 實體 iPhone 未連線，沒有實機結果。正式版更新前仍需補測 iPhone 和真人操作。

## 新舊規則

歷史測試另存為 intro-vintage-check.cjs 與 relic-vintage-check.cjs。舊規則要求出現戰利品商店或怪物掉落裝備，已由實地四選一和首領永久獎勵取代。新測試驗證 15 種開局配置、撤銷、有效技能、跨局保留與禁止提前獲得永久裝備。AI 在第三區須有有效連結和已生效的雙技能合成或鑲嵌，每場仍須實際合成。舊版強制雙技能測試可用 --strict-fusion 執行，未宣稱舊規則通過。

## 存檔及回退

公開站點先前的部署基準為 0437a2d。新版保留 FARBOUND.beta. 前綴與原有存檔鍵名，匯出檔保留渠道識別。Chrome 和 WebKit 均完成舊 Beta → 新 Beta → 新手分槽 → 舊 Beta → 新 Beta 測試。裝備、選項、戰區、錢包及正式版隔離檢查均通過。回退時只取回該基準的 farbound/beta/index.html，以新提交部署。保留雜湊資源，不重設玩家資料。

## 重現

先按 [測試說明](README.md) 準備環境。以下測試使用新目錄和獨立瀏覽器。即時測試需要在 127.0.0.1 的 18963 埠提供建置輸出根目錄。回退測試需在 18964 埠提供原站點副本及 /next/ 候選版。

```sh
python3 -B citadel/web.py --out dist/candidate/beta --channel beta
python3 -B tools/director/verify.py dist/candidate/beta
python3 -B tools/director/regression.py test-results/beta-final safety core field opening history
python3 -B tools/director/matrix.py release test-results/final-paired --workers 2
python3 -B tools/director/holdout.py test-results/final-independent --workers 2
node citadel/realtime-check.cjs
node citadel/rollback-check.cjs
WK=1 node citadel/rollback-check.cjs
```
