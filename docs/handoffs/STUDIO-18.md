# FARBOUND Studio、音效與第一章

本機分支 `codex/farbound-studio-foley`，由 `develop` 的 `c54551a33172` 建立。保留遊戲版號 `18.0.0-beta.3`，尚未推送、合併或發布。公開網站的實際版本另查部署紀錄。

## 接手

- 開發入口為 [Studio 操作說明](../../studio/README.md)。回饋由啟動 Studio 的工作區讀取，操作資料放在工作區外。按使用者指示處理選定的編號，寫入回覆要配對最新修訂，保留驗收給提出者。
- 前端、資料、地圖和素材隨本機版本整理。新增遊戲系統時檢查 `studio/extract.cjs`、`studio/labels.cjs` 和 `studio/library.cjs` 是否已涵蓋。識別碼與單位要穩定，移除或更改時舊意見才可核對。Studio 與 F8 只在本機提供，網頁與單檔版均不載入回報程式。
- `citadel/foley.js` 是音效事件和檔名的對照。原生媒體元件播放已錄製的立體聲片段，標題、主遊戲和連線訪客各有容量上限。遊戲的 MP3 在 `citadel/foley/`。只保留玩家需要的檔案。原始素材、WAV 母帶、回饋、測試存檔和導出包不進入版本庫。
- 共用難度由 `Dungeons.curve` 定義，舊代號只用於相容。第一章巡隊、首領火印與反擊空檔集中在 `Crossing.grove`。`codex/farbound-minimal-items` 工作區同樣改動了 `citadel/first-steps.js` 和 `citadel/journey.js`。本分支涉及開場斥候、出發條件和共用難度。整合時核對兩者，合併前用 `tools/director/coord.py --check` 重查。
- 回退時按範圍一起還原播放、建置和相應音檔。舊的挑戰碼和存檔鍵仍可辨認。新版本的第一章護衛和火印可有額外的計時欄位，回退前應另外在隔離的試玩存檔驗證中場續玩。保留本機回饋資料和玩家存檔。

## 遊戲配樂

- `citadel/score.js` 管理場景、曲目和播放。五章各有探索、戰鬥、首領曲，另有封面、城鎮、首領登場、戰敗、通關、結局及回航首領。共 22 首，18 首循環、4 首單次播放。主機和連線訪客各自在本機播放。訪客預設靜音，可獨立開啟。
- 10 首保留原錄音。第二至五章的首領與第三至五章的戰鬥曲已重製。封面、首領登場、戰敗、結局、逆風郵鯨為新增曲目。這 12 首由 OpenAI Sound 生成，經挑選、剪輯、調整循環銜接與音量，遊戲使用 `citadel/score/` 的 48 kHz 立體聲 MP3。舊曲保留在原始資料，打包時排除被取代的版本。播放器僅播放錄音。
- 封面按 F、點擊騎士或史萊姆、解除靜音可播放主題曲。直接出發不插播片頭。進入城鎮時淡出。探索、戰鬥、城鎮會在短暫切換後接續進度。首領登場樂句每場一次，戰敗及通關短曲播完後回到探索。結局音樂按四幕時間剪輯，跳過時接回城鎮。
- 在 Studio 的「音樂與音效」選「配樂」試聽。F8 帶回曲目與播放時間，對照相同版本的曲目會預留兩秒。舊版播放器或索引執行期間更新程式，須重啟 Studio 並重新整理網頁。快取缺錄音時會自動補齊，不修改意見。
- 新增曲目時，同步檢查 `Score.catalogue`、`studio/extract.cjs`、兩種建置、訪客及 `score-check.cjs`。不要上傳私人母帶、生成參數、瀏覽器測試資料或個人回饋。

## 驗證

```sh
npm --prefix citadel run test:studio
npm --prefix citadel run test:foley
npm --prefix citadel run test:score
WK=1 npm --prefix citadel run test:score
npm --prefix citadel run test:rule
npm --prefix citadel test
npm --prefix citadel run test:safety
python3 -B tools/director/verify.py
python3 -B -m unittest discover -s tests/director
PAIR_TEST_NETWORK=1 python3 -B tools/director/portable.py --test
```

驗收覆蓋 Chrome 和 WebKit 的獨立測試環境、網頁版及單檔版，另有本機雙瀏覽器連線。iPhone 實機、兩部實機跨網絡、公開部署及真人難度回饋不在這次驗收結果內。

## 第一章實測

基準已使用統一偏難規則。取五職業、每個職業三個架式、四組種子、四個 AI 操作水平，調整前後各 240 局。另換三組種子測 180 局。各輪均使用第一章主線、相同裝備規則及 60 FPS。結果僅用來看操作壓力，並非真人通關率。

| 操作水平 | 首章調整前 | 首章調整後 | 未參與調整的種子 |
| --- | ---: | ---: | ---: |
| 隨性 | 58/60 | 44/60 | 36/45 |
| 普通 | 60/60 | 60/60 | 45/45 |
| 熟練 | 60/60 | 60/60 | 45/45 |
| 高手 | 60/60 | 60/60 | 45/45 |

複測用下列指令，`LEVEL` 為操作水平 0 至 3。主樣本使用 `OFFSET=1009 SETS=4`，另批使用 `OFFSET=2471 SETS=3`。

```sh
cd citadel
FPS=60 LEVEL=0 CHAPTER=0 OFFSET=2471 MODE=1 PICK=live TACTIC=1 SETS=3 node balance-check.cjs --all-picks
```

所有未通關都發生在第四區。下一輪優先觀察真人能否辨認火印的固定位置、側移路線和收招後的反擊機會，再決定是否調整。
