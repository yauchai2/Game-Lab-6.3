# 13.0.0 可重現基準

來源 d427292，執行目錄為獨立工作區。建置原始碼檢查涵蓋 100 項前端相依。Chrome 及 WebKit 各驗證 1280×720 與 390×844 的打包版啟動流程。實際裝置和長時間遊玩另行驗收。

## 固定種子

300 局 smoke 在本機完成，253 勝。每組 75 局，依序為隨性 42、普通 64、熟練 73、高手 74。資料僅用於檢查此次工程變更是否改動模擬。不可與不同種子數量的批次直接比較。

## 舊套件

分別執行 citadel/package.json 的 test 清單。原始串接會在第一項失敗後停止。

| 狀態 | 驗證 |
|---|---|
| 通過 | city、expedition、route、menu、migration8、journey11 |
| 需跟進 | voyage 在第 3 區前按 P，未顯示 returnTrip |
| 需跟進 | pointer 找不到可右擊的 .deal |
| 需跟進 | adventure8 等候 #lock8 超時 |
| 需跟進 | journeys9 的 #school9 隱藏 |

這些結果來自改版前的遊戲提交。新介面要用實際可見的玩家操作驗證保留功能及相容性。不可只移除斷言。對照 [QA 任務](https://github.com/yauchai2/Game-Lab-6.3/issues/4)，正式版前需解決或紀錄替代測試與理由。
