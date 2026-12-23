# FARBOUND · Beta 18 驗收

遊戲版本 `18.0.0-beta.1`，測試提交 `d85c368`。比較基準為 `7b19067`。這份紀錄涵蓋本機網頁、離線遊戲及解壓後的區網包。遊戲內容見[五境郵路](../design/CAMPAIGN18.md)，整合和實機清單見[交接](../handoffs/BETA-18.md)。

## 五分鐘內能看見的改動

1. 用獨立的 `?slot=rookie` 瀏覽器設定檔，第一次抵達廣場時先別按鍵，確認看得出往哪裏走。按 M 看整座城，點風車麥坡，再按 Enter。走到橋上試用方向鍵接管，停步後再走。到坡上按 F 吹風車。
2. 按 P 回廣場，在旅圖按 Z。逐一切換七個設施。用右鍵點一名在廣場的夥伴，邀請同行，檢查領隊沒有被換走。按 O 也可以邀請。
3. 出城後站定按 J，觀察是否打中前面的斥候。放開方向鍵再輕按空白鍵，下一次長按，觀察翻滾結束後能否接跑。兩人接連攻擊同一隻敵人。
4. 清場後看四件戰利品，隊友先選自己的借招。隊長按 1 至 4 預覽，按 K 看草靶，再按 Enter 拿取。試著沿路走進下一區。關閉再開啟，檢查兩人選擇和獎勵沒有重發。
5. 回城單人解鎖鑲嵌後試 Shift + H。選「散射」和「滿弓」，借裝試招，按 Esc 還原。對照試招前後的物品和金幣。較長的遊程再試各章家書、補寄、結尾及五境大航路。

## 比較方式

每版各 300 場。五章 × 五職業 × 三種起手架式 × 四個操作水平，每個組合一場。兩版使用同一批模擬設定。只用來發現流程倒退。首次接觸的真人閱讀時間、難度感受和留存需要另做試玩。

| 固定樣本 | Beta 17 | Beta 18 |
|---|---:|---:|
| 隨性 | 45 / 75 | 43 / 75 |
| 普通 | 58 / 75 | 63 / 75 |
| 熟練 | 73 / 75 | 75 / 75 |
| 高手 | 74 / 75 | 74 / 75 |
| 全部 | 250 / 300 | 255 / 300 |
| 模擬遊程中位數 | 269 秒 | 271 秒 |
| 各章完成數，每章 60 場 | 60、56、49、46、39 | 60、52、51、46、46 |

第二章和隨性組有回落。下輪先觀察真人辨認浪環和護送的時間，再決定是否改變節奏。首章五名慢速模擬玩家回城中位數由 286 秒變成 288 秒，再出發由 393 秒變成 395 秒。還要觀察真人是否能在 6 至 8 分鐘首次回城、10 分鐘內再次出發。

| 內容與組合 | Beta 17 | Beta 18 |
|---|---:|---:|
| 主城連通步行面積，以 0.5 米方格計 | 585 m² | 1,287.75 m² |
| 兩組指定流派測試，每組可湊齊的組合 | 15 / 25 | 25 / 25 |
| 25 套配搭的共鳴追加招式種類 | 1 | 25 |

指定流派測試固定選擇目標，使用真實的物品候選與擺位，透過測試程式直接完成戰區。它檢查能否拿到所需配件。另以共鳴測試檢查裝備和命中行為。這兩組資料均不計入通關場數。

## 開發期間修正

各列比較同一問題在修正前後的樣本。這些問題來自不同開發提交，不能解讀為同一版的失敗率。

| 操作 | 修正前 | 修正後 |
|---|---:|---:|
| 15 套起手站定主攻首擊命中 | 7 | 15 |
| 各起手架式可取得的職業技能組合（含自帶） | 60 / 144 | 144 / 144 |
| 旅圖標記落在十座建築的佔地內 | 498 / 5,151 | 0 / 5,151 |
| 隊友正好擋住戰利品 | 5 / 523 | 0 / 523 |
| 草靶可見範圍少於四分一 | 2 / 324 | 0 / 324 |
| 無盡回程跳過相鄰區域 | 48 / 272 | 0 / 272 |
| 傳送畫面時，隊友端收到的動作與結束音效事件 | 1 / 4 | 4 / 4 |

- 旅圖比對 `4c666e8` 的父提交和新投影。以相同十座建築的底座檢查 5,151 個步行方格，另檢查同一位置兩名角色的橫、直屏擺位。全量測試從所有方格各走十二個目的地，共 61,812 條路線，並檢查六座橋的兩個方向。
- 每套架式查 250 個種子的首次掉落和換選，合計 7,500 組四選一。
- 草靶用實際繪製畫面檢查。區網音效在已有 96 KiB 畫面排隊時測三個動作和一次結束提示。另測佇列積壓及密集連擊合併。送達紀錄無法證明喇叭實際音量。
- 在不同進度的合成存檔之間實際下載、取消、載入、重複載入、關頁重開和還原。涵蓋沒有郵路欄位的舊檔、兩趟各持有部分郵戳和最佳紀錄的存檔。
- 用獨立瀏覽器設定檔同源依次開啟 17、18、17、18，檢查整備、出城、回復、Rookie、新收藏和正式存檔。回退和再次升級各讀自己的進度，詳見[存檔說明](../engineering/SAVE-SYSTEM.md)。

## 本機驗收紀錄

`d85c368` 的九組瀏覽器回歸測試共 89 項，全部通過。另通過 10 項導控工具單元測試、164 項來源依賴、網頁及加入頁的資源檢查、字型檢查與兩個玩家包的校驗。兩份合成存檔還原後，郵戳保留 31 / 31，最佳航程各取較快的一次。

| 解壓後啟動的區網版 | 完成區數 | 隊友有造成傷害的區數 | 隊伍戰敗 | 耗時 |
|---|---:|---:|---:|---:|
| Chrome 隊長、WebKit 隊友 | 48 | 48 | 0 | 1,346 秒 |
| WebKit 隊長、Chrome 隊友 | 48 | 48 | 0 | 1,357 秒 |

兩趟都從首章出發，逐一完成 4、6、8、8、10 區及 12 區大航路。角色由程式控制，計時包括選擇、過場和移動。同一台電腦上的兩個瀏覽器也驗過直連、房間重連及進度隔離。Firefox 因本機權限限制未能啟動。實體手掣、手機和跨網絡連線仍待驗證。

## 重跑

從乾淨工作區根目錄執行。需要 Node.js 22 或 24、Python 3.10 以上、Chrome 及與鎖檔相符的 Playwright WebKit。每輪使用新的輸出目錄。長時間測試分開執行，避免互搶繪圖資源。

```sh
npm ci --prefix citadel --ignore-scripts --no-audit --no-fund
python3 -B -m unittest discover -s tests/director
python3 -B tools/director/verify.py
python3 -B tools/director/regression.py test-results/rc18-all \
  story core field history opening play pursuit safety continuity --timeout 450
python3 -B tools/director/matrix.py smoke test-results/rc18-smoke --workers 2
node citadel/miniature-check.cjs --full
FULL=1 node citadel/turnaround-check.cjs
FULL=1 node citadel/camp-pair-check.cjs
WK=1 FULL=1 node citadel/camp-pair-check.cjs
```

### 取得真正交給玩家的檔案

```sh
python3 -B tools/director/portable.py --out dist/rc18
unzip -q dist/rc18/FARBOUND-Desktop.zip -d dist/rc18-extracted
unzip -q dist/rc18/FARBOUND-LAN.zip -d dist/rc18-extracted
desk="$PWD/dist/rc18-extracted/FARBOUND-Desktop"
site="$PWD/dist/rc18-extracted/FARBOUND-LAN/site"
(cd "$desk" && shasum -a 256 -c SHA256SUMS.txt)
(cd "$site/.." && shasum -a 256 -c SHA256SUMS.txt)
python3 -B tools/director/verify.py "$site"
node tests/director/launch.cjs "$site"
python3 -B citadel/web.py --channel play --out dist/rc18-check/play
ln -s "$site" dist/rc18-check/beta
node tests/director/channels.cjs dist/rc18-check
node citadel/guide/check.cjs "$desk/FARBOUND.html" "$desk/FARBOUND-Codex.html"
node citadel/guide/routes-check.cjs "$desk/FARBOUND-Atlas.html"
URL="file://$desk/FARBOUND.html" node citadel/title-check.cjs
URL="file://$desk/FARBOUND.html" node citadel/archive-check.cjs
```

以上 play 輸出只在本機用來驗收存檔隔離。可在圖鑑、旅圖、開始頁和備份命令前加 `WK=1` 切換 WebKit。用 `node citadel/postroad-upgrade-check.cjs "$oldsite" "$site"` 測回退，其中 `oldsite` 指另一份從 `7b19067` 建置的網頁版目錄。

### 雙人、斷線及長時間測試

```sh
KIT=1 LIGHT=1 NEXT_ROOM=1 ROTATE=1 QR=1 MOBILE_GUEST=390x844 \
  node citadel/ferry-check.cjs --lan "$site"
KIT=1 LIGHT=1 NEXT_ROOM=1 ROTATE=1 WK=1 MOBILE_GUEST=844x390 \
  node citadel/ferry-check.cjs --lan "$site"
KIT=1 LIGHT=1 NEXT_ROOM=1 ROTATE=1 PAIR_TEST_NETWORK=1 MOBILE_GUEST=1366x768 \
  node citadel/ferry-check.cjs --web "$site"
KIT=1 node citadel/ferry-tour-check.cjs "$site"
KIT=1 WK=1 node citadel/ferry-tour-check.cjs "$site"
KIT=1 ROTATE=1 node citadel/realtime-check.cjs "$site"
```

`KIT=1` 會核對解壓後的主機程式，使用隨附的相依套件。網絡測試只使用本機迴路。掃碼、直屏及手掣輸入均為模擬。雙人航程測試讓 Chrome、WebKit 互換主機與隊友。隊長由遊戲內 AI 操作，隊友經由加入頁送出按鍵。耐久測試預設兩小時，輪替單人與同屏。
