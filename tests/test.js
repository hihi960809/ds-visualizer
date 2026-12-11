// 用講義裡的例子當標準答案。執行：node tests/test.js
const DS = require('../js/algorithms.js');
let fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fail++;
  console.log(`${ok ? '通過' : '失敗'}  ${name}${ok ? '' : `\n      得到 ${JSON.stringify(got)}\n      應為 ${JSON.stringify(want)}`}`);
}

// Ch05-C §8.4 HeapDemo 第二段
let h = [30, 18, 25, 3, 7, 9, 12];
const want = [[25, 18, 12, 3, 7, 9], [18, 9, 12, 3, 7], [12, 9, 7, 3]];
for (let t = 0; t < 3; t++) {
  const r = DS.heapRemoveMax(h);
  eq(`removeMax 第 ${t + 1} 次`, r.result, want[t]);
  eq(`removeMax 第 ${t + 1} 次對調次數`, r.steps[r.steps.length - 1].swaps, 2);
  h = r.result;
}
// Ch05-C §8.3 siftDown：左右子樹都是堆積，只有根放錯，buildHeap 結果應相同
eq('siftDown 課本圖 5.22', DS.heapBuild([1, 5, 7, 4, 2, 6, 3]).result, [7, 5, 6, 4, 2, 1, 3]);
eq('insert 往上浮', DS.heapInsert([30, 18, 25, 3, 7, 9], 40).result, [40, 18, 30, 3, 7, 9, 25]);
eq('removeMax 單一元素', DS.heapRemoveMax([5]).result, []);

// Ch07-B §4.3：72 6 57 88 60 42 83 73 48 85
const q = DS.quickSort([72, 6, 57, 88, 60, 42, 83, 73, 48, 85]);
eq('Quicksort 結果', q.result, [6, 42, 48, 57, 60, 72, 73, 83, 85, 88]);
eq('Quicksort 比較次數', q.compares, 35);
eq('Quicksort 遞迴最深', q.maxDepth, 4);
const placed = q.steps.find((s) => s.msg.startsWith('樞紐 60 放進'));
eq('第一次分割後', placed && placed.a, [48, 6, 57, 42, 60, 88, 83, 73, 72, 85]);
eq('Quicksort 重複值', DS.quickSort([3, 1, 3, 2, 3, 1]).result, [1, 1, 2, 3, 3, 3]);

// Ch05-B §9.4：課本圖 5.15
const keys = [37, 24, 42, 7, 32, 40, 42, 2, 35, 120];
const pre = (t) => (t ? [t.key].concat(pre(t.left), pre(t.right)) : []);
const t0 = DS.bstFromKeys(keys);
eq('BST 高度（空樹 0、根 1）', [DS.height(null), DS.height(t0)], [0, 4]);
eq('BST 中序', DS.inorder(t0, []), [2, 7, 24, 32, 35, 37, 40, 42, 42, 120]);
let t = DS.bstRemove(t0, 35).result;
eq('remove(35) 情況一', pre(t), [37, 24, 7, 2, 32, 42, 40, 42, 120]);
t = DS.bstRemove(t, 7).result;
eq('remove(7) 情況二', pre(t), [37, 24, 2, 32, 42, 40, 42, 120]);
t = DS.bstRemove(t, 37).result;
eq('remove(37) 情況三', pre(t), [40, 24, 2, 32, 42, 42, 120]);
eq('remove(24) 替補有右孩子', pre(DS.bstRemove(t0, 24).result), [37, 32, 7, 2, 35, 42, 40, 42, 120]);
eq('remove 找不到', pre(DS.bstRemove(t0, 99).result), pre(t0));
eq('原本的樹沒被改到', pre(t0), [37, 24, 7, 2, 32, 35, 42, 40, 42, 120]);

console.log(fail ? `\n${fail} 項失敗` : '\n全部通過');
process.exitCode = fail ? 1 : 0;
