// 演算法：每個操作都先算出全部步驟（快照），畫面只負責一步一步播放。
// 規則照資料結構課講義：最大堆積、BST 重複的鍵放右邊、Quicksort 樞紐取中間位置。
(function (root) {
  'use strict';

  // ================= 堆積（最大堆積，陣列存法） =================
  const parent = (i) => Math.floor((i - 1) / 2);

  function heapRecorder(a, n) {
    const st = { a: a.slice(), n: n, swaps: 0, steps: [] };
    st.snap = (msg, hi, extra) => {
      st.steps.push(Object.assign({ a: st.a.slice(), n: st.n, msg: msg, hi: hi || [], swaps: st.swaps }, extra || {}));
    };
    st.swap = (i, j) => {
      const t = st.a[i]; st.a[i] = st.a[j]; st.a[j] = t; st.swaps++;
    };
    return st;
  }

  // 講義 siftDown：跟「較大」的孩子比；不比孩子小（>=）就停。
  function siftDown(st, pos) {
    const a = st.a;
    while (pos < Math.floor(st.n / 2)) {
      const l = 2 * pos + 1;
      let j = l;
      if (l < st.n - 1) {
        if (a[l] < a[l + 1]) j = l + 1;
        st.snap(`${a[pos]} 的孩子是 ${a[l]} 和 ${a[l + 1]}，要跟較大的 ${a[j]} 比。`, [pos, l, l + 1], { focus: j });
      } else {
        st.snap(`${a[pos]} 只有左孩子 ${a[l]}。`, [pos, l], { focus: j });
      }
      if (a[pos] >= a[j]) {
        st.snap(`${a[pos]} 不比 ${a[j]} 小，停止往下沉。`, [pos]);
        return;
      }
      st.swap(pos, j);
      st.snap(`${a[pos]} 和 ${a[j]} 對調，${a[j]} 來到位置 ${j}。`, [pos, j]);
      pos = j;
    }
    st.snap(`${a[pos]} 到了葉節點（位置 ${pos}），停止往下沉。`, [pos]);
  }

  function heapRemoveMax(arr) {
    const st = heapRecorder(arr, arr.length);
    if (st.n === 0) {
      st.snap('堆積是空的，沒辦法 removeMax。', []);
      return { steps: st.steps, result: st.a, removed: null };
    }
    st.snap(`要取出最大值：根 ${st.a[0]}。`, [0]);
    const last = st.n - 1;
    if (last > 0) st.snap(`第 1 步：根 ${st.a[0]} 和最後一格 ${st.a[last]} 對調。`, [0, last]);
    st.swap(0, last);
    st.n--;
    const removed = st.a[last];
    st.snap(`堆積縮小一格，取出 ${removed}。`, last > 0 ? [0] : [], { out: last });
    if (st.n > 0) siftDown(st, 0);
    st.a.length = st.n;
    st.snap(`完成：取出 ${removed}，剩下 [${st.a.join(', ')}]，共對調 ${st.swaps} 次（含根和最後一格那一次）。`, [], { done: true });
    return { steps: st.steps, result: st.a.slice(), removed: removed };
  }

  function heapInsert(arr, x) {
    const st = heapRecorder(arr.concat([x]), arr.length + 1);
    let curr = st.n - 1;
    st.snap(`把 ${x} 放在最後一格（位置 ${curr}）。`, [curr]);
    while (curr !== 0) {
      const p = parent(curr);
      if (st.a[curr] > st.a[p]) {
        st.swap(curr, p);
        st.snap(`${x} 比父節點 ${st.a[curr]} 大，對調，往上浮。`, [curr, p]);
        curr = p;
      } else {
        st.snap(`${x} 不比父節點 ${st.a[p]} 大，停止往上浮。`, [curr, p]);
        break;
      }
    }
    if (curr === 0) st.snap(`${x} 到了根，停止。`, [0]);
    st.snap(`完成：[${st.a.join(', ')}]，共對調 ${st.swaps} 次。`, [], { done: true });
    return { steps: st.steps, result: st.a.slice() };
  }

  // buildHeap：從 n/2 − 1 往回，每個內部節點做 siftDown。
  function heapBuild(arr) {
    const st = heapRecorder(arr, arr.length);
    const start = Math.floor(st.n / 2) - 1;
    st.snap(start >= 0
      ? `buildHeap：從最後一個內部節點（位置 ${start}）往回，每個都做 siftDown。`
      : '元素不到 2 個，本來就是堆積。', []);
    for (let i = start; i >= 0; i--) {
      st.snap(`處理位置 ${i}（${st.a[i]}）。`, [i]);
      siftDown(st, i);
    }
    st.snap(`完成：[${st.a.join(', ')}]，共對調 ${st.swaps} 次。`, [], { done: true });
    return { steps: st.steps, result: st.a.slice() };
  }

  // ================= 二元搜尋樹 =================
  let nextId = 1;
  const newNode = (key) => ({ id: nextId++, key: key, left: null, right: null });
  const clone = (t) => (t ? { id: t.id, key: t.key, left: clone(t.left), right: clone(t.right) } : null);
  const height = (t) => (t ? 1 + Math.max(height(t.left), height(t.right)) : 0); // 空樹 0，只有根 1
  const size = (t) => (t ? 1 + size(t.left) + size(t.right) : 0);
  const inorder = (t, out) => { if (t) { inorder(t.left, out); out.push(t.key); inorder(t.right, out); } return out; };

  function bstRecorder(tree) {
    const st = { root: clone(tree), steps: [] };
    st.snap = (msg, hi, extra) => {
      st.steps.push(Object.assign({ tree: clone(st.root), msg: msg, hi: hi || [] }, extra || {}));
    };
    return st;
  }

  function bstInsert(tree, key) {
    const st = bstRecorder(tree);
    if (!st.root) {
      st.root = newNode(key);
      st.snap(`樹是空的，${key} 成為根。`, [st.root.id], { done: true });
      return { steps: st.steps, result: st.root };
    }
    let rt = st.root;
    for (;;) {
      if (key < rt.key) {
        st.snap(`${key} < ${rt.key}，往左走。`, [rt.id]);
        if (!rt.left) { rt.left = newNode(key); st.snap(`左邊是空的，${key} 放在 ${rt.key} 的左孩子。`, [rt.left.id], { done: true }); break; }
        rt = rt.left;
      } else {
        st.snap(key === rt.key
          ? `${key} 等於 ${rt.key}：重複的鍵放右邊，往右走。`
          : `${key} > ${rt.key}，往右走。`, [rt.id]);
        if (!rt.right) { rt.right = newNode(key); st.snap(`右邊是空的，${key} 放在 ${rt.key} 的右孩子。`, [rt.right.id], { done: true }); break; }
        rt = rt.right;
      }
    }
    return { steps: st.steps, result: st.root };
  }

  function bstRemove(tree, key) {
    const st = bstRecorder(tree);
    let par = null, side = null, rt = st.root;
    const link = (node) => {
      if (!par) st.root = node; else par[side] = node;
    };
    while (rt && key !== rt.key) {
      st.snap(key < rt.key ? `${key} < ${rt.key}，往左找。` : `${key} > ${rt.key}，往右找。`, [rt.id]);
      par = rt; side = key < rt.key ? 'left' : 'right';
      rt = rt[side];
    }
    if (!rt) {
      st.snap(`找不到 ${key}，樹不變。`, [], { done: true });
      return { steps: st.steps, result: st.root, found: false };
    }
    if (!rt.left && !rt.right) {
      st.snap(`找到 ${key}。情況一：它是葉節點，直接拿掉。`, [rt.id]);
      link(null);
    } else if (!rt.left || !rt.right) {
      const child = rt.left || rt.right;
      st.snap(`找到 ${key}。情況二：只有一個孩子 ${child.key}，讓它頂上來。`, [rt.id, child.id]);
      link(child);
    } else {
      st.snap(`找到 ${key}。情況三：有兩個孩子，要找右子樹最小的來替補。`, [rt.id]);
      let sp = rt, s = rt.right;
      st.snap(`先往右走到 ${s.key}。`, [rt.id, s.id]);
      while (s.left) {
        sp = s; s = s.left;
        st.snap(`再一路往左：${s.key}。`, [rt.id, s.id]);
      }
      st.snap(`${s.key} 沒有左孩子，它就是右子樹最小的。`, [rt.id, s.id]);
      rt.key = s.key;
      st.snap(`把 ${key} 換成 ${s.key}。現在樹裡暫時有兩個 ${s.key}。`, [rt.id, s.id]);
      if (sp === rt) sp.right = s.right; else sp.left = s.right;
      st.snap(s.right
        ? `拿掉原本的 ${s.key}（deleteMin），它的右孩子 ${s.right.key} 頂上來。`
        : `拿掉原本的 ${s.key}（deleteMin），它是葉節點。`, [rt.id].concat(s.right ? [s.right.id] : []));
    }
    st.snap(`完成：刪除 ${key}。高度 ${height(st.root)}，共 ${size(st.root)} 個節點。`, [], { done: true });
    return { steps: st.steps, result: st.root, found: true };
  }

  function bstFromKeys(keys) {
    let t = null;
    keys.forEach((k) => { t = bstInsert(t, k).result; });
    return t;
  }

  // ================= Quicksort（講義版本：樞紐取中間，比較次數照 Sorts.java 算） =================
  function quickSort(arr) {
    const a = arr.slice();
    const st = { compares: 0, swaps: 0, depth: 0, maxDepth: 0, steps: [], fixed: new Set() };
    const snap = (msg, extra) => {
      st.steps.push(Object.assign({
        a: a.slice(), msg: msg, compares: st.compares, swaps: st.swaps,
        depth: st.depth, fixed: Array.from(st.fixed),
      }, extra));
    };
    const swap = (i, j) => { const t = a[i]; a[i] = a[j]; a[j] = t; st.swaps++; };

    function partition(l, r, pivot, ctx) {
      let round = 0;
      do {
        round++;
        do { l++; st.compares++; } while (a[l] < pivot);
        while (r !== 0) {
          r--; st.compares++;
          if (a[r] <= pivot) break;
        }
        const crossed = l >= r;
        snap(crossed
          ? `第 ${round} 輪：l 停在 [${l}]=${a[l]}，r 停在 [${r}]=${a[r]}。已經交會，但程式還是先對調一次。`
          : `第 ${round} 輪：l 停在 [${l}]=${a[l]}（不小於 ${pivot}），r 停在 [${r}]=${a[r]}（不大於 ${pivot}），對調。`,
        Object.assign({ l: l, r: r, hi: [l, r] }, ctx));
        swap(l, r);
        snap(`對調後。`, Object.assign({ l: l, r: r, hi: [l, r] }, ctx));
      } while (l < r);
      swap(l, r);
      snap(`最後那次對調是多餘的，換回來。右半邊從 [${l}] 開始。`, Object.assign({ l: l, r: r, hi: [l, r] }, ctx));
      return l;
    }

    function qsort(i, j) {
      st.depth++;
      st.maxDepth = Math.max(st.maxDepth, st.depth);
      const p = Math.floor((i + j) / 2);
      const ctx = { i: i, j: j };
      snap(`qsort(${i}..${j})：樞紐取中間位置 [${p}] = ${a[p]}。`, Object.assign({ hi: [p], pivotAt: p }, ctx));
      swap(p, j);
      snap(`樞紐 ${a[j]} 先換到最後面 [${j}]。`, Object.assign({ hi: [p, j], pivotAt: j }, ctx));
      const pivot = a[j];
      const k = partition(i - 1, j, pivot, Object.assign({ pivotAt: j }, ctx));
      swap(k, j);
      st.fixed.add(k);
      snap(`樞紐 ${pivot} 放進 [${k}]，從此不用再動。左邊都不大於它，右邊都不小於它。`, Object.assign({ hi: [k] }, ctx));
      if (k - i > 1) qsort(i, k - 1); else for (let x = i; x < k; x++) st.fixed.add(x);
      if (j - k > 1) qsort(k + 1, j); else for (let x = k + 1; x <= j; x++) st.fixed.add(x);
      st.depth--;
    }

    if (a.length > 1) qsort(0, a.length - 1);
    for (let x = 0; x < a.length; x++) st.fixed.add(x);
    snap(`排序完成：共比較 ${st.compares} 次，對調 ${st.swaps} 次，遞迴最深 ${st.maxDepth} 層。`, { hi: [], done: true });
    return { steps: st.steps, result: a, compares: st.compares, swaps: st.swaps, maxDepth: st.maxDepth };
  }

  const api = {
    heapRemoveMax, heapInsert, heapBuild,
    bstInsert, bstRemove, bstFromKeys, height, size, inorder, clone,
    quickSort,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DS = api;
})(this);
