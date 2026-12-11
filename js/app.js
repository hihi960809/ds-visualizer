(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';

  // ---------- 共用：讀數字 ----------
  function parseNums(text, max) {
    const parts = text.split(/[\s,，、]+/).filter(Boolean);
    if (parts.length === 0) return { error: '請輸入至少一個數字。' };
    if (parts.length > max) return { error: `最多 ${max} 個數字，畫面才放得下。` };
    const nums = [];
    for (const p of parts) {
      if (!/^-?\d+$/.test(p)) return { error: `「${p}」不是整數。` };
      const v = Number(p);
      if (v < -999 || v > 999) return { error: `${v} 超出範圍，請用 -999 到 999。` };
      nums.push(v);
    }
    return { nums };
  }
  function parseOne(text) {
    const r = parseNums(text, 1);
    if (r.error) return { error: r.error === '請輸入至少一個數字。' ? '請輸入一個數字。' : r.error.replace('最多 1 個數字，畫面才放得下。', '只能輸入一個數字。') };
    return { x: r.nums[0] };
  }
  function showError(id, msg) { $(id).textContent = msg || ''; }

  // ---------- 共用：播放器 ----------
  const players = {};
  function makePlayer(name, render, legend) {
    const box = document.querySelector(`.player[data-for="${name}"]`);
    box.innerHTML = `
      <p class="msg" aria-live="polite"></p>
      <div class="bar">
        <button data-act="first" aria-label="第一步">⏮</button>
        <button data-act="prev">← 上一步</button>
        <span class="count"></span>
        <button data-act="next">下一步 →</button>
        <button data-act="play" class="primary">▶ 播放</button>
        <select aria-label="播放速度">
          <option value="3500">慢</option><option value="2500" selected>中</option><option value="1500">快</option>
        </select>
      </div>
      <div class="legend">${legend}</div>`;
    const p = { steps: [], k: 0, timer: null };
    const msg = box.querySelector('.msg'), count = box.querySelector('.count');
    const playBtn = box.querySelector('[data-act="play"]'), speed = box.querySelector('select');
    p.show = () => {
      const s = p.steps[p.k];
      render(s);
      msg.textContent = s.msg;
      count.textContent = `${p.k + 1} / ${p.steps.length}`;
    };
    p.stop = () => { clearInterval(p.timer); p.timer = null; playBtn.textContent = '▶ 播放'; };
    p.go = (k) => { p.k = Math.max(0, Math.min(p.steps.length - 1, k)); p.show(); };
    p.toggle = () => {
      if (p.timer) { p.stop(); return; }
      if (p.k === p.steps.length - 1) p.go(0);
      playBtn.textContent = '⏸ 暫停';
      p.timer = setInterval(() => {
        if (p.k < p.steps.length - 1) p.go(p.k + 1); else p.stop();
      }, Number(speed.value));
    };
    p.load = (steps, autoplay) => { p.stop(); p.steps = steps; p.go(0); if (autoplay && steps.length > 1) p.toggle(); };
    speed.addEventListener('change', () => { if (p.timer) { p.stop(); p.toggle(); } });
    box.addEventListener('click', (e) => {
      const act = e.target.dataset.act;
      if (act === 'first') { p.stop(); p.go(0); }
      if (act === 'prev') { p.stop(); p.go(p.k - 1); }
      if (act === 'next') { p.stop(); p.go(p.k + 1); }
      if (act === 'play') p.toggle();
    });
    players[name] = p;
    return p;
  }

  // ---------- 共用：畫樹 ----------
  function drawTree(svg, nodes, edges, width, height) {
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    // 窄螢幕時不要縮到字看不清楚：最少 420px，超出就左右捲動
    svg.style.minWidth = (width > 680 ? Math.min(width, 900) : 420) + 'px';
    let html = '';
    for (const e of edges) {
      html += `<line class="edge${e.gone ? ' gone' : ''}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>`;
    }
    for (const n of nodes) {
      html += `<g class="node ${n.cls || ''}"><circle cx="${n.x}" cy="${n.y}" r="21"/><text x="${n.x}" y="${n.y}">${n.label}</text>`;
      if (n.idx !== undefined) html += `<text class="idx" x="${n.x}" y="${n.y + 36}">[${n.idx}]</text>`;
      html += '</g>';
    }
    svg.innerHTML = html;
  }
  function emptyTree(svg, text) {
    svg.setAttribute('viewBox', '0 0 680 120');
    svg.style.minWidth = '0';
    svg.innerHTML = `<text class="empty" x="340" y="64">${text}</text>`;
  }

  // ---------- 堆積 ----------
  let heapData = [];
  const HEAP_MAX = 15;
  const heapPlayer = makePlayer('heap', renderHeap,
    '<span class="l-hi">正在比較或對調</span><span class="l-off">已取出</span><span class="l-ok">完成</span>');

  function renderHeap(s) {
    const W = 680, levels = Math.max(1, Math.floor(Math.log2(Math.max(1, s.a.length))) + 1);
    if (s.a.length === 0) { emptyTree($('heap-svg'), '堆積是空的'); $('heap-array').innerHTML = ''; return; }
    const pos = (i) => {
      const d = Math.floor(Math.log2(i + 1)), k = i - (2 ** d - 1);
      return { x: (k + 0.5) * W / 2 ** d, y: 40 + d * 80 };
    };
    const nodes = [], edges = [];
    s.a.forEach((v, i) => {
      const p = pos(i), gone = i >= s.n;
      if (i > 0) { const q = pos(Math.floor((i - 1) / 2)); edges.push({ x1: q.x, y1: q.y, x2: p.x, y2: p.y, gone }); }
      nodes.push({ x: p.x, y: p.y, label: v, idx: i, cls: gone ? 'gone' : s.hi.includes(i) ? 'hi' : s.done ? 'ok' : '' });
    });
    drawTree($('heap-svg'), nodes, edges, W, 40 + (levels - 1) * 80 + 50);
    $('heap-array').innerHTML = s.a.map((v, i) => {
      const cls = i >= s.n ? 'gone' : s.hi.includes(i) ? 'hi' : s.done ? 'ok' : '';
      return `<div class="cell ${cls}"><div class="v">${v}</div><div class="i">[${i}]</div></div>`;
    }).join('');
  }
  function heapShow(msg) {
    heapPlayer.load([{ a: heapData.slice(), n: heapData.length, hi: [], msg }]);
  }
  $('heap-build').addEventListener('click', () => {
    const r = parseNums($('heap-input').value, HEAP_MAX);
    showError('heap-error', r.error); if (r.error) return;
    const out = DS.heapBuild(r.nums);
    heapData = out.result;
    heapPlayer.load(out.steps, true);
  });
  $('heap-insert').addEventListener('click', () => {
    const r = parseOne($('heap-x').value);
    if (!r.error && heapData.length >= HEAP_MAX) r.error = `堆積最多 ${HEAP_MAX} 個，先 removeMax 幾個。`;
    showError('heap-error', r.error); if (r.error) return;
    const out = DS.heapInsert(heapData, r.x);
    heapData = out.result;
    heapPlayer.load(out.steps, true);
  });
  $('heap-remove').addEventListener('click', () => {
    showError('heap-error', heapData.length ? '' : '堆積是空的，先 buildHeap 或 insert。');
    if (!heapData.length) return;
    const out = DS.heapRemoveMax(heapData);
    heapData = out.result;
    heapPlayer.load(out.steps, true);
  });
  $('heap-example').addEventListener('click', () => {
    showError('heap-error');
    heapData = [30, 18, 25, 3, 7, 9, 12];
    heapShow('講義 Ch05-C §8.4 的堆積 [30, 18, 25, 3, 7, 9, 12]。按 removeMax 看最大值怎麼取出。');
  });

  // ---------- 二元搜尋樹 ----------
  let bstData = null;
  const BST_MAX = 25;
  const bstPlayer = makePlayer('bst', renderBst,
    '<span class="l-hi">正在看的節點</span><span>重複的鍵放右邊</span>');

  function renderBst(s) {
    const t = s.tree;
    const n = DS.size(t), h = DS.height(t);
    $('bst-stats').textContent = n
      ? `${n} 個節點，高度 ${h}（空樹 0，只有根是 1）。中序：${DS.inorder(t, []).join(' ')}`
      : '空樹，高度 0。';
    if (!t) { emptyTree($('bst-svg'), '空樹'); return; }
    const W = Math.max(680, n * 52), H = 40 + (h - 1) * 75 + 40;
    const nodes = [], edges = [];
    let order = 0;
    (function walk(node, depth) {
      if (!node) return null;
      const L = walk(node.left, depth + 1);
      const me = { x: n === 1 ? W / 2 : 30 + order++ * (W - 60) / (n - 1), y: 40 + depth * 75 };
      const R = walk(node.right, depth + 1);
      if (L) edges.push({ x1: me.x, y1: me.y, x2: L.x, y2: L.y });
      if (R) edges.push({ x1: me.x, y1: me.y, x2: R.x, y2: R.y });
      nodes.push({ x: me.x, y: me.y, label: node.key, cls: s.hi.includes(node.id) ? 'hi' : '' });
      return me;
    })(t, 0);
    drawTree($('bst-svg'), nodes, edges, W, H);
  }
  function bstShow(msg) { bstPlayer.load([{ tree: DS.clone(bstData), hi: [], msg }]); }
  $('bst-build').addEventListener('click', () => {
    const r = parseNums($('bst-input').value, BST_MAX);
    showError('bst-error', r.error); if (r.error) return;
    bstData = DS.bstFromKeys(r.nums);
    bstShow(`依序插入 ${r.nums.join('、')}。可以再 insert 或 remove 一個鍵。`);
  });
  $('bst-insert').addEventListener('click', () => {
    const r = parseOne($('bst-x').value);
    if (!r.error && DS.size(bstData) >= BST_MAX) r.error = `樹最多 ${BST_MAX} 個節點，先刪掉一些。`;
    showError('bst-error', r.error); if (r.error) return;
    const out = DS.bstInsert(bstData, r.x);
    bstData = out.result;
    bstPlayer.load(out.steps, true);
  });
  $('bst-remove').addEventListener('click', () => {
    const r = parseOne($('bst-x').value);
    showError('bst-error', r.error); if (r.error) return;
    const out = DS.bstRemove(bstData, r.x);
    bstData = out.result;
    bstPlayer.load(out.steps, true);
  });

  // ---------- Quicksort ----------
  const QUICK_MAX = 16;
  const quickPlayer = makePlayer('quick', renderQuick,
    '<span class="l-hi">l、r 停下的位置</span><span class="l-ok">已經站定</span><span class="l-off">不在這次範圍</span>');

  function renderQuick(s) {
    $('quick-array').innerHTML = s.a.map((v, x) => {
      const fixed = s.fixed.includes(x);
      const inRange = s.i === undefined || (x >= s.i && x <= s.j);
      let cls = s.hi && s.hi.includes(x) ? 'hi' : fixed ? 'ok' : !inRange ? 'off' : '';
      if (s.pivotAt === x) cls += ' pivot';
      const marks = [];
      if (s.l === x) marks.push('l');
      if (s.r === x) marks.push('r');
      return `<div class="cell ${cls}"><div class="m">${marks.join(' ')}</div><div class="v">${v}</div><div class="i">[${x}]</div></div>`;
    }).join('');
    $('quick-stats').textContent = s.compares === undefined ? ''
      : `比較 ${s.compares} 次，對調 ${s.swaps} 次${s.depth ? `，目前遞迴第 ${s.depth} 層` : ''}`;
  }
  function quickIdle(nums, msg) {
    quickPlayer.load([{ a: nums, fixed: [], hi: [], msg }]);
  }
  $('quick-run').addEventListener('click', () => {
    const r = parseNums($('quick-input').value, QUICK_MAX);
    showError('quick-error', r.error); if (r.error) return;
    quickPlayer.load(DS.quickSort(r.nums).steps, true);
  });
  $('quick-random').addEventListener('click', () => {
    const nums = Array.from({ length: 10 }, () => 1 + Math.floor(Math.random() * 99));
    $('quick-input').value = nums.join(' ');
    showError('quick-error');
    quickIdle(nums, '隨機產生 10 個數字。按「開始排序」。');
  });
  ['heap-input', 'heap-x', 'bst-input', 'bst-x', 'quick-input'].forEach((id) => {
    $(id).addEventListener('input', () => showError(id.split('-')[0] + '-error'));
    $(id).addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const btn = { 'heap-input': 'heap-build', 'heap-x': 'heap-insert', 'bst-input': 'bst-build', 'bst-x': 'bst-insert', 'quick-input': 'quick-run' }[id];
      $(btn).click();
    });
  });

  // ---------- 分頁與鍵盤 ----------
  let active = 'heap';
  document.querySelectorAll('nav button').forEach((btn) => {
    btn.addEventListener('click', () => {
      active = btn.dataset.tab;
      document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-selected', b === btn));
      document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== active; });
      Object.values(players).forEach((p) => p.stop());
      history.replaceState(null, '', '#' + active);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const p = players[active];
    if (e.key === 'ArrowRight') { p.stop(); p.go(p.k + 1); }
    else if (e.key === 'ArrowLeft') { p.stop(); p.go(p.k - 1); }
    else if (e.key === ' ') { e.preventDefault(); p.toggle(); }
  });

  // ---------- 使用教學 ----------
  const help = $('help'), helpBtn = $('help-btn');
  function setHelp(open) {
    help.hidden = !open;
    helpBtn.setAttribute('aria-expanded', open);
    helpBtn.textContent = open ? '收起教學' : '使用教學';
    if (!open) { try { localStorage.setItem('ds-help-seen', '1'); } catch (e) { /* 無痕模式存不了，沒關係 */ } }
  }
  function syncTip() {
    document.querySelectorAll('.help .tip').forEach((t) => { t.hidden = t.dataset.tip !== active; });
  }
  helpBtn.addEventListener('click', () => setHelp(help.hidden));
  $('help-close').addEventListener('click', () => setHelp(false));
  document.querySelectorAll('nav button').forEach((btn) => btn.addEventListener('click', syncTip));
  document.querySelectorAll('[data-try]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.try;
      setHelp(false);
      if (t === 'heap') { $('heap-example').click(); $('heap-remove').click(); }
      if (t === 'bst') {
        $('bst-input').value = '37 24 42 7 32 40 42 2 35 120';
        $('bst-build').click();
        $('bst-x').value = '24';
        $('bst-remove').click();
      }
      if (t === 'quick') { $('quick-input').value = '72 6 57 88 60 42 83 73 48 85'; $('quick-run').click(); }
      document.querySelector(`.player[data-for="${t}"]`).scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  // ---------- 初始畫面 ----------
  heapData = [30, 18, 25, 3, 7, 9, 12];
  heapShow('講義 Ch05-C §8.4 的堆積 [30, 18, 25, 3, 7, 9, 12]。按 removeMax 看最大值怎麼取出。');
  bstData = DS.bstFromKeys([37, 24, 42, 7, 32, 40, 42, 2, 35, 120]);
  bstShow('講義課本圖 5.15 的樹。試試 remove 24：要刪的節點有兩個孩子，替補的 32 自己還有右孩子。');
  quickIdle([72, 6, 57, 88, 60, 42, 83, 73, 48, 85], '講義課本圖 7.14 的資料。按「開始排序」，正確答案是比較 35 次、遞迴最深 4 層。');
  const hash = location.hash.slice(1);
  if (players[hash]) document.querySelector(`nav button[data-tab="${hash}"]`).click();
  syncTip();
  let seen = false;
  try { seen = localStorage.getItem('ds-help-seen') === '1'; } catch (e) { /* 同上 */ }
  if (!seen) setHelp(true);   // 第一次來的人自動打開教學
})();
