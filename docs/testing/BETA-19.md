# FARBOUND 19 · 風渡城與五境的驗收

基準為 18.1.0-beta.1 的 `f734e05`。19.0.0-beta.1 的主要改動在 `689f21f`，鏡頭及投影修正在 `3f0e029`。兩者以相同的 Beta 建置選項在本機重拍，使用獨立瀏覽器資料。線上網址見 [README](../../README.md)，提交範圍和回退方法見 [交接](../handoffs/BETA-19.md)。

## 可重做的比較

在專案根目錄執行。測試機使用 Apple M4、macOS 27.0.1、Chrome 159、Playwright 1.58.2 的 WebKit、Node 24 與 Python 3。需要 Chrome 及符合鎖定版本的 WebKit。測字形另需 fonttools 和 brotli。下例以未使用的輸出目錄為準。

```sh
npm ci --prefix citadel --ignore-scripts --no-audit --no-fund
python3 -B -m unittest discover -s tests/director
python3 -B tools/director/verify.py
python3 -B citadel/web.py --channel beta --out dist/review19
python3 -B tools/director/verify.py dist/review19
node tests/director/launch.cjs dist/review19
npm --prefix citadel run test:type
npm --prefix citadel run test:art
WK=1 WEBKIT=1 npm --prefix citadel run test:art
CAPTURE=dist/sheets19 node citadel/art-study.cjs dist/review19
node citadel/art-profile.cjs dist/review19 > dist/profile19.jsonl
node citadel/art-contrast.cjs dist/review19 > dist/contrast19.jsonl
```

將舊版完整原始碼匯出到獨立目錄，依舊版的建置說明產生 `dist/review18`。同一份新版的 `art-profile.cjs`、`art-contrast.cjs` 和 `art-benchmark.cjs` 也能對照舊包。`COLD_ONLY=1` 可只量入口及首次進城。多輪比較時輪換版本順序，分開記錄首次進入與持續繪圖。美術回放用 `URL` 指定本機建置入口，`RESULTS` 指定輸出檔，執行 `node citadel/art-school-check.cjs`。兩版逐項比對相同輸入的數據。不要對公開服務執行壓力測試。

### A · 取景

- 固定角色、鏡頭、地形和攻擊時刻。廣場比較初次停步，石門小徑比較命中、擦邊、揮空、格擋、翻滾。月蛾巢比較回信與錯過。計時擷取與固定步進擷取分開。
- `art-study.cjs` 使用實際模型、骨架、場景與影子。六個環境各三種試燈，五職業 × 三架式 × 八方向 × 八姿勢，共 960 個姿勢。試燈只在檢查頁。靜態對照不作幀率樣本。

### B · 看清動作

- `art-readability-check.cjs` 72 個距離、方向和防禦案例，核對兩個玩家的動畫歸屬。四種實際回信各 12 個方向，涵蓋安全圈被另一招佔用、警告先後、走錯方向和其他敵人的招式保留。
- 比較灰階時，用同一個渲染狀態取兩張緩衝畫面，只開關地面提示層。在實際外緣及往內一半的位置，各取局部亮度變化範圍。圓形取 48 點，長條兩側各取 24 點。包括被角色擋住的樣本。不同招式穿過內側時照計。保留原始 8 位 RGB，以 0.2126、0.7152、0.0722 加權。先取每幕外緣與內側的中位數之差，再取八幕的中位數。數字只衡量線條能否從填色裏突出。
- 第二至五章首領，各有單人和同屏畫面。對照兩版的幾何摘要、位置和時間，同一引擎同一尺寸的八幕都可一一對上。每版每引擎桌面 2,880 個外緣樣本，直屏 2,638 個。桌面 Chrome 55.25 → 130.5，WebKit 53.5 → 128.5。直屏 Chrome 30.75 → 99，WebKit 33 → 97.5。這個量度不能換算成玩家答對率。
- `finds-growth`、`campaign-loot`、`travel-kits` 和 `return-seal` 檢查 45 個普攻預覽、四種畫幅、被動物品、預鑲、復原、戰利品重載和回信。從地上物件試招不應寫入永久收藏。

### C · 職業及雙人

- `art-school-check.cjs` 在相同輸入下重演 25 個流派的常用、共鳴和密集出招。75 段、750 個遊戲狀態抽樣一致。另用固定種子模擬兩版各 300 局，兩版均通關 193 局，模擬局長中位數 283 秒。這批資料只用來尋找規則偏移。
- `art-pair-check.cjs` 六個尺寸和 48 次交錯，包括 2560 × 1080、320 × 568、390 × 844、平板及橫放。檢查重畫、復活及返回一人畫面。另有模擬手掣、鍵盤、滑鼠、觸控、切換方向、重連和多人控制權測試。
- `framing-check.cjs` 在相同的畫面狀態下比較兩種繪法。第一種放寬可見範圍，保留主材質畫陰影。第二種只畫可能出現的模型，地形與佈景用同一套頂點程式輸出深度。兩個瀏覽器各比較 197 個鏡位，包括 56 次橫移與縮放，以及花溪高坡的樹冠。調整前的開發版有 5 處出現差異。修正後，與放寬取景範圍、保留原材質的對照畫面相比，兩個引擎都沒有像素差異。修正前的數字來自開發中的 19 版 Chrome 重播，與 18.1 的美術對照分開記錄。
- 留意低畫質切換場景後會重設畫布密度。讀回像素前，按實際繪圖大小重配緩衝區，遇到 WebGL 錯誤或裝置中斷一律判為失敗。固定種子 82971 的第一章要覆蓋從 25.53 拉到 25.84 的鏡位。

### D · 城鎮和旅途

- `miniature-check.cjs` 對 2,460 條路徑及六橋雙向過橋。Studio 的 45 條路線、郵鯨、城鎮、四處野餐物件與 F8 使用獨立試玩資料。
- `art-route-check.cjs` 五章 36 區、31 個送達位置、20 個短途與遠征首領位置、15 組首領骨架、30 次施法與破綻、40 個手腕定位及五組雪印。全量地形檢查對 42 條路線的去程與回程取樣，共 8,064 區、16,026 個站點和 1,599 段船程。另驗 4,032 處接力位置。
- `art-home-check.cjs` 兩輪回城、五種封印、兩個風向、90 個野餐動作、收起武器、接取食物、略過、重看、讀檔和減少動態。
- 第一章慢速輸入重演，五職業從進城至回城強化並再次出發為 391–402 個模擬秒。途中不傳送、不代殺、不調整職業數值。這個時間包含腳本設定的閱讀停頓。
- 同機兩瀏覽器分別作主機，兩輪各自完成五章和大航路的 48 個區域，兩輪每區都有隊友參與。這兩輪在加入雪印和水紋的最後修飾前完成。區網主機用回環地址，實機雙人及不同網絡需獨立驗證。

```sh
FULL=1 npm --prefix citadel run test:scenes
FULL=1 node citadel/site-layout-check.cjs
SLOW=1 node citadel/ten-minute-check.cjs
CHAPTERS=6 node citadel/ferry-tour-check.cjs dist/review19
WK=1 CHAPTERS=6 node citadel/ferry-tour-check.cjs dist/review19
node citadel/postroad-upgrade-check.cjs dist/review18 dist/review19
python3 -B tools/director/matrix.py smoke dist/smoke19 --workers 2
```

### E · 負載與發版

```sh
python3 -B tools/director/regression.py dist/check19 art story core field history opening pursuit continuity safety play
WK=1 WEBKIT=1 python3 -B tools/director/regression.py dist/check19-wk art story core field history opening pursuit continuity safety play
CIRCUITS=60 PRESSURE_SECONDS=30 node citadel/art-endurance-check.cjs
WK=1 MOBILE=1 SINGLE_SAMPLE=1 CIRCUITS=60 PRESSURE_SECONDS=30 node citadel/art-endurance-check.cjs
node citadel/art-benchmark.cjs dist/review19 desk 3 > dist/desk19.jsonl
node citadel/art-benchmark.cjs dist/review19 mobile 3 > dist/mobile19.jsonl
```

- 第一項用預設瀏覽器，第二項在支援的測試中偏好 WebKit。部分檢查自行固定引擎或只測資料。十組共 105 項。兩輪各 105 項通過。每輪獨立結果及日誌放在指定輸出目錄。舊存檔在相同網址下往返 18.1 → 19 → 18.1 → 19，另檢查一般 Beta、新手檔與正式版的隔離。
- `art-profile.cjs` 在固定步進的首幀記錄主畫面與陰影提交，保留後續 31 幀。背包平常沿用靜止底圖，測量時強制重畫。下表是每幀提交次數。Chrome 及 WebKit 的固定首幀計數一致。

| 固定鏡位 | 桌面 1440 × 810 | 直屏 390 × 844 |
|---|---:|---:|
| 風渡城 | 186 → 175 | 321 → 224 |
| 其中的陰影 | 95 → 82 | 162 → 111 |
| 背包底圖 | 185 → 174 | 330 → 223 |
| 花溪遺跡 | 152 → 131 | 223 → 126 |
| 海岸 | 162 → 132 | 220 → 127 |
| 菌森 | 147 → 134 | 207 → 127 |
| 雪嶺 | 144 → 125 | 218 → 108 |
| 雲海 | 126 → 126 | 176 → 131 |
| 同屏 | 166 → 140 | 224 → 132 |

- 幀時間另用實時瀏覽器計時。每輪四個場景，每景熱身 2.1 秒，量度 15 秒，做三輪。每景分開列每輪的中位數、第 95 和第 99 百分位、最大值。CPU 指更新和提交的主迴圈，GPU 計時取可用的隔幀查詢。瀏覽器不支援時保留空值。列出超過 50.1 毫秒的間隔。直屏由同一部 Mac 以觸控視窗重播。
- Chrome、WebKit 各測桌面 1280 × 720 和關閉抗鋸齒的直屏 390 × 844，共四輪。每輪往返 60 次，在五個不同視點比較熱身後及最後回城的資源峰值。桌面兩次均為 132 組幾何、9 張貼圖及 17 個著色程式，直屏均為 160、9 及 16。另逐輪對 2,860 種雙人相對位置驗證信封避讓，再於同一反擊窗口連續繪製 30 秒，每輪 1,608 道連線。四輪幀間隔 P95 在 16.7–18.0 毫秒。資源計數沒有涵蓋整個瀏覽器的記憶體。

- 影子可從畫面外投射。比起 18.1，桌面花溪、菌森、雪嶺及雲海的固定首幀會多送出三角形。花溪約由 125 萬增至 138 萬，直屏廣場約由 264 萬減至 233 萬。提交次數、三角形總數和實際用時各自量度。

## 玩家驗收仍需獨立記錄

1. 兩組每組六位未玩過的人。每人只看其中一版的廣場三秒，收起文字，指出自己的角色和城門。新版至少五人同時答對。記錄第一個找錯的物件。
2. 同一批 12 人輪換兩版次序。每版各看六次攻擊及四次回信，靜音，隱藏傷害數字。回信一半用灰階。攻擊期望至少 65／72，避讓位置和信封同時正確至少 44／48。若達標但低於舊版，先找出受干擾的鏡位。
3. 另找 12 位新玩家自行試招、說明取得物品的有效期、何時可以帶回城和如何取消。每一題至少 10 人能獨立答對或完成。預覽誤領需為零。
4. 六對玩家以同屏和兩台實機走過橋、同時出招、離場和重連。檢查有沒有角色完全被擋、認錯玩家、誤領、控制權轉移或方向錯置。真實手機另需長時間熱機、旋轉、休眠和恢復。這些結果未取得，不用自動化的通過數字代替。
5. 網頁 Beta 的檢查只涵蓋瀏覽器及版本相容。主機平台、商店授權及上架認證另行處理。
