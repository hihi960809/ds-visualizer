# 一步一步資料結構

照輔大資料結構課講義的規定，一步一步看堆積、二元搜尋樹和 Quicksort 怎麼運作。

- 堆積：buildHeap、insert、removeMax
- 二元搜尋樹：insert、remove（三種情況，用右子樹最小值替補；重複的鍵放右邊）
- Quicksort：樞紐取中間位置，逐輪顯示 l、r 停在哪裡，並計算比較次數

純 HTML、CSS、JavaScript，不需要安裝。測試：`node tests/test.js`（以講義範例為標準答案）。

本專案為 Web 基本原理與技術期末專題，使用 AI（Claude）輔助開發。
