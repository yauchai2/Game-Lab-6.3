# FARBOUND

[正式遊玩](https://yauchai2.github.io/farbound/) · [公開 Beta](https://yauchai2.github.io/farbound/beta/) · [獨立新手存檔](https://yauchai2.github.io/farbound/beta/?slot=rookie) · [任務索引](https://github.com/yauchai2/Game-Lab-6.3/issues/1) · [版本](CHANGELOG.md)

開發從 [協作入口](AGENTS.md) 開始，參閱 [目錄架構](docs/engineering/ARCHITECTURE.md)、[決定紀錄](docs/coordination/DECISIONS.md)、[介面契約](docs/coordination/INTERFACES.md)、[驗證](docs/testing/README.md) 與 [發布](docs/coordination/RELEASE-PLAN.md)。遊戲入口位於 citadel/index.html。尚未整合的遊戲修改不隨工程工具發布。

## 本機試玩與回饋

雙擊根目錄的 `FARBOUND Studio.command`，或在專案根目錄執行 `node studio/server.cjs --open`。在 [Studio](http://127.0.0.1:8118/) 標記地圖、填寫數值建議或試聽音效。從 Studio 試玩時按 F8 可附上遊戲場景和位置。詳見 [操作與交接說明](studio/README.md)。

地圖右欄的「試玩片段」可從指定戰區開場，另可選同屏隊友。片段不寫入試玩存檔。若已有另一個工作區在用 Studio，可雙擊 `studio/Preview.command` 另開 8119 和獨立意見簿。

## Beta 19.3 · 燈港與大潮遠征

[公開 Beta](https://yauchai2.github.io/farbound/beta/) · [直接試玩大潮遠征](https://yauchai2.github.io/farbound/beta/?challenge=T19-1-knight-2-4327-2-1-0-1)

通過第三章後，回城按 **J**，在旅人小屋選「潮音試招」。可以先看示範，再接手操作。通過第五章後，回城按 **Shift + M**，展開章節，選「大潮遠征」。第 9 區進入燈港，第 12 區迎戰馱燈巨蟹。上方的挑戰連結由第 1 區開始，用獨立存檔。

[遊戲與存檔驗收](docs/testing/BETA-19-3.md) · [版本交接](docs/handoffs/BETA-19-3.md)

## Beta 19.2 · 旅人與五境光影

在 [風渡城](https://yauchai2.github.io/farbound/beta/) 看金魚噴泉和屋頂的光影。按 **M** 俯瞰群島，按 **Y** 進公會，在照相館旋轉五個職業的模型和試換武器。原有 Beta 進度可以接續。想用另一個存檔試玩，請選[獨立新手檔位](https://yauchai2.github.io/farbound/beta/?slot=rookie)。曾經使用這個檔位會接續上次進度。

[美術與效能測試](docs/testing/BETA-19-2.md) · [版本交接](docs/handoffs/BETA-19-2.md)

## Beta 19.1 · 邀朋友同行

在 [Beta](https://yauchai2.github.io/farbound/beta/) 按 **O** 選職業，再選「兩部裝置」。在同一台電腦玩，選「同屏出發」就可以共用鍵盤。

1. 隊長按「邀請」，把邀請碼私下交給朋友。隊友開 [隊友頁](https://yauchai2.github.io/farbound/beta/join.html)，按「加入隊友」貼上邀請碼，再把回覆碼交給隊長。隊長貼上後按「連線」。代碼有效三分鐘，可能含網絡位址，只和信任的隊友交換。
2. 同一個 Wi-Fi 先選「同一網絡」。若無法直連，兩邊都改選「網絡協助」，重新交換一組代碼。這個選項會向 Cloudflare 查詢網絡位址，畫面仍由隊長直接傳送。網絡封鎖點對點傳輸時，可由雙方自行提供 TURN 中繼及臨時憑證，或在可信的私人網絡使用下方的區網包。
3. 隊長負責存檔。中途離場後可重新邀請。同一戰區會保留隊友的傷勢、招式冷卻和借招。畫面未更新時先重新載入隊長與隊友兩個入口，再開新邀請。

若 Firefox 停在連線中，兩位可先改用 Chrome 或 Safari 試連，或在可信的私人 Wi-Fi 改用區網包。這次 Firefox 的跨瀏覽器測試在本機位址查詢時未能建立直連，區網包及共用設定檔的雙視窗均有通過測試。

[雙人及效能驗收](docs/testing/BETA-19-1.md) · [版本交接](docs/handoffs/BETA-19-1.md)

## Beta 19 · 風渡城與五境

`19.0.0-beta.1` 的重點是讓旅人看清往哪裏走、哪一擊打中了，以及甚麼時候能反擊。桌面遊玩可從 [獨立新手檔](https://yauchai2.github.io/farbound/beta/?slot=rookie) 開始。若曾用這個檔位，會接續原有進度。

1. 在廣場跟着地上的三點微光走向門鐘。靠近鐘下面的路，看看光線和鐘擺。
2. 在石門小徑拉開半步，分別試劍尖擦中和揮空。留意斬痕停在哪裏、敵人向哪邊回應。
3. 清場按 **1–4** 查看地上的四件物品，按 **K** 試招。按 **Enter** 才拾取。留意本趟裝備和帶回城收藏的分別。
4. 用 Studio 試「翻滾回信」或「逆風郵鯨」。看預警邊緣和信封的位置，找機會翻滾。也可從雙人視角試兩個角色重疊、被首領擋住再離開。

[美術驗收與重拍](docs/testing/BETA-19.md) · [接手和回退](docs/handoffs/BETA-19.md) · [備份和還原](docs/engineering/SAVE-SYSTEM.md)

## Beta 18.1 · 回信

以下操作沿用自 `18.1.0-beta.1`。Studio 與雙人區網主機可在本機啟動，操作見下文。

| 想試甚麼 | 操作 |
|---|---|
| 第一場就看懂普攻怎樣變 | 清場後按 **1–4** 預覽，選靴子等被動物品也可按 **K** 試普攻。**Enter** 才拾取。 |
| 練習反擊首領 | 第二至五章，先完成最後一區的送信任務。首領血量下降後，留意地面預警中的信封，翻滾穿過。 |
| 保留流派和預鑲 | 通過第一章後，回城按 **B → 編排旅裝 → 配搭**。每種起手架式可記三套。預鑲的寶石會在出發時鑲入。 |
| 補寄、找野餐用品 | 在廣場靠近地圖史萊姆按 **F**。空白郵戳可看提示和路線，野餐邀請會指向島上的物件。 |
| 雙人送回信 | 五境大航路送達後，下一區由其中一人翻滾碰信。每封信只觸發一次。最後一區保留郵鯨的專屬反擊。 |
| 換電腦或切換玩家包 | **H → 更多設定 → 存檔與旅程**。先匯出，在相同檔位載入。匯入戰況後在城裡按 **Enter** 接續。 |

[本版驗收](docs/testing/BETA-18-1.md) · [整合交接](docs/handoffs/BETA-18-1.md) · [備份和還原](docs/engineering/SAVE-SYSTEM.md)

## Beta 18 · 五境郵路

正式版及公開 Beta 分開部署，網站版本以各自的部署紀錄為準。

| 想做的事 | 從風渡城出發 |
|---|---|
| 在封面玩一下 | 點騎士伸手、點史萊姆跳躍。**F** 也能讓史萊姆跳。點空白處、按 **Enter** 或 **空白鍵** 進入遊戲。 |
| 從城內出發 | 按 **Enter**。WASD 移動，J 主攻，輕按空白鍵翻滾，長按接續跑。站定也能起步。 |
| 逛群島 | 按 **M**，點地標，按 **Enter** 跟隨金色路點。**Z** 放大廣場，**C** 選冒險。離開地圖按 **P** 返回廣場。 |
| 一起玩 | 按 **O** 選擇同屏或連線。共用鍵盤時，2P 用方向鍵、逗號、句號、斜線。 |
| 換一套打法 | 點選戰利品後按 **K** 試招，按 **Enter** 拾取。城內按 **Shift + H** 看流派，**I** 整備帶回城的物品。 |
| 送完五封信 | 五章共 36 區，沿路的郵戳可回頭收集。通關後可帶同一個背包走十二區大航路。 |

[主線與終局](docs/design/CAMPAIGN18.md) · [瀏覽器驗收](docs/testing/BETA-18.md) · [版本交接](docs/handoffs/BETA-18.md)

### 本機玩家版

在專案根目錄以 Node.js 22 或 24 及 Python 3.10 以上執行。輸出到新的目錄。

```sh
npm ci --prefix citadel --ignore-scripts --no-audit --no-fund
python3 -B tools/director/portable.py --out dist/party
```

解壓 `FARBOUND-Desktop.zip`，雙擊 `FARBOUND.html` 可離線遊玩。圖鑑、配方和旅圖可直接打開。兩部裝置在同一可信網絡時，隊長可另解壓 `FARBOUND-LAN.zip`，在該資料夾執行 `node lan.cjs --lan`。隊長開啟顯示的遊戲網址，按 **O** 開房。隊友掃描邀請碼即可加入。區網主機只需 Node.js，隊友只需瀏覽器。結束時回終端按 Ctrl + C。只有隊長保存這一趟的進度。

## Beta 16 試玩

[試玩橋頭](https://yauchai2.github.io/farbound/beta/?bridge=duel) · [玩法與驗收](docs/testing/BETA-16.md) · [整合交接](docs/handoffs/BETA-16.md)

先選棘網，按 K 看它落在哪裏。拿起後可以直接出發，或循足印追那把短弓。遇上斥候時，往牠準備踏下的位置放網，再看下一批四件。重試時先拿弓，試把敵人引進網裏。橋頭練習用獨立存檔。

## Beta 15 試玩

新旅程可試背包擺位。用遊俠長弓過第一區，拿分裂，點草靶試一次。把分裂從穿林箭移到只貼弓身的位置，再試一次。打到前排時，兩側箭會從敵人身上分開。舊 Beta 旅程可按原設定完成。

[玩法、驗收和存檔](docs/testing/BETA-15.md) · [整合交接](docs/handoffs/BETA-15.md)

## 11.0 歷史試玩說明

[新手試玩](https://yauchai2.github.io/Game-Lab-6.3/beta11/?slot=rookie)　｜　[旅人手冊](Wanderers.md)　｜　[穩定版](https://yauchai2.github.io/Game-Lab-6.3/)

## 11.0 出發前

- 城內按 J 開啟旅人小屋，在風渡城建設查看解鎖條件。金幣可支付六項工程。路燈給首區護盾，救回旅人可建飯桌，採礦工坊增加洞窟收穫。建設會在街道上留下對應擺設。
- 沿路的光點可選擇靠近。藏寶洞內點地面或按方向鍵，依次點亮兩座橙色石碑後抵達寶箱。離開洞穴會回到原路。主線不需要完成支線。
- 戰區四選一的基礎品質為普通 45%、魔法 30%、稀有 17%、史詩 7%、傳奇 1%。每次候選逐件判定，保底會提高實際史詩出現率。連續四批整備完未見史詩或以上，下一批至少有一件。當趟品質與城內永久收藏分開。
- 留意背包的符號。讓火焰裝備排成三連線、用四件護具圍繞武器，或透過傳送格跨越空間。傳奇效果跟隨物品，收進暫存便會失效。第五章首領會反制爆發，看到反照提示就先離開光圈。
- 完成第五章後在小屋選十二區遠征規則。破甲增加 18% 承傷，勝利多得兩粒琥珀。疾行讓首領提早出招，十二分鐘內完成多得三粒。計時只計各區探索和戰鬥，按規則記錄個人最快時間。主線不受影響。
- [開始及載入頁美術提案](Wanderers-Art.md) 記錄早期構圖。[FARBOUND 開始頁](https://yauchai2.github.io/Game-Lab-6.3/farbound/) 已加入網頁及單檔版本。桌面可點擊開始或按 Enter，手機輕觸開始。右上角切換遊戲聲音。

## 11.0 流派與旅途
在主城或整備時按 Shift + H，或點「戰鬥流派」。每個職業有五種招式配搭，可隨時在整備時更換。第三區起留意流派旁的奇遇，交易會耗用所選物品，也可以直接跳過。走精英狩獵路線時，先選下一次想找的物品類別。

通關後的十二區遠征分為三段。首四區有額外護盾，中四區有精英先鋒和攻擊加成，末四區雙方增傷，找金色隱泉回復。主城按 J 查看戰記及同路挑戰。分享碼帶有結算流派，接收者可自行改配搭。

## 11.0 的第一趟旅程

一般存檔首次開啟時會讀取同一瀏覽器、同一網站的 9.0 進度（再回溯 8.0、7.0），之後獨立儲存。新手旅程首次開啟從零開始，再開會續玩。想重試開場又保留進度，可用另一個瀏覽器設定檔。

- **先試再選**　第一區後挑一件物品，可先鎖定喜歡的一件再免費更換其餘三件。選好後按「自由試招」向草人試射，結束時還原物品及生命。在整備期間可重新選擇，出發後決定生效。
- **改變招式**　第二區後留意可鑲嵌的質變寶石。看看示範，選擇發光的接點。新招式記入旅人小屋後，可以釘選想再試的效果。
- **看路出招**　首章在石旁誘敵衝撞。往後依次留意潮水、菌囊、冰柱與風向。第二章起部分整備點可改走精英路線，提高下次看到武器的機會，兩路在下一戰區會合。
- **帶回城**　永久品成功掉落時，四區旅程直接入庫，六區有兩個候選，八區以上有三個。每趟最多保留一件。重複品可以換成琥珀。離開結算前沒有另選便保留第一件。
- **與朋友同行**　在主城按 **J** 進旅人小屋，查看紀念品、戰記和同路挑戰。用挑戰連結以基礎旅裝出發，與一般存檔分開。旅程碼記錄開局條件，實際路線和配搭仍由各人決定。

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

在 citadel 目錄執行 npm test，測試主城、旅裝、戰區流程、右鍵和設定頁。舊版商店、許願和十二波流程的測試保存在 npm run test:legacy，適用於舊版規則。expedition-check.cjs 可指定 URL 和 WK=1 檢查分享版和 WebKit，會在獨立瀏覽器內推進指定關卡以測試介面和存檔。

批次平衡測試使用真正的戰鬥更新與 AI 決策，停用繪圖與寫入。執行 python3 -B campaign-matrix.py /tmp/new-results，輸出目錄必須尚未存在。預設 84 組，每組 5 職業 × 3 流派 × 100 種子。可用 --sets 1 先驗證流程。以 --read 重讀原始檔時，使用 --output 指定新的 CSV 檔名。完整跑完每局最多 1,200 模擬秒，逾時計作未通關。模擬的操作、閱讀和移動時間未經真人校準。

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

### 11.0 戰鬥驗證

在 citadel 執行 `npm test` 檢查主城、路線、背包、設定、存檔、奇遇和流派。下列指令重跑第五章普通組 1,500 局。LEVEL 以 0 至 3 表示隨性至高手，CHAPTER 以 0 至 4 表示各章。MODE=1 每個職業輪流測試五個流派，ROLE 可限單一職業。OFFSET=140 配合 SETS=40 用於驗證組。

```sh
CHAPTER=4 LEVEL=1 KIT=0 TACTIC=1 SETS=100 MODE=1 OFFSET=0 node balance-check.cjs > sky-normal.jsonl
```

解壓測試報告後，在解壓目錄執行 `python3 report/report11.py raw results` 可重建表格。不同階段的數據包含不同版本規則。請勿將模擬局數當作玩家人數。真人驗證流程見 [試玩記錄](Playtest.md)。
