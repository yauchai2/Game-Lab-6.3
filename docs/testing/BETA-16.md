# FARBOUND 16.0.0-beta.1 玩法驗收

[公開 Beta](https://yauchai2.github.io/farbound/beta/) · [橋頭試玩](https://yauchai2.github.io/farbound/beta/?bridge=duel) · [交接與回退](../handoffs/BETA-16.md)

## 一分鐘試玩

1. 在橋頭選棘網，按 K 看草靶上的落點，按 Enter 拾取。手機點一下預覽，點「試招」，再點同一件拾取。長按只讀詳情。
2. 看斥候帶走的弓。按 2 選追擊，Enter 出發。踏上足印亦可。看牠準備側跳時，往落腳處放網。下一區清場後，再從四件中選一件。試試不選弓。
3. 再試同題，先拿弓。這次斥候會放網。誘牠出招後繞開，觀察追兵踩進網裡的反應。想走正路可直接出發，無須額外確認。
4. 在另一趟使用滑鼠停留、右鍵比較和 Z 復原。拿完開背包，確認自動移位保留了原先的寶石效果。清區所得限本趟，最終首領才有機會給永久收藏。

### 相同的四件，不同的結果

| 試玩 | 斥候做甚麼 | 下一區的四件 |
|---|---|---|
| [A 原路](https://yauchai2.github.io/farbound/beta/?bridge=plain) | 不提供追擊 | 依平常規則 |
| [B 帶走物品](https://yauchai2.github.io/farbound/beta/?bridge=courier) | 接受追擊後，帶着原件，沿用一般打法 | 追回的原件佔一席 |
| [C 使用物品](https://yauchai2.github.io/farbound/beta/?bridge=duel) | 接受追擊後，使用沒拿的那件 | 與 B 相同 |

三段各用一個持續保存的獨立試玩槽。原有 Beta 旅程照舊，可另用[新手槽](https://yauchai2.github.io/farbound/beta/?slot=rookie)。曾玩過的槽會接續存檔。`?classic=1` 是候選版內的獨立舊規則槽。下表的舊版實測使用 d38fc80 本身。

## 實測比較

本機 Chrome，腳本使用相同職業、架式、章節與地圖種子。五個職業各三種架式，每章 15 局，共 75 對。每局用獨立的初始角色，AI 用該版本的裝備與走位算法。時間取遊戲內模擬秒數，包含勝敗。這是整體版本比較，無法單獨歸因於斥候。

| 觀察 | 15.0.0-beta.3 | 16.0.0-beta.1 |
|---|---:|---:|
| 主手多加一件材料即可鍛成同架式武器 | 12 / 15 | 15 / 15 |
| 75 局正常結束 | 75 | 75 |
| 通關 / 戰敗 | 75 / 0 | 73 / 2 |
| 全程中位數 | 203 秒 | 206 秒 |
| 清完戰區 | 540 | 538 |
| 四選一取物 | 465 | 465 |
| 接受追擊 / 同品質再見 / 最後選回 | 無此機制 | 44 / 44 / 28 |
| 以新鍛法打中敵人的戰區 | 無此機制 | 16 |
| 五職慢速首章回城強化再出發中位數 | 393 秒 | 393 秒 |

兩場失敗為第五章首領，分別使用遊俠短弓和戰士拳套。44 次追擊的斥候有 37 次發出預告，22 次實際出招，19 次記下反制。各項可重疊。慢速首章另用每職一局，含腳本設定的讀字和整理時間，範圍均為 388–398 秒。這些時間不代表真人操作速度。

### 兩輪決策修正

- 先修正 AI 對配方與有效連結的判斷。首章 15 種起手，在進第三區前已有有效連結或鑲嵌的組合由 12 增至 15。
- 初版 AI 只要有空間和足夠生命就追，且重玩時會太早自動追蹤配方。現按已見物件、目前架式、可完成配方、空間與生命決定，保留玩家的手動追蹤。短途、遠征各 25 局，跨五個職業及五張圖。短途固定第二架式，遠征固定第一架式。

| 同場景開發中比較 | 原決策 | 修正後 |
|---|---:|---:|
| 短途追擊 / 選回 | 20 / 0 | 15 / 12 |
| 短途勝局 / 中位數 | 25 / 87 秒 | 25 / 88 秒 |
| 遠征追擊 / 選回 | 17 / 1 | 12 / 9 |
| 遠征勝局 / 中位數 | 24 / 341 秒 | 23 / 340 秒 |

另用四種操作水平各 75 局做流程檢查。共 253 勝、47 敗、沒有未結束局。244 次可追擊，選追 76 次，全數通過候選唯一性、原件、品質和特殊詞條核對，最後選回 33 件。這批採 30 Hz 及不同策略，與上表分開看。隨性 46 勝、普通 61 勝、熟練 72 勝、高手 74 勝。未據此調整職業強弱。

## 回歸範圍

- 普通、滿包、追蹤重複、窄路，交叉兩種拿取次序和兩條路共 16 例。測試鎖定刷新、保底、背包溢出、手動追蹤、低血量選路和撤銷。
- A/B/C 共十條路線打至首領。三組首批品質及背包相同，橋頭各 22 個敵人。C 先拿網可在斥候第一箭前截停，先拿弓會遇到斥候放網。走正路的三組無斥候招式。
- 15 種開局、30 種攜裝和 15 個反制例，30、60、120 Hz。27 種技能的試招覆蓋常規與減少動態，核對落點、護盾、召喚、回程和原有遊戲狀態。沒有足夠空間時改用彈道示意。
- Chrome、WebKit 分別檢查四件物品在六種視窗尺寸的預覽，320×568 至 1440×900，含直橫轉換。另測鍵鼠、觸控、試招、反向選擇、岔路、復原與九個讀檔時點。觸控長按以指標事件模擬。
- 舊 Beta 營地進新版、舊版再進戰鬥、新版接續並完結旅程，新手及正式槽互不影響。沒有使用玩家存檔。
- 一次桌面測試錯假設所有起手物都有彈道圖，修為檢查物品效果及實際技能的彈道。一次場景測試在瀏覽器關閉階段逾時。兩組均分開重跑通過。
- 第四章第六區遇到背包有空位但形狀不合。舊流程檢查直接要求塞進去，未走玩家實際的整理步驟。固定種子 4，改用預覽、拾取和出發按鍵，核對移位後物件入包且招式只升一級。連跑三輪，每輪 31 段全部成功通行。
- 在 390×844 直屏，橋頭草靶的觸控邊界原本與金葉重疊。調整草靶位置後，Chrome 與 WebKit 在同一畫面先點靶再點原來的金葉座標，均能試招及前進。保留這個操作為回歸檢查。
- 雲端曾在舊分頁寫入的檢查失敗。驗收現分開核對新分頁成功寫入、舊分頁看見更新、拒絕舊分頁覆寫，以及兩邊讀回的存檔。Chrome、WebKit 各交替寫入 50 次，測的是有先後次序的更新，未模擬兩頁同時寫入同一毫秒的衝突。
- 未做實機、真人偏好或留存測試。下一步讓初次接觸的玩家自行操作 C，觀察是否會誤解成被偷走背包物品，或以為可免費多拿一件。若試 B 與 C 的玩家沒有改打法，優先簡化。

## 重現

在獨立工作區執行。輸出使用新目錄。WebKit 需有對應的 Playwright 瀏覽器。舊版參考使用同一儲存庫的 d38fc80。

```sh
npm ci --prefix citadel --ignore-scripts --no-audit --no-fund
python3 -B -m unittest discover -s tests/director
python3 -B tools/director/verify.py
python3 -B tools/director/regression.py test-results/check16 safety core field history opening play pursuit --timeout 430
npm --prefix citadel run test:campaign
PICK=live python3 -B tools/director/matrix.py smoke test-results/flow16 --workers 1
mkdir -p test-results/compare16/old
git archive d38fc80 | tar -x -C test-results/compare16/old
BASE="$PWD/test-results/compare16/old"
SRC="$BASE/citadel/index.html" TOUR=1 SETS=5 BASELINE=1 node citadel/pilot-check.cjs > test-results/compare16/before.jsonl
TOUR=1 SETS=5 BASELINE=1 node citadel/pilot-check.cjs > test-results/compare16/after.jsonl
SRC="$BASE/citadel/index.html" SLOW=1 node citadel/ten-minute-check.cjs
SLOW=1 node citadel/ten-minute-check.cjs
ROUTE=1 TOUR=1 SETS=5 KITS=1 node citadel/pilot-check.cjs
ROUTE=2 TOUR=1 SETS=5 KITS=0 node citadel/pilot-check.cjs
python3 -B citadel/web.py --channel beta --out dist/check16
python3 -B tools/director/verify.py dist/check16
node tests/director/launch.cjs dist/check16
WK=1 node tests/director/launch.cjs dist/check16
```

若有已核對的舊網頁建置，另執行 `node citadel/pursuit-upgrade-check.cjs dist/beta15 dist/check16` 及相同指令加 `WK=1`。把兩份站點交替供應於同一個臨時來源，才能測到跨版讀檔。
