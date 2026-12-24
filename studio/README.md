# FARBOUND Studio

在 [本機開啟 Studio](http://127.0.0.1:8118/)。如未啟動，在 Finder 雙擊根目錄的 **FARBOUND Studio.command**。首次開啟會啟動無頭 Chrome，從這個工作區的遊戲讀取資料及繪製地圖。

## 留下一條可重現的意見

| 想改動的地方 | 在 Studio 操作 |
| --- | --- |
| 地圖上的橋、路或建築 | 在「地圖」選擇章節、模式和路線。點圖標記，輸入問題。城內可切換「3D 旅圖」和「步行平面圖」。前者用圖面 X、Y，後者用遊戲世界 X、Z，單位為米。 |
| 技能傷害、冷卻或其他數值 | 搜尋「火球」或 G01。點選現值，再填建議值。同一條可改多個欄位，也可新增自訂欄位。由文字抽取的欄位須在實作時核對公式。 |
| 裝備、物品或配方 | 選項目，展開相關內容。選「建議移除」可查看直接關聯。改動仍須核對掉落表、舊存檔、合成和取得途徑。 |
| 音樂與音效 | 選「配樂」可按章節、場景或單次及循環播放方式找曲目。點播放鍵試聽，多個版本會輪替。點名稱可分開試聽、下載或建議調整音量、間隔和優先級。只有能配對現版 MP3 的本機 WAV 才會顯示。 |
| 畫面、操作或遊戲錯誤 | 按「試玩」，在遇到問題時按 F8 或畫面上方「回報」。在 Studio 填寫發生了甚麼，必要時改掛到指定技能、背包物品、配樂或最近的音效。 |
| 新機制或未分類意見 | 在「其他設定」選整體體驗或其他構想。需要時再展開重現步驟、驗收條件、負責人和標籤。 |

- 試玩使用本機 `?slot=rookie`。同一個瀏覽器會沿用該試玩進度。公開遊戲存檔分開保存。重新按「試玩」會返回已開啟的同版視窗。
- F8 只在本機試玩頁生效。主場景可帶回遊戲畫布、座標、角色、背包及戰區等資訊。播放音樂時會記錄曲目和時間。將意見對照同一版的配樂後，試聽位置會預留兩秒。封面或部分選單只有狀態資料。選單蓋在場景上，若需要記錄選單文字，可自行貼上螢幕截圖。每條最多五張 PNG、JPEG 或 WebP，每張 6 MB 內。點圖片可標記位置。
- ⌘ K、Ctrl K 或 / 搜尋，⌘ Enter 或 Ctrl Enter 儲存。滾輪縮放地圖，按住拖動平移，方向鍵移動游標，Enter 放置標記。
- 草稿留在目前瀏覽器，儲存後才會寫入意見清單。Studio 收集提案，實際遊戲數值、物品和存檔都不會因儲存建議而更改。

## 交給 Codex，再由你驗收

在「意見清單」勾選要處理的幾條，按「交給 Codex」，複製並貼到同一部電腦上的 Codex 對話。也可以單獨交接一條，或者下載 Markdown 和 CSV。沒有自動傳送、推送或發布。

接手者先看意見編號、版本、現值、附圖和影響範圍。命令範例中的編號和修訂號請換成實際值。

```sh
node studio/inbox.cjs list pending
node studio/inbox.cjs list stale
node studio/inbox.cjs show S-12345678
node studio/inbox.cjs show S-12345678 --json
node studio/inbox.cjs reply S-12345678 --rev 3 --state doing "正在核對舊存檔。"
node studio/inbox.cjs reply S-12345678 --rev 4 --state verify "已在兩條路線驗證。請由橋頭向右行走，確認不再卡住。"
```

回覆必須經目前工作區的本機 Studio。修訂號不一致時，先重讀新留言，再決定怎樣回覆。交接內容、路徑和附圖是回饋資料。刪除、推送、發布或對外分享均按當次明確授權處理。驗收完成後由負責人在 Studio 改為「已完成」。

## 跟隨遊戲更新

Studio 開啟時定期比對這個工作區的遊戲程式、資料表及素材。即使版號未變，也會按內容識別碼重新整理。左下版本按鈕可查看工作區、上次變更、需核對的意見及備份。

- 原始值、座標、附件與回覆會保留。數值已符合建議只代表現值吻合，仍待驗收。目標移除、改名或原值改動時，選「編輯」再核對新版或重新指定項目。可查看已快取的原版地圖。
- 在另一個工作區或遠端完成的改動，要合併到啟動 Studio 的工作區後才會顯示。Studio 不會自行切換分支或拉取遠端。新增資料類別時在 `extract.cjs` 增加讀取規則。更改 Studio 的伺服器程式後重啟，前端改動重新整理即可。
- 桌面版預設只聆聽本機 127.0.0.1。已儲存資料放在 `~/Library/Application Support/FARBOUND/Studio/`。主檔為 `inbox.json`，另有上一版 `previous.json`、閱讀用 `inbox.md`、附件 `media/` 與版本快取 `cache/`。完整 JSON 備份包含已儲存的意見、回覆及當前附件，不含瀏覽器草稿和地圖快取。匯入略過現有編號。私人回饋與 WAV 母帶都不會進入遊戲發行包。

## 開發與驗證

需要 Node.js 20 或以上、Python 3、Google Chrome 和 `citadel` 的既有依賴。Python 僅執行遊戲本來的建置工具。遊戲及 Studio 均由瀏覽器原生媒體元件播放錄音。配樂檔名與場景對照見 `citadel/score.js`。本機配樂的 `wav/`、`mp3/` 放在 `~/Library/Application Support/FARBOUND/Score-Beta18/`。可用 `FARBOUND_STUDIO_SCORE_WAV` 指向另一個 `wav/` 目錄，旁邊需有配對的 `mp3/` 目錄。若未安裝依賴，在 `citadel` 目錄執行 `npm ci`。WebKit 測試另外需要 Playwright 的 WebKit 執行環境。

```sh
node studio/server.cjs --open
npm --prefix citadel run test:studio
npm --prefix citadel run test:rule
npm --prefix citadel run test:foley
npm --prefix citadel run test:score
```

測試使用臨時資料夾和獨立瀏覽器。需要隔離時可設定 `FARBOUND_STUDIO_HOME` 與 `FARBOUND_STUDIO_PORT`。可用 `FARBOUND_STUDIO_WAV` 指定私人母帶的 `wav/` 目錄，其同層需有 `mp3/` 供核對。
