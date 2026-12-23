# FARBOUND 版本與發布

## 程式與網站分開管理

| 儲存庫 | 分支 | 用途 |
|---|---|---|
| `yauchai2/Game-Lab-6.3` | `codex/<task>` | 從最新 `develop` 開始，在獨立工作區開發及驗收 |
| 同上 | `develop` | 檢查通過、解決意見和重疊後，經 PR 整合候選版本 |
| 同上 | `main` | 已驗收的正式來源，正式版本標記固定在該提交 |
| 同上 | `gh-pages` | 原有轉址和歷史網頁，保留路徑、網址參數與雜湊 |
| `yauchai2/yauchai2.github.io` | `main` | 實際網站，只更改已批准的渠道 |

| 網站位置 | 建置渠道 | 預演名稱 |
|---|---|---|
| `farbound/beta/` | `beta` | `beta` |
| `farbound/dev/` | `dev` | `preview` |
| `farbound/` | `play` | `production` |

歷史版本的網址和提交見 [版本紀錄](../../CHANGELOG.md)。目前入口的依據是網站當次提交的樹、HTML 內的 `application-version` 和實際線上回應。發布前核對使用者批准範圍、登入身分 `yauchai2` 及目標。程式整合、公開 Beta、正式渠道和商店提交的影響不同，不能從其中一項推定其餘操作獲准。

## 本機發布預演

以下以 Beta 為例。從遊戲程式的乾淨提交建置，使用一個新的本地目錄唯讀核對網站。預演不修改遠端、正式版或玩家存檔。

```sh
python3 -B tools/director/verify.py
python3 -B citadel/web.py --channel beta --out dist/candidate
git clone --bare --depth=1 --filter=blob:none --no-tags --branch main https://github.com/yauchai2/yauchai2.github.io.git dist/website.git
site_sha=$(git --git-dir dist/website.git rev-parse HEAD)
python3 -B tools/director/pages_plan.py dist/candidate beta --site dist/website.git --base "$site_sha" > dist/beta-plan.json
```

計劃記下來源和網站兩個提交、舊檔識別碼、新檔 SHA-256 與大小。若渠道標記不符、引用資源缺漏、同名雜湊資源內容不同，或誤用舊轉址儲存庫，會停止產生清單。保留不在清單中的一切，包括舊雜湊資源、同目錄的其他頁面、網站首頁、正式版、歷史站及開發區。

## 從候選到上線

1. 核對 VERSION、citadel/package.json、鎖檔及 CHANGELOG。按 [測試流程](../testing/README.md) 驗證最終提交。不要把測試帳戶、存檔、連線憑證、未授權原圖或本機私有路徑加入建置。
2. 整合後從該提交重新建置，比較輸出及預演。檢查線上入口、現在的網站提交和回退所需的舊資源。若網站基準改變，重新比較。不要在別人的工作區操作。
3. 按批准範圍，只發送清單列出的檔案。一個網站提交同時帶上遊戲入口、隊友入口、變更的聲明和新資源。不要複製整個網站或清空資料夾。雙人區網工具和測試腳本留在遊戲程式儲存庫。
4. 記錄程式、網站前後的 SHA 和檢查結果。驗證一般存檔、`?slot=rookie`、既有挑戰網址、`join.html`、重新整理及同站渠道隔離。核對正式版及舊入口的原識別碼。正式版另從已驗證的 `main` 建立固定版本標記與發行紀錄。
5. 如需回退，建立新的增量提交恢復之前驗證過的入口組合。保留舊資源和所有新舊存檔。18 版 Beta 首次寫入會分開保存副本，回退至 17 看見的是升級前進度，重新開 18 會讀回新進度。舊版無法安全讀取時優先向前修補。禁止強推及改寫歷史。
