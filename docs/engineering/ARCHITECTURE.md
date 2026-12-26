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

## Beta 18 的資料流

### 封面與出發

- `citadel/build.py` 的 `title_screen` 組合 Three.js、`title/chase.js` 和 `title/screen.js`。網頁與離線包共用同一套場景。`title/chase-shapes.json` 有八個英文字母的輪廓及兩組鏡頭的動作資料，各 96 個取樣點。原片不參與建置。
- `chase.js` 用八秒週期插值，在兩種取景間按長寬比調整坡面和角色。相同的姿勢決定點選區。切換步頻時以左右腳為一組對齊相位，再於 1.4 秒內接回新節奏。以實際按鈕邊界修正取景，兼顧手機安全區。`screen.js` 處理出發、音效及手掣。看不見分頁時暫停，出發時先停止輸入及動畫，再於轉場後釋放渲染器。若封面失去圖形環境，改用相容封面。
- `web/arrival.js` 在網頁出發後才讀取城鎮。城鎮程式與模型資料可同時下載，模型與物品資料最多同時處理三份，較大的檔案先讀。傳輸中斷或檢查失敗時只重試相關檔案，已開始執行的程式不重跑。`title-check.cjs`、`chase-check.cjs` 及 `online-check.cjs` 分別涵蓋操作、即時追逐及啟動復原。

### 風渡城與旅圖

- `city-map.js`、`town-survey.js` 與 `town.js` 定義可走區、服務入口及橋。`city-life.js` 處理近距離互動，`riverside.js` 和 `parcels.js` 在世界場景繪製實體。`windcross.js` 給平面圖和離線旅圖使用。
- `town-guide.js` 管理輸入、目的地、廣場切換和地名。`town-model.js` 用同一 WebGL 渲染器和獨立的正交相機繪製縮景。`town-coast.js`、`town-lagoon.js`、`town-gardens.js`、`town-facades.js` 與 `town-tide.js` 負責景物和水岸。座標通過 `town-projection.js` 映射，沿 `town-course.js` 的實際過橋次序放置路點。
- 移動地標要確認四個位置，包括步行終點、可操作範圍、縮景模型和標記。更動道路時同時跑 `riverside-check.cjs`、`miniature-check.cjs --full` 與 `chart-check.cjs`。測方向切換和第二台裝置時，讓隊長和隊友使用不同長寬比。

### 旅程與流派

- `postroad.js` 記錄事件與投遞，`keepsakes.js` 決定章節收藏，`homecoming.js` 在原有廣場播放結尾。重播不重發獎勵。
- `longway.js` 從起點及種子算出六站，旅程按章保留地景狀態。`sailing-chart.js` 預覽同一路線。終戰由 `postwhale.js` 控制出招，`whale-sculpt.js` 建立模型。
- `schools.js` 與 `resonance.js` 定義配搭、觸發及預覽。調整共鳴後要核對戰鬥、借裝試招及 `guide/` 匯出的圖鑑。更改首趟或回城流程時一併檢查[存檔](SAVE-SYSTEM.md)。

### 隊伍與封裝

- `duet.js` 控制 2P 角色、救援與合擊。`borrow.js` 管理借招。`pairing.js` 把同屏鍵盤、手掣及隊友端的觸控輸入轉成操作。隊長只跑一份遊戲模擬。
- `ferry.js` 在直連時送出遊戲影像和控制訊息，區網模式則經 `lan.cjs` 傳送獨立畫格及小訊息。高頻命中會合併。區網的影像與音效共用通道，改動水位限制時要測一張圖在傳送時同時響起兩種音效。
- `web.py` 匯出主頁與輕量 `join.html`。隊友端使用 `web/receiver.js`，不讀隊長的存檔。`tools/director/portable.py` 負責離線及區網包，`kit-fixture.cjs` 讓封裝測試使用解壓後的伺服器和套件。

## Beta 18.1 的資料流

### 從委託到回信

- `postroad.js` 的 `layouts` 是五章站點表。短途、郵戳、家書、操作提示、離線旅圖與 Studio 都要按原章節站序定位。同一站重走不同路線仍只有一枚郵戳。休息地點沒有對應郵戳。
- `Postroad.lay` 在入口可走區內放置目標，先避開當區所有時段將出現的地形。船的移動、水紋、AI 與可達性檢查共用 `Postroad.course`。調整半徑或地景時，同時檢查折返和雙人。
- 普通章節的反擊附在符合條件的首領攻擊上，連同這次施法保存。用掉後不會在還原時重生。大航路和無盡的 `PostRelay` 則從上一區已結算的投遞產生。首領郵鯨仍由 `postwhale.js` 自行處理。
- `courtyard.js` 定義城鎮野餐物件的位置和拾取進度。玩家在 `homecoming.js` 中按章查缺和重訪，也可從同一頁打開野餐邀請。重看演出不能發放新的永久獎勵。

### 從試招到下次出發

- `passage.js` 給戰利品預覽當前和下一階段的普攻形態，`canvas-pack.js` 顯示適用的試招入口。試招與確定領取走不同操作。
- `outfit.js` 的 `TravelKits` 按職業和架式記錄排法。恢復時重新檢查目前成長、館藏及格位，預鑲在 `relics.js` 出發時才兌現。不要將暫時裝備或已強化的計算結果寫入範本。匯入優先順序及戰鬥匯出規則見[存檔隔離驗收](SAVE-SYSTEM.md)。

### 本機試玩片段

1. `studio/editor.js` 從當前目錄讀取地圖、位置、職業與架式。選擇地點只會提供重現入口，不會套用意見內的數值提案。
2. 本機伺服器先核對當前來源版本。僅在 Studio 的 dev 試玩頁帶有 `sample` 時，才在標題畫面之前注入 `studio/sample.js`。進度和選項放在頁面內的暫存區。一般試玩頁仍使用新手存檔。
3. 先前的戰區會略過敵群並走正常的戰利品及 AI 整備流程。英雄停在可走的入口外。從這裡開始由玩家操控。這個過程的時間和通關情況不可用作平衡統計。
4. `studio/bridge.js` 的 F8 回報標明片段來源，沿用原本的位置和關聯捷徑。遊戲打包流程不會引用 Studio。用 `npm --prefix citadel run test:scenes` 檢查分頁隔離與重現位置，完整路線加上 `FULL=1`。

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
