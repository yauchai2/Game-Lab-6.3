# FARBOUND 19.2 · 3D 美術驗收

19.1 對照版來自 `6e0a1ad`。下列數據採用 19.2 的本機建置，部署範圍見[版本交接](../handoffs/BETA-19-2.md)。測試機為 Apple M4，使用 Chrome 159、Playwright WebKit、Node 24。下列 FPS 與 GPU 時間僅代表此機，WebKit 手機尺寸未涵蓋 iPhone 的實際 GPU、觸控、電量與溫度。

## 直接看得到的改動

- 五個職業共用新的表面材質與柔光。眼神、帽沿、披風、武器金屬和寶石保留不同反光。用相同角色在城鎮和照相館轉身、換裝，檢查背部、眨眼和手部握持。
- 城內屋瓦依屋頂斜度搭接，窗光、檐下遮蔽、樹冠、果樹與攤車分別處理。魚形噴泉有兩層水面及八道弧形水柱，落點連動水紋。按 M 檢查群島和橋的遠景。
- 五境的植物、蘑菇、珊瑚、雪松、積雪及遺跡各有輪廓。開過的寶箱露出內壁，移走原先留在空箱上的固定金幣。沒有改變掉落內容。
- 比較圖的主城合照、怪物排陣及影片使用測試鏡頭和指定站位。一般遊玩鏡頭及總覽另行同版位比較。沒有把展示鏡頭、錄製邏輯或測試選單放進遊戲。

## 幾何與資源

| 同一批內容 | 19.1 | 19.2 | 減少 |
|---|---:|---:|---:|
| 角色套件與場景人物、怪物的來源頂點 | 428,615 | 366,185 | 14.6% |
| 來源三角面 | 800,282 | 676,878 | 15.4% |
| 全部 20 種角色組合的頂點與索引資料 | 59,754,376 B | 29,314,884 B | 50.9% |
| 三個模型來源檔合計 | 14,574,096 B | 12,480,150 B | 14.4% |
| 網頁版三個模型包合計 | 2,195,609 B | 1,975,882 B | 10.0% |
| 網頁靜態輸出總和 | 49,145,453 B | 48,962,064 B | 0.4% |
| 同一主城視點的渲染三角面 | 2,489,617 | 1,979,672 | 20.5% |

來源數量按 21 個服飾及裝備部件、39 組敵人和場景角色計算。主城固定視點兩版均為 175 次繪製，含陰影通道。三角面數會隨視點與場景改變。

用 `Tailor.geometry` 分別建立五套空手造型及 15 套裝備，對屬性及索引背後的 ArrayBuffer 去重後合計 byteLength。這個上限不包括場景、紋理、瀏覽器、驅動程式或其他記憶體。單獨把 19.2 的同一批模型由展開格式改用緊湊格式，則由 46,877,983 B 減到 29,314,884 B。網頁模型包為 heroes、friends、visitors 的建置檔案大小，整站大小也包括選用資源，兩者均非首屏下載量。

## 製作與回歸

- 檢查 316 個場景網格，驗證頂點值、索引、法線、關節、材質、眨眼位移及組裝後的資料。相同生成環境下獨立輸出三次敵人和場景人物，三份 `figures.js`、`visitors.js` 逐位元相同。
- 匯出器以 UV 球經線及緯度分帶排序。在本版排序優化前後逐面比較 334,390 個三角面，保留繞序、位置、法線、色彩、材質、骨骼及姿勢。遮蔽改用遊戲實際儲存的量化法線重新計算，避免極小的法線差異改變取樣方向。用網頁解碼器重讀四個資料包，125 個二進位欄位與來源一致。
- `art-contact-check.cjs` 取五個職業的站立、步行及奔跑姿勢，每格取三個時點，逐一套入八個朝向。由鞋底支撐點推算觸地位置，核對實際提交到地面遮罩的中心、角度、半徑及不透明度。6,240 個姿勢共 10,224 次近地接觸。19.2 早期用固定鞋底中心的版本有 1,584 次貼地陰影過淡，改用最低接觸帶後兩個瀏覽器皆為 0 次。這項比較只涉及本版開發過程。

## 主城移動效能

配對跑五輪。每一版每輪在 1920 × 1080 視窗走 15 秒，實際渲染緩衝區 1950 × 1099。每八幀以 WebGL 計時查詢取樣，兩版各取得 565 個有效 GPU 樣本。兩邊全程均為 60 FPS，沒有超過 50.1 ms 的幀間距或計時器失效。每輪移動 126 至 127 個遊戲距離單位。

| 輪次 | 19.1 GPU P50 | 19.2 GPU P50 | 19.1 GPU P95 | 19.2 GPU P95 |
|---|---:|---:|---:|---:|
| 1 | 9.56 | 10.79 | 11.16 | 13.15 |
| 2 | 11.97 | 9.35 | 14.40 | 13.07 |
| 3 | 12.60 | 9.00 | 14.14 | 11.80 |
| 4 | 10.56 | 8.81 | 12.89 | 13.50 |
| 5 | 10.49 | 8.74 | 13.26 | 12.62 |
| 五輪中位數（ms） | 10.56 | 9.00 | 13.26 | 13.07 |

兩版 CPU P95 的五輪中位數同為 3.6 ms。GPU P50 下降 14.8%，但 P95 只相差 0.19 ms，個別輪次新版也有較慢的情況。優點主要是降低一般畫面的工作量。遊戲已受 60 Hz 更新頻率限制，這些數字不代表每種裝置會加快同一幅度。

## 其他視點及模式

每場景 15 秒。桌面視窗為 1440 × 810。WebKit 為 390 × 844、裝置像素比 3。兩個測試均沒有超過 50.1 ms 的幀間距。WebKit 沒有提供 GPU 計時。

| 19.2 場景 | Chrome FPS | GPU P95（ms） | WebKit FPS | WebKit 幀間距 P95（ms） |
|---|---:|---:|---:|---:|
| 主城 | 60.00 | 9.60 | 59.93 | 18 |
| 花溪遺跡 | 60.00 | 9.20 | 58.94 | 20 |
| 螢光菌森 | 60.00 | 7.33 | 60.00 | 20 |
| 珊瑚群島同屏雙人 | 60.00 | 8.02 | 59.68 | 20 |

## 功能檢查

- 瀏覽器渲染涵蓋六組環境燈光及 960 個角色姿勢。切換裁剪前後逐幀比較，兩個引擎各 197 個視點。每個引擎回放 75 組招式和 750 次玩法檢查，包含合作技、出生、投射物及敵方預警。
- 獨立 HTML 會先點擊開始，然後進公會及照相館。檢查五職、15 套武器、三視圖、透明底與白底輸出、六種視窗調整，以及返回遊戲。地圖和遊戲指南分別檢查桌面和窄螢幕。另測主城步行路線、96 個戰區的移動及新手由第一戰回城再出發。
- 以本機兩個瀏覽器分別當隊長和隊員，交換 Chrome 與 WebKit 的方向。測試第二個房間、操作、畫面、戰鬥、選擇、存檔隔離和斷線後回到原戰區。沒有連到玩家房間或使用真實玩家存檔。
- Chrome 桌面與 WebKit 觸控尺寸各往返場景 60 次。預熱與測試結束時的幾何物件、貼圖及着色程式數量分別維持在 132／10／20 及 160／10／18。兩邊分別再測 30 秒連續施法，各觸發 1,608 次，幀間距 P95 為 16.8 和 17 毫秒。施法後各多一個幾何物件，貼圖及着色程式沒有增加。
- 在兩個瀏覽器以 1280 × 720 及 390 × 844 由封面進城再出戰，另通過場景預覽、存檔和背包安全測試、主測試套件及戰役檢查。複核戰區獎勵重載後維持四選一、金幣拾取和永久獎勵觸發時機。

## 重現測試

以下在專案根目錄執行。驗證網頁包時使用新目錄，避免把其他版本的素材混進測試。測試遊戲和瀏覽器不需重建 Blender 模型。

```sh
npm ci --prefix citadel --ignore-scripts --no-audit --no-fund
python3 -B -m unittest discover -s tests/director
python3 -B tools/director/verify.py
mkdir -p dist
CHECK=$(mktemp -d "$PWD/dist/review192.XXXXXX")
SITE="$CHECK/site"
python3 -B citadel/web.py --channel beta --out "$SITE"
python3 -B tools/director/verify.py "$SITE"
python3 -B citadel/build.py --out "$CHECK"
mkdir -p "$CHECK/test"
cp citadel/photo-check.cjs "$CHECK/test/"
export NODE_PATH="$PWD/citadel/node_modules"
(
  set -e
  cd citadel
  npm run test:art
  WK=1 npm run test:art
  node ../tests/director/launch.cjs "$SITE"
  WK=1 node ../tests/director/launch.cjs "$SITE"
  npm run test:scenes
  npm run test:safety
  npm test
  npm run test:campaign
  node art-study.cjs "$SITE"
  node art-contrast.cjs "$SITE"
  for engine in '' 1
  do
    WK="$engine" node framing-check.cjs
    WK="$engine" node art-profile.cjs "$SITE"
    WK="$engine" node overlook-check.cjs
    WK="$engine" node hold-run-check.cjs
    WK="$engine" node "$CHECK/test/photo-check.cjs"
    WEBKIT="$engine" node atlas-check.cjs "$CHECK/Wanderers-Atlas.html"
    WK="$engine" node guide/check.cjs "$CHECK/Wanderers.html" "$CHECK/Wanderers-Codex.html"
  done
  for suite in city duet riverside town-arrival ten-minute arena-motion
  do
    node "$suite-check.cjs"
  done
  CIRCUITS=60 PRESSURE_SECONDS=30 node art-endurance-check.cjs
  WK=1 MOBILE=1 SINGLE_SAMPLE=1 CIRCUITS=60 PRESSURE_SECONDS=30 node art-endurance-check.cjs
  LIGHT=1 NEXT_ROOM=1 ROTATE=1 CHECK_STALE=1 GUEST_ENGINE=webkit MOBILE_GUEST=390x844 PAIR_TEST_NETWORK=1 node ferry-check.cjs --web "$SITE"
  WK=1 GUEST_ENGINE=chromium LIGHT=1 NEXT_ROOM=1 MOBILE_GUEST=390x844 PAIR_TEST_NETWORK=1 node ferry-check.cjs --web "$SITE"
)
```

對照 GPU 時，另用基準版本在獨立目錄執行同一個 `citadel/web.py` 建置。使用 19.2 的同一份量度程式，替換 `$SITE` 指向兩個輸出目錄。每一輪兩版各跑一次，奇數輪先測 19.1，偶數輪先測 19.2。避免同時錄影、開第二輪繪圖或執行資源轉換。

```sh
CW=1920 CH=1080 TOWN_WALK=1 TOWN_ONLY=1 SAMPLE_SECONDS=15 node citadel/art-benchmark.cjs "$SITE" desk 1
SAMPLE_SECONDS=15 node citadel/art-benchmark.cjs "$SITE" desk 1
WK=1 DPR=3 SAMPLE_SECONDS=15 node citadel/art-benchmark.cjs "$SITE" mobile 1
```

## 需要重建模型時

本次使用 NumPy 2.0.2、SciPy 1.13.1 和 Blender 5.0.1。五職生成器會重寫 `citadel/wardrobe.js`，只在自己的獨立工作區執行。以下 Blender 指令將結果輸出到上述暫存目錄。在檢查差異前不覆蓋現有的怪物及人物模型。

```sh
python3 -B -Werror citadel/atelier/weave.py
mkdir -p "$CHECK/rigs"
blender --background --factory-startup --python-exit-code 1 --python "$PWD/citadel/forge.py" -- "$CHECK/rigs"
blender --background --factory-startup --python-exit-code 1 --python "$PWD/citadel/forge.py" -- "$CHECK/rigs" --visitors
cmp citadel/figures.js "$CHECK/rigs/figures.js"
cmp citadel/visitors.js "$CHECK/rigs/visitors.js"
git diff --check
```
