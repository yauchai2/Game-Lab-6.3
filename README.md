# 星盾騎士 · 星環城

[開始遊戲](https://yauchai2.github.io/Game-Lab-6.3/)　｜　[旅人手冊](Star-Knight-City.md)　｜　[版本管理](RELEASES.md)　｜　[製作與素材](citadel/CREDITS.md)

在星環城選一位同伴，帶著三件旅裝，穿越花溪、群島、菌森、雪嶺和雲海。五個職業各有三種武器。每次出戰都由玩家決定走位和出招，沿途撿到的裝備可以在背包重新組合。

按 **Enter** 啟程，用 **WASD** 移動，按 **J** 連擊。**空白鍵** 起手翻滾，按住接續奔跑。只想跑可以按 **Shift**。手機可點擊「啟程」，推遠左側搖桿奔跑，右側拖曳瞄準。右上角的指南針可以打開旅人選單。

## 執行

使用支援 WebGL 2 的現代瀏覽器。線上版需要支援 DecompressionStream，配樂在首次互動後按場景載入。遊戲進度儲存在當前瀏覽器，移動裝置或從離線版轉到網頁版前，先在整備時匯出存檔，再於新裝置匯入。

### 開發版

需要 Python 3.9 或以上。在儲存庫根目錄啟動本機伺服器，然後開啟 [星環城](http://127.0.0.1:8080/citadel/)。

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
| Star-Knight-City.html | 離線遊戲，音樂和圖像已內嵌 |
| Star-Knight-City-Heroes.html | 角色動作、白底與透明圖、三視圖 |
| Star-Knight-City-Atlas.html | 章節地圖、路線及地形 |
| Star-Knight-City-Codex.html | 物品、配方及流派試排 |
| Star-Knight-City-Recipes.md | 從本版規則產生的合成表 |
| dist/ | 適用於靜態網站的分享版 |

網頁輸出資料夾需要為空或尚未建立。下一次可換用另一個資料夾。離線檔可以直接打開，分享版請用 HTTP 伺服器。打包玩家版和原始碼可在上述建置後執行 `python3 -B release.py ../archives`，輸出到新的資料夾。

### 驗證

在 `citadel` 安裝依賴並建置離線版後，使用已安裝的 Chrome 執行 `npm test`。執行 `SIDES=1 npm run test:journey` 可模擬完整五章戰鬥和支線。更換職業可指定 `ROLE=ranger STANCE=2`。先執行 `npx playwright install webkit`，即可用 `WEBKIT=1 node voyage-check.cjs` 驗證另一個瀏覽器引擎。

以 `python3 -m http.server 8493 --directory ../dist --bind 127.0.0.1` 預覽分享版。在另一個終端機執行 `node online-check.cjs`。設定 `WK=1 MOBILE=1` 可在 WebKit 驗證手機操作。測試用的自動輸入只存在於測試程式。
