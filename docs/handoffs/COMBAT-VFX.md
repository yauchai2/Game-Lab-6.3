# FARBOUND 戰鬥特效交接

基於 `18.0.0-beta.3` 的 `c54551a`，本地分支為 `codex/combat-vfx`。遊戲與獨立試招場共用戰鬥程式，維持現有資料格式、角色、裝備、技能 ID、時序與音效。沒有新增資產下載、第三方執行環境或存檔欄位遷移。

## 玩家可以看到甚麼

- 五職業的出手、蓄力、位移、格擋、反擊和奧義有各自的方向、節奏與收勢。空揮會出現刃光，命中亮點來自實際碰撞。持續傷害不會反覆觸發主攻震動。
- 近戰的盾擊改為向前推的弧面，跳斬在落地時推開塵浪，戰士撼地會掀起岩脊。法師移形與刺客穿影有不同軌跡。
- G01–G27 共用場景深度與動態光源。保留原有元素、鏡步和箭雨的立體版本，改良火床、回春、殘影、密集施法等畫面。補上飛盾、地裂、棘網、煙幕、折光等招式的立體表現。
- 敵方直線、衝鋒、扇形和中空危險區保留各自的判定。遠攻沿鎖定方向飛行，精準格擋後改用青色回程軌跡。伏印、鏡心和折躍的地面弧線讀取實際剩餘時間。
- 移除通用命中、施法、競技場地紋、閃光、試煉標記等多餘星形。保留騎士盾徽、沿用的技能名稱和海岸海星。舊資料的 `star`、`stars` 等識別字仍可載入。
- 試招場有 11 頁、100 組示範。P 暫停，句號前進 1/60 秒，S 慢放，A 播放當頁，M 音效。舊版 B 鍵仍可連播第二批。可用網址片段 `#G16` 等選擇招式。W、U、Y、H、L、P、X 等索引只在試招場內使用，裝備資料仍取自原有目錄。

## 程式分工

- `spell-stage.js` 在每幀重用同一個網格、材質和向量池，保留場景深度測試。每次繪製前按預警及同時施法數調整可見度。最多 61,440 個頂點、4 個法術光源。已處理的事件用 WeakSet 標記，避免畫布重畫。WeakMap 保存獨立於遊戲資料的投射物起點。
- `contact.js`、`trajectory.js`、`constellations.js`、`radiance.js`、`schools.js` 分別繪製接觸、投射物、持續場地與標記、奧義和流派。模擬仍負責目標、碰撞、傷害和延時。避免在繪製過程呼叫遊戲亂數。
- `players.js` 重用實際角色骨架與深度遮罩。減少動態效果時關閉額外人影、瞬時光源及畫面震動。危險範圍、飛彈與傷害事件繼續推進。
- `ground-marks.js` 依實際攻擊範圍畫預警。`paint.js` 保留文字、提示和細小粒子。雙人模式的浮字避開兩名玩家。
- `skill-lab.html` 只佈置角色、目標和輸入，使用原有 action、動作事件與投射物更新。打包程式仍輸出相容檔名 `FARBOUND-Twelve.html`。交付副本改名為 `FARBOUND-Combat-Lab.html`。

## 本地重驗

以下命令在專案根目錄執行。需要專案現有 Node 套件、Chrome 和 Playwright WebKit。檢查使用獨立瀏覽器資料，避免接觸玩家存檔。

```bash
python3 -B tools/director/verify.py
out="$(mktemp -d)"
python3 -B citadel/build.py --out "$out"
python3 -B citadel/build.py --skill-lab --out "$out"
for engine in "" 1
do
  export WK="$engine" WEBKIT="$engine" URL="file://$out/Wanderers.html"
  node citadel/combat-vfx-check.cjs "$out/FARBOUND-Twelve.html"
  node citadel/skill-lab-check.cjs "$out/FARBOUND-Twelve.html"
  node citadel/skill-practice-check.cjs
  node citadel/spell-stage-check.cjs
  node citadel/contact-check.cjs
  node citadel/field-check.cjs
  node citadel/duet-check.cjs
  node citadel/arena-motion-check.cjs
  node citadel/chart-check.cjs
  node citadel/pursuit-combat-check.cjs
  node citadel/practice-check.cjs
  node citadel/save-safety-check.cjs
done
```

如有基準版單檔，可在執行 `spell-stage-check.cjs` 時用 `BASELINE` 指定其絕對路徑。比較技能傷害、目標、施法次數、冷卻、投射物生命期與原有音效事件。

`combat-vfx-check.cjs` 在 100 組示範中檢查繪製次數、頂點有限值、武器命中、技能連攜、回程、角色殘影回收和獨立儲存。另有 121 組版面，以及兩種減少動態設定各 180 個模擬時間點。遊戲內 `skill-practice-check.cjs` 會實際裝上 27 招、進出試招及比對背包與進度。

## 驗證邊界

桌面瀏覽器使用手機尺寸及觸控模擬。實體低階裝置、長時間耗電發熱和所有隨機配裝的交互仍需另測。壓力測試的 27 招同場是人造負載。沒有進行遠端發布。需要回退時可在獨立乾淨工作區對本次補丁執行反向驗證，原有存檔毋須轉換。
