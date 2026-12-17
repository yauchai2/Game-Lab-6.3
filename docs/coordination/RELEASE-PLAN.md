# 版本與發布

| 分支或標記 | 來源與用途 | 合併條件 |
|---|---|---|
| codex/任務 | 每個工作區各自從 develop 建立 | Draft PR 指向 develop，附重疊檢查及交接 |
| develop | 由 v13.0.0 建立的下一版整合線 | FARBOUND checks、同步基準、解決對話 |
| main | 已驗收的正式版程式碼 | 同上，另跑完整舊版回歸，Director 核准整合 |
| hotfix/任務 | 從受影響的正式來源分支修補 | 驗證後 PR 到 main，再透過 PR 同步 develop |
| v主版.次版.修訂 | 已確認的來源 SHA | 標記後不移動，候選可使用 -beta.1 或 -rc.1 |
| gh-pages | 可公開的網頁靜態檔案 | 限已批准發布，禁止強推及刪除 |

目前同帳戶協作，GitHub 的 PR 規則要求通過檢查及解決審查意見，無須自己批准自己的 PR。Director 分工屬操作約定。檢查工作沒有發布權限。日後納入獨立審查人員才改用核准人數限制。

## 目前對照

- 網站根目錄為 6.9.1。保留 /beta7/、/beta8/、/beta9/、/beta11/。
- /farbound/ 已部署 13.0.0，來源 d427292，Pages 提交 34470ec。該來源提交已加上 v13.0.0。
- /beta/ 是下一個驗收渠道。先做跨路徑存檔隔離，再把候選版本放到該處。根目錄轉換及 /farbound/ 轉址在 #6 驗收後執行。保留查詢參數及雜湊，驗證挑戰連結與新手試玩。
- 本輪工具只產生隔離輸出及發布計劃。不得以通過 CI 取代遊戲發布授權。

## 完整發布

1. 從可重現的乾淨提交開始。更新 VERSION、citadel/package.json 與 lockfile，寫 CHANGELOG。執行 [測試流程](../testing/README.md)。遊戲程式變動後重新建置。
2. 核對 #2、#4、#5 結果及現行線上 SHA。比較候選及目前部署檔案，記錄新檔、覆蓋檔、來源版本和上個 Pages 提交。只同步該渠道的 index.html、licenses.txt 與內容雜湊資源。禁止清空整個網站。
3. 依核准範圍用最新 gh-pages 建立增量提交，限定目標路徑。遠端變更時停止重算。保留舊雜湊資源，先驗證候選連結、重新載入和舊組合。
4. 正式版從已驗證的 main 提交打標記，建立 GitHub Release 記錄更新、相容性、測試、來源與部署 SHA。檢查實際公開網址及前一版本連結。
5. 回退時建立新的 Pages 提交，僅將受影響渠道的入口與授權資訊恢復為之前已驗證的版本，先確認相應素材仍存在，確認舊程式可安全讀取目前存檔。無相容讀取方案時優先前向修正。不得回寫玩家存檔、改動歷史標記或強推。

## 本機發布預演

只讀取遠端部署並使用獨立參照。候選輸出必須由本次要發布的 SHA 乾淨建置。

```sh
git fetch --no-tags --no-write-fetch-head origin refs/heads/gh-pages:refs/director/pages-base
python3 -B tools/director/pages_plan.py dist/preview preview
```

第二個參數可改用 beta 或 production，分別比較 /beta/ 或根目錄。preview 只比較 /farbound/。列出的 SHA 是比較時的來源工作區及原部署。輸出只列候選新增與替換的檔案，不清除舊檔。指令不更新網站。
