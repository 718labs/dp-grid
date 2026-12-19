'use strict';
/* DP Grid — dynamic-programming grid visualizer.
   Each problem builds a list of steps; a step is a full snapshot:
   { grid, current:[r,c]|null, sources:[[r,c]...], path:[[r,c]...], text, line }
   Step-back is therefore trivial and exact. */

const clone = g => g.map(row => row.slice());
const INF = '∞';

/* ---------------- problem builders (pure, testable) ---------------- */

function buildKnapsack(items, cap) {
  const n = items.length;
  const dp = Array.from({length: n + 1}, () => Array(cap + 1).fill(null));
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  for (let c = 0; c <= cap; c++) dp[0][c] = 0;
  snap([0, cap], [], `Base row: with <code>0</code> items, every capacity is worth <code>0</code>. <code>dp[0][c] = 0</code> for all c.`, 1);
  for (let i = 1; i <= n; i++) {
    const [w, v] = items[i - 1];
    for (let c = 0; c <= cap; c++) {
      const skip = dp[i - 1][c];
      if (w > c) {
        dp[i][c] = skip;
        snap([i, c], [[i - 1, c]],
          `<code>dp[${i}][${c}]</code>: item ${i} weighs ${w} — it doesn't fit in capacity ${c}. Only option: skip it, copy from above → <code>${skip}</code>.`, 4);
      } else {
        const take = v + dp[i - 1][c - w];
        dp[i][c] = Math.max(skip, take);
        snap([i, c], [[i - 1, c], [i - 1, c - w]],
          `<code>dp[${i}][${c}]</code>: item ${i} weighs ${w}, value ${v}. Skip it: <code>dp[${i - 1}][${c}] = ${skip}</code>. Take it: <code>${v} + dp[${i - 1}][${c - w}] = ${v} + ${dp[i - 1][c - w]} = ${take}</code>. ${take > skip ? 'Take wins' : take < skip ? 'Skip wins' : 'Tie — either works'} → <code>${dp[i][c]}</code>.`, 5);
      }
    }
  }
  // backtrack
  const chosen = []; const path = []; let c = cap;
  for (let i = n; i >= 1; i--) {
    path.push([i, c]);
    if (dp[i][c] !== dp[i - 1][c]) { chosen.push(i); c -= items[i - 1][0]; }
  }
  path.push([0, c]); chosen.reverse();
  const tw = chosen.reduce((s, i) => s + items[i - 1][0], 0);
  snap(null, [], `Backtrack from <code>dp[${n}][${cap}]</code>: whenever the value changes from the row above, that item was taken. Chosen: ${chosen.length ? chosen.map(i => `item ${i}`).join(', ') : 'nothing'} (total weight ${tw}/${cap}).`, 7, path);
  return {rows: n + 1, cols: cap + 1,
    rowLabels: ['0 items', ...items.map(([w, v], i) => `#${i + 1} w${w} v${v}`)],
    colLabels: Array.from({length: cap + 1}, (_, i) => String(i)),
    steps, answer: dp[n][cap],
    answerText: `Best value: <strong>${dp[n][cap]}</strong> — take ${chosen.length ? chosen.map(i => `item ${i} (w${items[i - 1][0]}, v${items[i - 1][1]})`).join(' + ') : 'no items'}, total weight ${tw} of ${cap}.`};
}

function buildEditDistance(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({length: n + 1}, () => Array(m + 1).fill(null));
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  snap([0, m], [], `Base row/column: turning "<code>${a}</code>" into "" costs ${n} deletions; "" into "<code>${b}</code>" costs ${m} insertions. <code>dp[i][0]=i</code>, <code>dp[0][j]=j</code>.`, 1);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const match = a[i - 1] === b[j - 1];
    const diag = dp[i - 1][j - 1] + (match ? 0 : 1);
    const del = dp[i - 1][j] + 1, ins = dp[i][j - 1] + 1;
    dp[i][j] = Math.min(diag, del, ins);
    const best = dp[i][j] === diag ? (match ? 'match — free' : 'substitute') : dp[i][j] === del ? 'delete' : 'insert';
    snap([i, j], [[i - 1, j - 1], [i - 1, j], [i, j - 1]],
      `<code>dp[${i}][${j}]</code>: "${a.slice(0, i)}" → "${b.slice(0, j)}". '${a[i - 1]}' vs '${b[j - 1]}' ${match ? 'match' : 'differ'}. Diagonal (${match ? 'match' : 'substitute'}): <code>${dp[i - 1][j - 1]}${match ? '' : ' + 1'} = ${diag}</code>. Delete: <code>${dp[i - 1][j]} + 1 = ${del}</code>. Insert: <code>${dp[i][j - 1]} + 1 = ${ins}</code>. Cheapest: ${best} → <code>${dp[i][j]}</code>.`, match ? 4 : 5);
  }
  const ops = []; const path = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    path.push([i, j]);
    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      ops.push(a[i - 1] === b[j - 1] ? `keep '${a[i - 1]}'` : `substitute '${a[i - 1]}'→'${b[j - 1]}'`); i--; j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) { ops.push(`delete '${a[i - 1]}'`); i--; }
    else { ops.push(`insert '${b[j - 1]}'`); j--; }
  }
  path.push([0, 0]); ops.reverse();
  snap(null, [], `Backtrack from <code>dp[${n}][${m}]</code> following the cheapest moves: ${ops.join(' · ')}.`, 8, path);
  return {rows: n + 1, cols: m + 1,
    rowLabels: ['∅', ...a.split('')], colLabels: ['∅', ...b.split('')],
    steps, answer: dp[n][m],
    answerText: `Edit distance "<code>${a}</code>" → "<code>${b}</code>": <strong>${dp[n][m]}</strong> edit${dp[n][m] === 1 ? '' : 's'} (${ops.filter(o => !o.startsWith('keep')).join(', ') || 'already identical'}).`};
}

function buildLCS(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({length: n + 1}, () => Array(m + 1).fill(null));
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  for (let i = 0; i <= n; i++) dp[i][0] = 0;
  for (let j = 0; j <= m; j++) dp[0][j] = 0;
  snap([0, m], [], `Base row/column: an empty string shares a subsequence of length <code>0</code> with anything.`, 1);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    if (a[i - 1] === b[j - 1]) {
      dp[i][j] = dp[i - 1][j - 1] + 1;
      snap([i, j], [[i - 1, j - 1]],
        `<code>dp[${i}][${j}]</code>: '${a[i - 1]}' = '${b[j - 1]}' — a match! Extend the diagonal: <code>dp[${i - 1}][${j - 1}] + 1 = ${dp[i - 1][j - 1]} + 1 = ${dp[i][j]}</code>.`, 4);
    } else {
      dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      snap([i, j], [[i - 1, j], [i, j - 1]],
        `<code>dp[${i}][${j}]</code>: '${a[i - 1]}' ≠ '${b[j - 1]}'. Carry the better of above (<code>${dp[i - 1][j]}</code>) and left (<code>${dp[i][j - 1]}</code>) → <code>${dp[i][j]}</code>.`, 6);
    }
  }
  const path = []; let sub = ''; let i = n, j = m;
  while (i > 0 && j > 0) {
    path.push([i, j]);
    if (a[i - 1] === b[j - 1]) { sub = a[i - 1] + sub; i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
  }
  path.push([i, j]);
  snap(null, [], `Backtrack from <code>dp[${n}][${m}]</code>: diagonal steps are matched characters. One longest common subsequence: "<code>${sub}</code>".`, 8, path);
  return {rows: n + 1, cols: m + 1,
    rowLabels: ['∅', ...a.split('')], colLabels: ['∅', ...b.split('')],
    steps, answer: dp[n][m],
    answerText: `LCS length: <strong>${dp[n][m]}</strong> — e.g. "<strong>${sub}</strong>" appears in both strings, in order.`};
}

function buildCoinChange(coins, amount) {
  const dp = [Array(amount + 1).fill(null)];
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  dp[0][0] = 0;
  snap([0, 0], [], `Base: amount <code>0</code> needs <code>0</code> coins. Every other amount starts unknown.`, 1);
  for (let x = 1; x <= amount; x++) {
    const options = coins.filter(c => c <= x && dp[0][x - c] !== INF && dp[0][x - c] !== null)
      .map(c => ({c, val: dp[0][x - c] + 1}));
    if (!options.length) {
      dp[0][x] = INF;
      snap([0, x], coins.filter(c => c <= x).map(c => [0, x - c]),
        `<code>dp[${x}]</code>: no coin leads here from a reachable amount → impossible (<code>∞</code>).`, 4);
    } else {
      const best = Math.min(...options.map(o => o.val));
      dp[0][x] = best;
      snap([0, x], options.map(o => [0, x - o.c]),
        `<code>dp[${x}]</code>: try each coin last — ${options.map(o => `coin ${o.c}: <code>dp[${x - o.c}] + 1 = ${dp[0][x - o.c]} + 1 = ${o.val}</code>`).join('; ')}. Minimum → <code>${best}</code>.`, 4);
    }
  }
  const used = []; const path = []; let x = amount;
  if (dp[0][amount] !== INF) {
    while (x > 0) {
      path.push([0, x]);
      const c = coins.find(c => c <= x && dp[0][x - c] !== INF && dp[0][x] === dp[0][x - c] + 1);
      used.push(c); x -= c;
    }
    path.push([0, 0]);
  }
  snap(null, [], dp[0][amount] === INF
    ? `Amount ${amount} can't be formed from coins [${coins.join(', ')}].`
    : `Backtrack from <code>dp[${amount}]</code>: ${used.join(' + ')} = ${amount} using ${used.length} coin${used.length === 1 ? '' : 's'}.`, 6, path);
  return {rows: 1, cols: amount + 1, rowLabels: ['coins'],
    colLabels: Array.from({length: amount + 1}, (_, i) => String(i)),
    steps, answer: dp[0][amount] === INF ? -1 : dp[0][amount],
    answerText: dp[0][amount] === INF
      ? `Amount <strong>${amount}</strong> is impossible with coins [${coins.join(', ')}].`
      : `Fewest coins for <strong>${amount}</strong>: <strong>${used.length}</strong> (${used.join(' + ')}).`};
}

function buildUniquePaths(rows, cols, obstacles) {
  const blocked = new Set(obstacles.map(([r, c]) => r + ',' + c));
  const dp = Array.from({length: rows}, () => Array(cols).fill(null));
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || [], obstacles});
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (blocked.has(r + ',' + c)) {
      dp[r][c] = '✕';
      snap([r, c], [], `<code>dp[${r}][${c}]</code>: obstacle — no path passes through here.`, 3);
    } else if (r === 0 && c === 0) {
      dp[r][c] = 1;
      snap([r, c], [], `Start: <code>dp[0][0] = 1</code> — one way to be at the beginning.`, 1);
    } else {
      const up = r > 0 && dp[r - 1][c] !== '✕' ? dp[r - 1][c] : 0;
      const left = c > 0 && dp[r][c - 1] !== '✕' ? dp[r][c - 1] : 0;
      dp[r][c] = up + left;
      const src = [];
      if (r > 0) src.push([r - 1, c]);
      if (c > 0) src.push([r, c - 1]);
      snap([r, c], src,
        `<code>dp[${r}][${c}]</code>: paths arriving from above (<code>${r > 0 ? dp[r - 1][c] : '—'}</code>) plus from the left (<code>${c > 0 ? dp[r][c - 1] : '—'}</code>) → <code>${dp[r][c]}</code>.`, 5);
    }
  }
  const path = []; let r = rows - 1, c = cols - 1;
  if (dp[r][c] !== '✕' && dp[r][c] > 0) {
    while (r > 0 || c > 0) {
      path.push([r, c]);
      if (r > 0 && dp[r - 1][c] !== '✕' && dp[r - 1][c] > 0) r--; else c--;
    }
    path.push([0, 0]);
  }
  snap(null, [], `Every cell counts the routes through it; the bottom-right cell is the total. One example route is highlighted.`, 6, path);
  const ans = dp[rows - 1][cols - 1] === '✕' ? 0 : dp[rows - 1][cols - 1];
  return {rows, cols,
    rowLabels: Array.from({length: rows}, (_, i) => String(i)),
    colLabels: Array.from({length: cols}, (_, i) => String(i)),
    steps, answer: ans, obstacles,
    answerText: `Unique paths (right/down only): <strong>${ans}</strong>.`};
}

function buildLIS(nums) {
  const n = nums.length;
  const dp = [Array(n).fill(null)];
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  for (let i = 0; i < n; i++) {
    const prev = [];
    for (let j = 0; j < i; j++) if (nums[j] < nums[i]) prev.push(j);
    dp[0][i] = prev.length ? Math.max(...prev.map(j => dp[0][j])) + 1 : 1;
    snap([0, i], prev.map(j => [0, j]),
      `<code>dp[${i}]</code> (value ${nums[i]}): ${prev.length
        ? `smaller values before it: ${prev.map(j => `${nums[j]} (dp=${dp[0][j]})`).join(', ')}. Best chain to extend: <code>${Math.max(...prev.map(j => dp[0][j]))} + 1 = ${dp[0][i]}</code>.`
        : `no smaller value before it, so the longest chain ending here is just itself → <code>1</code>.`}`, prev.length ? 4 : 2);
  }
  const best = Math.max(...dp[0]);
  let idx = dp[0].indexOf(best); const chain = [idx];
  for (let j = idx - 1; j >= 0; j--)
    if (nums[j] < nums[chain[0]] && dp[0][j] === dp[0][chain[0]] - 1) chain.unshift(j);
  snap(null, [], `The answer is the largest cell, <code>${best}</code>. Backtracking the chain: ${chain.map(i => nums[i]).join(' → ')}.`, 6, chain.map(i => [0, i]));
  return {rows: 1, cols: n, rowLabels: ['dp'],
    colLabels: nums.map(String), steps, answer: best,
    answerText: `Longest increasing subsequence: <strong>${best}</strong> — e.g. ${chain.map(i => nums[i]).join(' → ')}.`};
}

/* ---------------- problem definitions ---------------- */

const PROBLEMS = [
  { id: 'knapsack', name: '0/1 Knapsack',
    desc: 'Each item can be taken once or left behind. dp[i][c] = best value using some of the first i items within capacity c.',
    recurrence: 'dp[i][c] = max(dp[i−1][c],  value[i] + dp[i−1][c − weight[i]])',
    code: ['dp = zeros(n+1 × cap+1)        // base row: 0 items → 0',
           'for i in 1..n:',
           '  for c in 0..cap:',
           '    if weight[i] > c: dp[i][c] = dp[i-1][c]',
           '    else dp[i][c] = max(dp[i-1][c],',
           '                        value[i] + dp[i-1][c-weight[i]])',
           'answer = dp[n][cap]'],
    fields: [
      {key: 'items', label: 'Items (weight,value pairs)', def: '2,3  3,4  4,5  5,6', hint: 'Space-separated pairs, max 8 items.'},
      {key: 'cap', label: 'Capacity', def: '5', hint: '1–12.'}],
    parse(v) {
      const items = v.items.trim().split(/\s+/).map(p => p.split(',').map(Number));
      const cap = Number(v.cap);
      if (!items.length || items.length > 8 || items.some(([w, val]) => !(w >= 1 && w <= 12) || !(val >= 1 && val <= 99)))
        throw 'Items must be 1–8 pairs like "2,3" with weight 1–12.';
      if (!(cap >= 1 && cap <= 12)) throw 'Capacity must be 1–12.';
      return buildKnapsack(items, cap);
    },
    random() {
      const n = 3 + Math.floor(Math.random() * 3);
      const items = Array.from({length: n}, () => [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 9)]);
      return {items: items.map(p => p.join(',')).join('  '), cap: String(4 + Math.floor(Math.random() * 7))};
    } },
  { id: 'edit', name: 'Edit Distance',
    desc: 'Fewest insert/delete/substitute edits to turn one string into another. dp[i][j] = distance between the first i and first j characters.',
    recurrence: 'dp[i][j] = min(dp[i−1][j]+1, dp[i][j−1]+1, dp[i−1][j−1] + (a[i]≠b[j]))',
    code: ['dp[i][0] = i;  dp[0][j] = j    // base: delete / insert all',
           'for i in 1..n:',
           '  for j in 1..m:',
           '    if a[i] == b[j]: dp[i][j] = dp[i-1][j-1]',
           '    else dp[i][j] = 1 + min(dp[i-1][j],    // delete',
           '                            dp[i][j-1],    // insert',
           '                            dp[i-1][j-1])  // substitute',
           'answer = dp[n][m]'],
    fields: [
      {key: 'a', label: 'From', def: 'kitten', hint: 'Max 10 characters.'},
      {key: 'b', label: 'To', def: 'sitting', hint: 'Max 10 characters.'}],
    parse(v) {
      const a = v.a.trim(), b = v.b.trim();
      if (!a || !b || a.length > 10 || b.length > 10) throw 'Both strings need 1–10 characters.';
      return buildEditDistance(a, b);
    },
    random() {
      const words = [['flaw', 'lawn'], ['gumbo', 'gambol'], ['sunday', 'saturday'], ['intention', 'execution'], ['abc', 'yabd'], ['horse', 'ros']];
      const [a, b] = words[Math.floor(Math.random() * words.length)];
      return {a, b};
    } },
  { id: 'lcs', name: 'Longest Common Subsequence',
    desc: 'Longest sequence of characters appearing in both strings in the same order (not necessarily together). dp[i][j] = LCS of the first i and first j characters.',
    recurrence: 'a[i]=b[j] → dp[i−1][j−1]+1   else → max(dp[i−1][j], dp[i][j−1])',
    code: ['dp = zeros(n+1 × m+1)          // base row/col: 0',
           'for i in 1..n:',
           '  for j in 1..m:',
           '    if a[i] == b[j]:',
           '      dp[i][j] = dp[i-1][j-1] + 1',
           '    else:',
           '      dp[i][j] = max(dp[i-1][j], dp[i][j-1])',
           'answer = dp[n][m]'],
    fields: [
      {key: 'a', label: 'String A', def: 'ABCBDAB', hint: 'Max 10 characters.'},
      {key: 'b', label: 'String B', def: 'BDCABA', hint: 'Max 10 characters.'}],
    parse(v) {
      const a = v.a.trim(), b = v.b.trim();
      if (!a || !b || a.length > 10 || b.length > 10) throw 'Both strings need 1–10 characters.';
      return buildLCS(a, b);
    },
    random() {
      const alpha = 'ABCDE';
      const s = () => Array.from({length: 5 + Math.floor(Math.random() * 3)},
        () => alpha[Math.floor(Math.random() * alpha.length)]).join('');
      return {a: s(), b: s()};
    } },
  { id: 'coins', name: 'Coin Change',
    desc: 'Fewest coins that sum to the amount (unlimited coins). dp[x] = fewest coins for amount x; each cell looks back one coin at a time.',
    recurrence: 'dp[x] = 1 + min(dp[x − coin])  over all coins ≤ x',
    code: ['dp = [0, ∞, ∞, …]              // base: dp[0] = 0',
           'for x in 1..amount:',
           '  for coin in coins:',
           '    if coin <= x:',
           '      dp[x] = min(dp[x], dp[x-coin] + 1)',
           'answer = dp[amount]'],
    fields: [
      {key: 'coins', label: 'Coin denominations', def: '1, 3, 4', hint: 'Comma-separated, max 6 coins.'},
      {key: 'amount', label: 'Amount', def: '6', hint: '1–15.'}],
    parse(v) {
      const coins = v.coins.split(/[,\s]+/).filter(Boolean).map(Number);
      const amount = Number(v.amount);
      if (!coins.length || coins.length > 6 || coins.some(c => !(c >= 1 && c <= 15))) throw 'Coins must be 1–6 values, each 1–15.';
      if (!(amount >= 1 && amount <= 15)) throw 'Amount must be 1–15.';
      return buildCoinChange([...new Set(coins)].sort((x, y) => x - y), amount);
    },
    random() {
      const sets = [[1, 2, 5], [1, 3, 4], [2, 5, 10], [1, 5, 10, 25], [3, 7]];
      const coins = sets[Math.floor(Math.random() * sets.length)];
      return {coins: coins.join(', '), amount: String(5 + Math.floor(Math.random() * 10))};
    } },
  { id: 'paths', name: 'Unique Paths',
    desc: 'Count routes from top-left to bottom-right moving only right or down. dp[r][c] = paths arriving from above plus from the left. Click cells to toggle obstacles, then Apply.',
    recurrence: 'dp[r][c] = dp[r−1][c] + dp[r][c−1]',
    code: ['dp[0][0] = 1                   // base: the start',
           'for r in 0..rows-1:',
           '  for c in 0..cols-1:',
           '    if obstacle(r,c): dp[r][c] = 0',
           '    else dp[r][c] = dp[r-1][c] + dp[r][c-1]',
           'answer = dp[rows-1][cols-1]'],
    fields: [
      {key: 'rows', label: 'Rows', def: '3', hint: '1–8.'},
      {key: 'cols', label: 'Columns', def: '7', hint: '1–10.'}],
    parse(v, obstacles) {
      const rows = Number(v.rows), cols = Number(v.cols);
      if (!(rows >= 1 && rows <= 8)) throw 'Rows must be 1–8.';
      if (!(cols >= 1 && cols <= 10)) throw 'Columns must be 1–10.';
      const obs = (obstacles || []).filter(([r, c]) => r < rows && c < cols && !(r === 0 && c === 0) && !(r === rows - 1 && c === cols - 1));
      return buildUniquePaths(rows, cols, obs);
    },
    random() {
      return {rows: String(3 + Math.floor(Math.random() * 4)), cols: String(4 + Math.floor(Math.random() * 6))};
    } },
  { id: 'lis', name: 'Longest Increasing Subseq.',
    desc: 'dp[i] = length of the longest increasing subsequence ending exactly at element i. Each cell scans every smaller element before it.',
    recurrence: 'dp[i] = 1 + max(dp[j])  over j < i with nums[j] < nums[i]   (else 1)',
    code: ['dp = [1, 1, 1, …]              // base: itself alone',
           'for i in 0..n-1:',
           '  for j in 0..i-1:',
           '    if nums[j] < nums[i]:',
           '      dp[i] = max(dp[i], dp[j] + 1)',
           'answer = max(dp)'],
    fields: [
      {key: 'nums', label: 'Array', def: '10, 9, 2, 5, 3, 7, 101, 18', hint: 'Comma-separated, max 12 numbers.'}],
    parse(v) {
      const nums = v.nums.split(/[,\s]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.length > 12 || nums.some(x => !isFinite(x))) throw 'Enter 1–12 numbers.';
      return buildLIS(nums);
    },
    random() {
      const n = 6 + Math.floor(Math.random() * 5);
      return {nums: Array.from({length: n}, () => Math.floor(Math.random() * 30)).join(', ')};
    } },
];

/* ---------------- UI ---------------- */

if (typeof document !== 'undefined') {
  const $ = s => document.querySelector(s);
  let prob = PROBLEMS[0], built = null, stepIdx = 0, timer = null;
  let obstacles = [];

  const tabsEl = $('#tabs');
  PROBLEMS.forEach(p => {
    const b = document.createElement('button');
    b.className = 'tab'; b.textContent = p.name; b.dataset.id = p.id;
    b.onclick = () => selectProblem(p);
    tabsEl.appendChild(b);
  });

  function selectProblem(p) {
    prob = p; obstacles = [];
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.id === p.id));
    $('#prob-title').textContent = p.name;
    $('#prob-desc').textContent = p.desc;
    $('#prob-recurrence').textContent = p.recurrence;
    $('#code').innerHTML = p.code.map((l, i) =>
      `<span class="line" data-line="${i + 1}">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join('');
    $('#input-fields').innerHTML = p.fields.map(f => `
      <div class="field"><label for="in-${f.key}">${f.label}</label>
      <input id="in-${f.key}" value="${f.def.replace(/"/g, '&quot;')}" autocomplete="off">
      ${f.hint ? `<div class="hint">${f.hint}</div>` : ''}</div>`).join('');
    apply();
  }

  function readInputs() {
    const v = {};
    prob.fields.forEach(f => v[f.key] = $('#in-' + f.key).value);
    return v;
  }

  function apply() {
    stop();
    try {
      built = prob.parse(readInputs(), obstacles);
      $('#input-error').hidden = true;
    } catch (e) {
      $('#input-error').textContent = String(e);
      $('#input-error').hidden = false;
      return;
    }
    stepIdx = 0;
    render();
  }

  function render() {
    const step = built.steps[stepIdx];
    const grid = $('#grid');
    grid.style.gridTemplateColumns = `auto repeat(${built.cols}, minmax(40px, 1fr))`;
    const srcSet = new Set(step.sources.map(([r, c]) => r + ',' + c));
    const pathSet = new Set((step.path || []).map(([r, c]) => r + ',' + c));
    const obsSet = new Set((built.obstacles || []).map(([r, c]) => r + ',' + c));
    let html = '<div class="cell corner"></div>' +
      built.colLabels.map(l => `<div class="cell label">${l}</div>`).join('');
    for (let r = 0; r < built.rows; r++) {
      html += `<div class="cell label">${built.rowLabels[r]}</div>`;
      for (let c = 0; c < built.cols; c++) {
        const v = step.grid[r][c];
        const cls = ['cell'];
        if (v !== null) cls.push('filled');
        if (step.current && step.current[0] === r && step.current[1] === c) cls.push('current');
        else if (srcSet.has(r + ',' + c)) cls.push('source');
        if (pathSet.has(r + ',' + c)) cls.push('path');
        if (obsSet.has(r + ',' + c)) cls.push('obstacle');
        if (prob.id === 'paths') cls.push('clickable');
        html += `<div class="${cls.join(' ')}" data-r="${r}" data-c="${c}">${v === null ? '·' : v}</div>`;
      }
    }
    grid.innerHTML = html;
    if (prob.id === 'paths') {
      grid.querySelectorAll('.cell[data-r]').forEach(cell => {
        cell.onclick = () => {
          const r = +cell.dataset.r, c = +cell.dataset.c;
          const i = obstacles.findIndex(([or, oc]) => or === r && oc === c);
          if (i >= 0) obstacles.splice(i, 1); else obstacles.push([r, c]);
          apply();
        };
      });
    }
    $('#explain').innerHTML = step.text;
    $('#step-count').textContent = `step ${stepIdx + 1} / ${built.steps.length}`;
    $('#progress-bar').style.width = ((stepIdx + 1) / built.steps.length * 100) + '%';
    document.querySelectorAll('#code .line').forEach(l =>
      l.classList.toggle('active', +l.dataset.line === step.line));
    const done = stepIdx === built.steps.length - 1;
    $('#answer').hidden = !done;
    if (done) $('#answer').innerHTML = built.answerText;
    $('#btn-play').textContent = timer ? '⏸ Pause' : (done ? '↺ Replay' : '▶ Play');
  }

  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function play() {
    if (timer) { stop(); render(); return; }
    if (stepIdx >= built.steps.length - 1) stepIdx = 0;
    const delay = () => 1150 - Number($('#speed').value) * 105;
    const tick = () => {
      if (stepIdx >= built.steps.length - 1) { stop(); render(); return; }
      stepIdx++; render();
      timer = setTimeout(tick, delay());
    };
    timer = setTimeout(tick, delay());
    render();
  }
  function stepBy(d) {
    stop();
    stepIdx = Math.max(0, Math.min(built.steps.length - 1, stepIdx + d));
    render();
  }

  $('#btn-play').onclick = play;
  $('#btn-fwd').onclick = () => stepBy(1);
  $('#btn-back').onclick = () => stepBy(-1);
  $('#btn-reset').onclick = () => { stop(); stepIdx = 0; render(); };
  $('#btn-apply').onclick = apply;
  $('#btn-random').onclick = () => {
    const v = prob.random();
    prob.fields.forEach(f => { if (v[f.key] !== undefined) $('#in-' + f.key).value = v[f.key]; });
    if (prob.id === 'paths') {
      const rows = +v.rows, cols = +v.cols; obstacles = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
        if (!(r === 0 && c === 0) && !(r === rows - 1 && c === cols - 1) && Math.random() < 0.18)
          obstacles.push([r, c]);
    }
    apply();
  };
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); play(); }
    else if (e.key === 'ArrowRight') stepBy(1);
    else if (e.key === 'ArrowLeft') stepBy(-1);
  });

  selectProblem(PROBLEMS[0]);
}

if (typeof module !== 'undefined') {
  module.exports = {buildKnapsack, buildEditDistance, buildLCS, buildCoinChange, buildUniquePaths, buildLIS, PROBLEMS};
}
