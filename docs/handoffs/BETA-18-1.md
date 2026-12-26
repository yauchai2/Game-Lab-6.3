# FARBOUND 18.1 · 回信

版本 `18.1.0-beta.1`，目標渠道為[公開 Beta](https://yauchai2.github.io/farbound/beta/)。發布範圍僅 `farbound/beta/`。以實際 Pages 提交和網上入口確認部署結果。

[玩法與操作](../design/CAMPAIGN18.md) · [測試紀錄及重建](../testing/BETA-18-1.md) · [程式分工](../engineering/ARCHITECTURE.md) · [存檔契約](../engineering/SAVE-SYSTEM.md) · [Studio](../../studio/README.md)

## 建議先試

1. 使用新手檔，從第一章首戰開始。清場按 1 至 4 預覽不同物件，包括藥水與靴子。K 看普攻，Enter 才領取。回城後按 B 編排旅裝，保存或換上配搭。按 Z 回復剛才的改動。
2. 在小郵差的家書找一個空白郵戳。先預覽補寄路線，再決定出發。首四章各有一件野餐用品，邀請可開地圖。四件全齊後能看鈴花水庭的野餐。
3. 在 Studio 選「翻滾回信」→「試玩片段」，選同屏或單人。走入戰區，陪採珠船到岸。首領第二階段出現信封時翻滾穿過。另試讓信封自然過期。片段不提供匯出。要測接續，請在正常遊戲中完成反擊再匯出戰況，用另一個瀏覽器的相同版本及檔位載入，檢查已用過的信封沒有重發。
4. 終局可從五境大航路出發，留意上一區成功投遞後的跨區回信。若要單獨查看最後一戰，在 Studio 選「逆風郵鯨」。特定片段會略過前面戰鬥，用 AI 選裝。判斷實際難度請從正常流程開始。

## 主要異動

| 範圍 | 入口 | 複核重點 |
|---|---|---|
| 戰利品、裝備及鑲嵌 | `citadel/passage.js`、`outfit.js`、`canvas-pack.js`、`paper.js` | 試招離開後還原，出發才鑲入，城中格位及裝備限額照算。 |
| 城內家書及野餐 | `homecoming.js`、`courtyard.js`、`longway.js` | 31 個可補寄目標。四個城內拾取各一次，可重播野餐。 |
| 戰場 | `postroad.js`、`seasons.js`、`item-stage.js`、`item-models.js` | 預留地形空間。隊友翻滾時仍享友方保護。一次性反擊、普通回信與郵鯨分開判定。 |
| 存檔 | `transfer.js`、`settings.js`、`checkpoints.js` 及旅裝驗證 | 戰況與出發點明確區分。合併超過三頁時可選擇保留哪一方優先。 |
| 本機審閱 | `studio/Preview.command`、`editor.js`、`sample.js`、`bridge.js` | 同時開啟正常遊戲及片段，F8 回報後兩個視窗互不覆蓋。 |

## 協作與回退

- 原有工作區、未提交修改及 Studio 8118 均保留。此版本以 `studio/Preview.command` 開啟另一份 **8119**。意見簿獨立，從此分支根目錄執行 `studio/Preview.command list pending` 才會看到這份意見。只在本機使用。已存意見隨後續版本仍可查閱，片段的遊戲進度則不帶出。
- `codex/beta181-integrate` 從 `develop` 的 `a4d032b` 接入 `codex/farbound-completion` 的 `b8152b8`。舊工作區的未提交檔案保留原狀。重疊檢查只比較路徑，仍會列出已整合過的路徑。
- 依內容和合併基準核對 `farbound-minimal-items` 六檔（已收錄於 `146f518`）、`farbound-reliability` 六檔（`c23967c`）及 `combat-vfx` 34 檔（`4624f17`）。不把舊檔覆蓋到現版。未交接的 `tidebell` 鏡頭等變更留待另行驗收。
- `settings.js` 保留戰鬥備份、試招和復原說明。指南標題直接採用「循著光點走」。`passage.js` 的三種觸控接續情境共用「輕觸光點前進」。鍵盤與手掣沿用各自提示。以 WebKit／Chrome 的 `passage-check.cjs`、`touch-check.cjs`、`finds-growth-check.cjs` 和 `battle-archive-check.cjs` 驗證點選、重載、試招、復原和匯出。
- 不要將遊戲存檔、測試結果、Studio 意見簿、測試用地圖或本機絕對路徑包含進合併。若獲授權發布，使用 `yauchai2`，先核對登入及目的地，對準當時的 develop 重建並複查玩家包及跨版本讀回。此處沒有授予新權限。
- 降版前先匯出各自檔位，保留原有本機資料。回退以先前封存的 18.0.0-beta.4 或原有站點版本進行。18.0 不能顯示 18.1 的配搭和回信，在相同來源及檔位下兩者共用 Beta 儲存區，請勿讓舊版另存覆蓋唯一紀錄。另存原檔再升級，切勿清空網站資料。
- 仍需在實際手機及兩台電腦上驗證同網連線、音效及休眠恢復。其餘限制見驗收文件。
