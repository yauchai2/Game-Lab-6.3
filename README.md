# 遠境旅團

[新手試玩](https://yauchai2.github.io/Game-Lab-6.3/?slot=rookie) 有獨立存檔，可從「設定 → 更多設定」切回原有角色。手機輕點主攻或技能會朝最近的可見敵人出招，拖動可以指定方向。空地翻滾約 4.9 米。

在「更多設定」可選擇 AI 自動遊玩或除錯模式。AI 會使用目前存檔的金幣與材料，在每次休整時按職業和武器選購、旋轉及排列物品，嘗試合成裝備和寶石，再選擇祝福出戰。每波限購一件，每次休整最多合成兩次。點「接手」或自行走動可停止。重開遊戲時兩者都會關閉。

[開始遊戲](https://yauchai2.github.io/Game-Lab-6.3/)　｜　[旅人手冊](Wanderers.md)　｜　[版本管理](RELEASES.md)　｜　[製作與素材](citadel/CREDITS.md)

在風渡城的噴泉前選一位同伴，帶著三件旅裝，穿越花溪、群島、菌森、雪嶺和雲海。五個職業各有三種武器。每次出戰都由玩家決定走位和出招，沿途撿到的裝備可以在背包重新組合。

按 **Enter** 啟程，用 **WASD** 移動，按 **J** 連擊。**空白鍵** 起手翻滾，按住接續奔跑。只想跑可以按 **Shift**。手機可點擊「啟程」，推遠左側搖桿奔跑，右側拖曳瞄準。右上角的指南針可以打開旅人選單。

## 執行

使用支援 WebGL 2 的現代瀏覽器。線上版需要支援 DecompressionStream，配樂在首次互動後按場景載入。遊戲進度儲存在當前瀏覽器，移動裝置或從離線版轉到網頁版前，先在整備時由「設定 → 更多設定 → 存檔與旅程」匯出存檔，再於新裝置匯入。

### 開發版

需要 Python 3.9 或以上。在儲存庫根目錄啟動本機伺服器，然後開啟 [風渡城](http://127.0.0.1:8080/citadel/)。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

### 離線版和分享版

需要 Node.js 20 或以上和 Python 3.9 或以上。先進入 `citadel`，再執行以下指令。

```sh
cd citadel
npm ci
npm run build
npm run web -- --out ../dist
```

| 產物 | 用途 |
| --- | --- |
| Wanderers.html | 離線遊戲，音樂和圖像已內嵌 |
| Wanderers-Heroes.html | 角色動作、白底與透明圖、三視圖 |
| Wanderers-Atlas.html | 章節地圖、路線及地形 |
| Wanderers-Codex.html | 物品、配方及流派試排 |
| Wanderers-Recipes.md | 從本版規則產生的合成表 |
| dist/ | 適用於靜態網站的分享版 |

網頁輸出資料夾需要為空或尚未建立。下一次可換用另一個資料夾。離線檔可以直接打開，分享版請用 HTTP 伺服器。打包玩家版和原始碼可在上述建置後執行 `python3 -B release.py ../archives`，輸出到新的資料夾。

### 驗證

`node intro-check.cjs` 驗證 15 套開局裝備、連接、掉落、存檔和營地重試。用 `node touch-check.cjs` 驗證瀏覽器觸控事件。用 `node field-check.cjs` 測試手機轉向、翻滾、戰鬥續玩、AI 和雙存檔。用 `npm run test:opening` 測試五個職業各自的首十分鐘，或執行 `SLOW=1 SEED=9241 npm run test:opening` 增加閱讀時間與操作偏差。這是固定步長的輸入模擬。它把選購、閱讀、移動與戰鬥分開計時，記錄實際抵達各節點的遊戲時間。它不量度真人學習時間或裝置幀率。

在 `citadel` 安裝依賴並建置離線版後，使用已安裝的 Chrome 執行 `npm test`。執行 `SIDES=1 npm run test:journey` 可模擬完整五章戰鬥和支線。更換職業可指定 `ROLE=ranger STANCE=2`。先執行 `npx playwright install webkit`，即可用 `WEBKIT=1 node voyage-check.cjs` 驗證另一個瀏覽器引擎。

以 `python3 -m http.server 8493 --directory ../dist --bind 127.0.0.1` 預覽分享版。在另一個終端機執行 `node online-check.cjs`。設定 `WK=1 MOBILE=1` 可在 WebKit 驗證手機操作。測試用的自動輸入只存在於測試程式。

以 `node delivery-check.cjs` 比較分享版和離線版的五組模型和動作資料。這項測試需要先建置離線版。也可用 `WEBKIT=1` 再比對一次。在本機伺服器上用 `INJECT=corrupt node online-check.cjs` 模擬損壞的快取，其他模式包括 `partial`（檔案不完整）、`once`（一次中斷）和 `offline`（重試後仍中斷，再手動恢復）。

可使用兩個不同連接埠分別提供前一版和新版的分享版，執行 `node upgrade-check.cjs http://127.0.0.1:8493/ http://127.0.0.1:8495/`。測試在隔離的瀏覽器中模擬同一網址更新，分別比對主城和旅途中的存檔。

### 重建 Blender 場景

在 `citadel` 中執行。角色處理需要安裝 NumPy 和 SciPy 的 Python。場景匯入及驗證使用 Blender 5，以下假設 `blender` 已在執行路徑中。輸出選用全新的資料夾，避免覆寫原稿。

```sh
mkdir ../studio
node atelier/poses.cjs ../studio/keys --all
python3 -B atelier/party.py ../studio/keys ../studio/travellers.npz
blender -b --factory-startup --python-exit-code 3 -P import_world.py -- ../studio/Wanderers-Worlds.blend --party ../studio/travellers.npz
blender -b ../studio/Wanderers-Worlds.blend --python-exit-code 3 -P verify_world.py
```

主城、五個章節和模組庫各為獨立場景。省略 `--party` 參數和前兩個角色處理步驟可只匯入環境。水面、風、角色動作和光照效果在遊戲引擎中即時運算，Blender 場景提供靜態編輯用的姿勢和材質。


## 四種操作水平測試

在 citadel 執行 `LEVEL=0 CHAPTER=0 SETS=5 node balance-check.cjs`，每行輸出一局 JSON。LEVEL 由 0 至 3 對應隨性、普通、熟練、高手，決策間隔基準分別為 610、420、250、150 毫秒。每次購物採用完整配裝規劃的概率分別為 12%、36%、68%、100%。其餘購物優先嘗試頭兩次教學商品，再按概率選購及合成。每次執行會測五職業各三種起始武器。第一章的編號為 0，OFFSET 可指定起始種子序號，FPS 預設 30，可另測 60。SRC 可指定另一個版本的 index.html 檔案。

每次從空白進度開始，自動尋路及瞄準。休整包含模擬閱讀時間。測試停用場景建模、畫面更新與磁碟存檔，不改動玩家與敵人數值。每局最多模擬 20 分鐘，達到時限的局保留當時狀態，計作未通關。atTen 為第 10 分鐘或結束時已完成的波數。不同裝備與決策會改變隨機數的使用次序。

從 6.9.0 起，測試略過 Three.js 建模以減少等待。建模也會消耗隨機數，因此重測舊版時應使用同一版 balance-check.cjs。

以下指令可分批執行完整五章矩陣。每個檔案含 1,500 局，合計 30,000 局。請使用新的輸出資料夾。

```sh
mkdir balance-results && (
  set -e
  for chapter in 0 1 2 3 4; do
    for level in 0 1 2 3; do
      LEVEL=$level CHAPTER=$chapter SETS=100 node balance-check.cjs > "balance-results/$chapter-$level.jsonl"
    done
  done
)
```
