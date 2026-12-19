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


function buildHouseRobber(nums) {
  const n = nums.length;
  const dp = [Array(n + 1).fill(null)];
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  dp[0][0] = 0;
  snap([0, 0], [], `Base: <code>dp[0] = 0</code> — no houses considered, nothing stolen. <code>dp[i]</code> will mean the best haul from the first <code>i</code> houses.`, 1);
  for (let i = 1; i <= n; i++) {
    const skip = dp[0][i - 1];
    const take = nums[i - 1] + (i >= 2 ? dp[0][i - 2] : 0);
    dp[0][i] = Math.max(skip, take);
    const src = [[0, i - 1]]; if (i >= 2) src.push([0, i - 2]);
    snap([0, i], src,
      `<code>dp[${i}]</code>: house ${i} holds ${nums[i - 1]}. Skip it: <code>dp[${i - 1}] = ${skip}</code>. Rob it: <code>${nums[i - 1]} + dp[${Math.max(i - 2, 0)}] = ${nums[i - 1]} + ${i >= 2 ? dp[0][i - 2] : 0} = ${take}</code> (house ${i - 1} must stay untouched). ${take > skip ? 'Robbing wins' : take < skip ? 'Skipping wins' : 'Tie — either works'} → <code>${dp[0][i]}</code>.`, 3);
  }
  const chosen = []; const path = []; let i = n;
  while (i > 0) {
    path.push([0, i]);
    if (dp[0][i] === dp[0][i - 1]) i--;
    else { chosen.push(i); i -= 2; }
  }
  path.push([0, 0]); chosen.reverse();
  snap(null, [], `Backtrack from <code>dp[${n}]</code>: where the value jumps, that house was robbed. Rob house${chosen.length === 1 ? '' : 's'} ${chosen.join(', ')} for ${chosen.map(h => nums[h - 1]).join(' + ')} = ${dp[0][n]}.`, 5, path);
  return {rows: 1, cols: n + 1, rowLabels: ['best'],
    colLabels: ['∅', ...nums.map((v, k) => `#${k + 1}: ${v}`)],
    steps, answer: dp[0][n],
    answerText: `Maximum haul: <strong>${dp[0][n]}</strong> — rob house${chosen.length === 1 ? '' : 's'} ${chosen.join(', ')} (${chosen.map(h => nums[h - 1]).join(' + ')}). No two are adjacent.`};
}

function buildMinPathSum(gridVals) {
  const rows = gridVals.length, cols = gridVals[0].length;
  const dp = Array.from({length: rows}, () => Array(cols).fill(null));
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cost = gridVals[r][c];
    if (r === 0 && c === 0) {
      dp[r][c] = cost;
      snap([r, c], [], `Start: <code>dp[0][0] = ${cost}</code> — you pay the first cell's cost just for standing on it.`, 1);
    } else {
      const up = r > 0 ? dp[r - 1][c] : null;
      const left = c > 0 ? dp[r][c - 1] : null;
      const best = Math.min(up === null ? Infinity : up, left === null ? Infinity : left);
      dp[r][c] = best + cost;
      const src = []; if (r > 0) src.push([r - 1, c]); if (c > 0) src.push([r, c - 1]);
      const via = up !== null && (left === null || up <= left) ? 'above' : 'the left';
      snap([r, c], src,
        `<code>dp[${r}][${c}]</code>: this cell costs ${cost}. Cheapest arrival: ${up !== null ? `from above <code>${up}</code>` : ''}${up !== null && left !== null ? ', ' : ''}${left !== null ? `from the left <code>${left}</code>` : ''}. Come from ${via}: <code>${best} + ${cost} = ${dp[r][c]}</code>.`, 4);
    }
  }
  const path = []; let r = rows - 1, c = cols - 1;
  while (r > 0 || c > 0) {
    path.push([r, c]);
    if (r > 0 && (c === 0 || dp[r - 1][c] <= dp[r][c - 1])) r--; else c--;
  }
  path.push([0, 0]); path.reverse();
  snap(null, [], `Backtrack from <code>dp[${rows - 1}][${cols - 1}]</code> always stepping to the cheaper predecessor. Path costs: ${path.map(([pr, pc]) => gridVals[pr][pc]).join(' + ')} = ${dp[rows - 1][cols - 1]}.`, 6, path);
  return {rows, cols,
    rowLabels: Array.from({length: rows}, (_, i) => 'r' + i),
    colLabels: Array.from({length: cols}, (_, i) => 'c' + i),
    steps, answer: dp[rows - 1][cols - 1], values: gridVals,
    answerText: `Minimum path sum: <strong>${dp[rows - 1][cols - 1]}</strong> via ${path.map(([pr, pc]) => `(${pr},${pc})`).join(' → ')}.`};
}

function buildWordBreak(s, dict) {
  const n = s.length, words = new Set(dict);
  const dp = [Array(n + 1).fill(null)];
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  dp[0][0] = '✓';
  snap([0, 0], [], `Base: <code>dp[0] = ✓</code> — the empty prefix is trivially segmented. <code>dp[i]</code> asks: can the first <code>i</code> characters "<code>${s.slice(0, 0)}…</code>" be split into dictionary words?`, 1);
  for (let i = 1; i <= n; i++) {
    const hits = [], misses = [];
    for (let j = 0; j < i; j++) {
      const w = s.slice(j, i);
      if (words.has(w)) (dp[0][j] === '✓' ? hits : misses).push(j);
    }
    dp[0][i] = hits.length ? '✓' : '✗';
    const src = [...hits, ...misses].map(j => [0, j]);
    let text;
    if (hits.length) {
      const j = hits[0];
      text = `<code>dp[${i}]</code> ("<code>${s.slice(0, i)}</code>"): "<code>${s.slice(j, i)}</code>" is a dictionary word and <code>dp[${j}]</code> is ✓, so the prefix up to ${j} segments and this word finishes it → <code>✓</code>.`;
    } else if (misses.length) {
      text = `<code>dp[${i}]</code> ("<code>${s.slice(0, i)}</code>"): ${misses.map(j => `"<code>${s.slice(j, i)}</code>" is a word but <code>dp[${j}]</code> is ✗`).join('; ')} — a word only helps if everything before it also segments → <code>✗</code>.`;
    } else {
      text = `<code>dp[${i}]</code> ("<code>${s.slice(0, i)}</code>"): no suffix ending here is a dictionary word → <code>✗</code>.`;
    }
    snap([0, i], src, text, 4);
  }
  const ok = dp[0][n] === '✓';
  const parts = []; const path = [];
  if (ok) {
    let i = n;
    while (i > 0) {
      path.push([0, i]);
      let j = i - 1;
      while (!(dp[0][j] === '✓' && words.has(s.slice(j, i)))) j--;
      parts.unshift(s.slice(j, i)); i = j;
    }
    path.push([0, 0]);
  }
  snap(null, [], ok
    ? `Backtrack from <code>dp[${n}]</code>: "<code>${s}</code>" = ${parts.map(w => `"<code>${w}</code>"`).join(' + ')}.`
    : `<code>dp[${n}]</code> is ✗ — every way of cutting "<code>${s}</code>" leaves a piece that isn't in the dictionary (or a prefix that can't segment).`, 6, path);
  return {rows: 1, cols: n + 1, rowLabels: ['breakable?'],
    colLabels: ['∅', ...s.split('')],
    steps, answer: ok,
    answerText: ok
      ? `"<code>${s}</code>" <strong>can</strong> be segmented: ${parts.map(w => `<strong>${w}</strong>`).join(' + ')}.`
      : `"<code>${s}</code>" <strong>cannot</strong> be segmented using [${dict.join(', ')}].`};
}

function buildDecodeWays(s) {
  const n = s.length;
  const dp = [Array(n + 1).fill(null)];
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  dp[0][0] = 1;
  snap([0, 0], [], `Base: <code>dp[0] = 1</code> — the empty string has exactly one (empty) decoding. <code>dp[i]</code> counts decodings of the first <code>i</code> digits.`, 1);
  for (let i = 1; i <= n; i++) {
    const one = s[i - 1], two = i >= 2 ? s.slice(i - 2, i) : null;
    const oneOk = one !== '0';
    const twoOk = two !== null && two[0] !== '0' && Number(two) <= 26;
    let total = 0; const src = []; const bits = [];
    if (oneOk) { total += dp[0][i - 1]; src.push([0, i - 1]); bits.push(`single digit '${one}' is a letter: <code>+ dp[${i - 1}] = ${dp[0][i - 1]}</code>`); }
    else bits.push(`single digit '0' is not a letter: <code>+ 0</code>`);
    if (two !== null) {
      if (twoOk) { total += dp[0][i - 2]; src.push([0, i - 2]); bits.push(`pair '${two}' is a letter (≤ 26): <code>+ dp[${i - 2}] = ${dp[0][i - 2]}</code>`); }
      else bits.push(`pair '${two}' ${two[0] === '0' ? 'starts with 0' : 'is over 26'}: <code>+ 0</code>`);
    }
    dp[0][i] = total;
    snap([0, i], src, `<code>dp[${i}]</code> ("<code>${s.slice(0, i)}</code>"): ${bits.join('; ')} → <code>${total}</code>.`, 4);
  }
  const path = [];
  if (dp[0][n] > 0) {
    let i = n;
    while (i > 0) {
      path.push([0, i]);
      if (s[i - 1] !== '0' && dp[0][i] >= dp[0][i - 1] && dp[0][i - 1] > 0) i -= 1;
      else i -= 2;
    }
    path.push([0, 0]);
  }
  snap(null, [], dp[0][n] === 0
    ? `"<code>${s}</code>" has <code>0</code> decodings — a zero ended up stranded where no letter can cover it.`
    : `"<code>${s}</code>" decodes in <code>${dp[0][n]}</code> way${dp[0][n] === 1 ? '' : 's'}. One route through the table is highlighted.`, 6, path);
  return {rows: 1, cols: n + 1, rowLabels: ['ways'],
    colLabels: ['∅', ...s.split('')],
    steps, answer: dp[0][n],
    answerText: `Decodings of "<code>${s}</code>": <strong>${dp[0][n]}</strong>.`};
}

function buildLPS(s) {
  const n = s.length;
  const dp = Array.from({length: n}, () => Array(n).fill(null));
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  for (let i = 0; i < n; i++) dp[i][i] = 1;
  snap([0, 0], [], `Base diagonal: every single character is a palindrome of length <code>1</code>. <code>dp[i][j]</code> = longest palindromic subsequence inside "<code>s[i..j]</code>". Cells below the diagonal are never used. We fill by increasing substring length, so every cell reads smaller intervals already computed.`, 1);
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len - 1 < n; i++) {
      const j = i + len - 1;
      if (s[i] === s[j]) {
        const inner = len === 2 ? 0 : dp[i + 1][j - 1];
        dp[i][j] = inner + 2;
        snap([i, j], len === 2 ? [] : [[i + 1, j - 1]],
          `<code>dp[${i}][${j}]</code> ("<code>${s.slice(i, j + 1)}</code>"): ends '${s[i]}' and '${s[j]}' match — wrap them around the best inside: <code>${inner} + 2 = ${dp[i][j]}</code>.`, 4);
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j - 1]);
        snap([i, j], [[i + 1, j], [i, j - 1]],
          `<code>dp[${i}][${j}]</code> ("<code>${s.slice(i, j + 1)}</code>"): ends '${s[i]}' ≠ '${s[j]}', so drop one end. Drop left: <code>dp[${i + 1}][${j}] = ${dp[i + 1][j]}</code>. Drop right: <code>dp[${i}][${j - 1}] = ${dp[i][j - 1]}</code>. Keep the better → <code>${dp[i][j]}</code>.`, 6);
      }
    }
  }
  // backtrack one palindrome
  const path = []; let left = '', right = '', mid = '';
  let i = 0, j = n - 1;
  while (i < j) {
    path.push([i, j]);
    if (s[i] === s[j]) { left += s[i]; right = s[j] + right; i++; j--; }
    else if (dp[i + 1][j] >= dp[i][j - 1]) i++;
    else j--;
  }
  if (i === j) { path.push([i, j]); mid = s[i]; }
  const pal = left + mid + right;
  snap(null, [], `Backtrack from <code>dp[0][${n - 1}]</code>: matched ends wrap inward. One longest palindromic subsequence: "<code>${pal}</code>" (length ${pal.length}).`, 8, path);
  return {rows: n, cols: n,
    rowLabels: s.split(''), colLabels: s.split(''),
    steps, answer: dp[0][n - 1],
    answerText: `Longest palindromic subsequence of "<code>${s}</code>": <strong>${dp[0][n - 1]}</strong> — e.g. "<strong>${pal}</strong>".`};
}

function buildPartition(nums) {
  const total = nums.reduce((a, b) => a + b, 0);
  const target = Math.floor(total / 2);
  const n = nums.length;
  const dp = Array.from({length: n + 1}, () => Array(target + 1).fill(null));
  const steps = [];
  const snap = (current, sources, text, line, path) =>
    steps.push({grid: clone(dp), current, sources: sources || [], text, line, path: path || []});
  for (let i = 0; i <= n; i++) dp[i][0] = '✓';
  snap([0, 0], [], `Total is ${total}, so each side must sum to <code>${target}</code>${total % 2 ? ' — but the total is odd, so an exact split is already impossible; we still fill the table to see how close subsets get' : ''}. <code>dp[i][t] = ✓</code> means some subset of the first <code>i</code> numbers sums to <code>t</code>. Column 0 is always ✓: the empty subset sums to 0.`, 1);
  for (let i = 1; i <= n; i++) {
    const v = nums[i - 1];
    for (let t = 1; t <= target; t++) {
      const skip = dp[i - 1][t] === '✓';
      const take = v <= t && dp[i - 1][t - v] === '✓';
      dp[i][t] = (skip || take) ? '✓' : '✗';
      const src = [[i - 1, t]]; if (v <= t) src.push([i - 1, t - v]);
      snap([i, t], src,
        `<code>dp[${i}][${t}]</code>: number ${i} is ${v}. Skip it: <code>dp[${i - 1}][${t}] = ${dp[i - 1][t]}</code>. ${v <= t ? `Take it: need ${t - v} from earlier numbers, <code>dp[${i - 1}][${t - v}] = ${dp[i - 1][t - v]}</code>.` : `It exceeds ${t}, so it can't be taken.`} → <code>${dp[i][t]}</code>.`, 4);
    }
  }
  const ok = total % 2 === 0 && dp[n][target] === '✓';
  const chosen = []; const path = [];
  if (ok) {
    let t = target;
    for (let i = n; i >= 1; i--) {
      path.push([i, t]);
      if (dp[i - 1][t] !== '✓') { chosen.push(nums[i - 1]); t -= nums[i - 1]; }
    }
    path.push([0, t]); chosen.reverse();
  }
  const rest = nums.slice();
  chosen.forEach(v => rest.splice(rest.indexOf(v), 1));
  snap(null, [], ok
    ? `Backtrack from <code>dp[${n}][${target}]</code>: subset [${chosen.join(', ')}] sums to ${target}, leaving [${rest.join(', ')}] — also ${target}.`
    : total % 2
      ? `Total ${total} is odd — two equal halves would each be ${total / 2}, not an integer sum of integers. No partition exists.`
      : `<code>dp[${n}][${target}]</code> is ✗ — no subset sums to exactly ${target}, so the array can't split evenly.`, 7, path);
  return {rows: n + 1, cols: target + 1,
    rowLabels: ['∅', ...nums.map((v, k) => `#${k + 1}: ${v}`)],
    colLabels: Array.from({length: target + 1}, (_, i) => String(i)),
    steps, answer: ok,
    answerText: ok
      ? `<strong>Yes</strong> — [${chosen.join(', ')}] and [${rest.join(', ')}] each sum to <strong>${target}</strong>.`
      : `<strong>No</strong> — [${nums.join(', ')}] (total ${total}) cannot be split into two equal-sum subsets.`};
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
  { id: 'robber', name: 'House Robber',
    desc: 'Rob houses for maximum money, but never two adjacent. dp[i] = best haul from the first i houses.',
    recurrence: 'dp[i] = max(dp[i−1],  nums[i] + dp[i−2])',
    code: ['dp[0] = 0                      // base: no houses',
           'for i in 1..n:',
           '  dp[i] = max(dp[i-1],         // skip house i',
           '              nums[i] + dp[i-2]) // rob it',
           'answer = dp[n]'],
    fields: [
      {key: 'nums', label: 'House amounts', def: '2, 7, 9, 3, 1', hint: 'Comma-separated, max 12 houses.'}],
    parse(v) {
      const nums = v.nums.split(/[,\s]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.length > 12 || nums.some(x => !(x >= 0 && x <= 99))) throw 'Enter 1–12 amounts, each 0–99.';
      return buildHouseRobber(nums);
    },
    random() {
      const n = 5 + Math.floor(Math.random() * 5);
      return {nums: Array.from({length: n}, () => 1 + Math.floor(Math.random() * 15)).join(', ')};
    } },
  { id: 'minpath', name: 'Minimum Path Sum',
    desc: 'Cheapest route from top-left to bottom-right moving only right or down; each cell adds its cost. Click a cell to cycle its cost 1→9, then it rebuilds.',
    recurrence: 'dp[r][c] = cost[r][c] + min(dp[r−1][c], dp[r][c−1])',
    code: ['dp[0][0] = cost[0][0]          // base: pay to stand',
           'for r in 0..rows-1:',
           '  for c in 0..cols-1:',
           '    dp[r][c] = cost[r][c] +',
           '               min(dp[r-1][c], dp[r][c-1])',
           'answer = dp[rows-1][cols-1]'],
    fields: [
      {key: 'rows', label: 'Rows', def: '3', hint: '1–6. Click cells to change costs.'},
      {key: 'cols', label: 'Columns', def: '3', hint: '1–8.'}],
    parse(v, state) {
      const rows = Number(v.rows), cols = Number(v.cols);
      if (!(rows >= 1 && rows <= 6)) throw 'Rows must be 1–6.';
      if (!(cols >= 1 && cols <= 8)) throw 'Columns must be 1–8.';
      const def = [[1,3,1],[1,5,1],[4,2,1]];
      const vals = Array.from({length: rows}, (_, r) =>
        Array.from({length: cols}, (_, c) =>
          (state && state[r] && state[r][c]) || (def[r] && def[r][c]) || 1 + ((r * 3 + c * 7) % 9)));
      return buildMinPathSum(vals);
    },
    random() {
      const rows = 3 + Math.floor(Math.random() * 3), cols = 3 + Math.floor(Math.random() * 4);
      return {rows: String(rows), cols: String(cols),
        _state: Array.from({length: rows}, () =>
          Array.from({length: cols}, () => 1 + Math.floor(Math.random() * 9)))};
    } },
  { id: 'wordbreak', name: 'Word Break',
    desc: 'Can the string be cut into dictionary words? dp[i] = whether the first i characters segment cleanly.',
    recurrence: 'dp[i] = any(dp[j] and s[j..i] in dictionary)  for j < i',
    code: ['dp[0] = true                   // base: empty prefix',
           'for i in 1..n:',
           '  for j in 0..i-1:',
           '    if dp[j] and s[j..i] in dict:',
           '      dp[i] = true',
           'answer = dp[n]'],
    fields: [
      {key: 's', label: 'String', def: 'leetcode', hint: 'Lowercase, max 12 characters.'},
      {key: 'dict', label: 'Dictionary', def: 'leet, code', hint: 'Comma-separated words.'}],
    parse(v) {
      const s = v.s.trim().toLowerCase();
      const dict = v.dict.split(/[,\s]+/).filter(Boolean).map(w => w.toLowerCase());
      if (!s || s.length > 12 || !/^[a-z]+$/.test(s)) throw 'String must be 1–12 lowercase letters.';
      if (!dict.length || dict.length > 10 || dict.some(w => !/^[a-z]+$/.test(w))) throw 'Dictionary needs 1–10 lowercase words.';
      return buildWordBreak(s, dict);
    },
    random() {
      const sets = [['applepenapple', 'apple, pen'], ['catsandog', 'cats, dog, sand, and, cat'],
        ['aaaaaaa', 'aaaa, aaa'], ['pineapple', 'pine, apple, pineapple'], ['cars', 'car, ca, rs']];
      const [s, dict] = sets[Math.floor(Math.random() * sets.length)];
      return {s, dict};
    } },
  { id: 'decode', name: 'Decode Ways',
    desc: 'Digits map to letters (1=A … 26=Z). Count the ways to decode the string; zeros are the trap.',
    recurrence: "dp[i] = (s[i]≠'0' ? dp[i−1] : 0) + (10≤s[i−1..i]≤26 ? dp[i−2] : 0)",
    code: ['dp[0] = 1                      // base: empty string',
           'for i in 1..n:',
           "  if s[i] != '0': dp[i] += dp[i-1]",
           '  if 10 <= s[i-1..i] <= 26:',
           '    dp[i] += dp[i-2]',
           'answer = dp[n]'],
    fields: [
      {key: 's', label: 'Digit string', def: '226', hint: 'Digits only, max 12.'}],
    parse(v) {
      const s = v.s.trim();
      if (!s || s.length > 12 || !/^[0-9]+$/.test(s)) throw 'Enter 1–12 digits.';
      return buildDecodeWays(s);
    },
    random() {
      const sets = ['12', '226', '06', '11106', '2101', '1201234', '27', '101'];
      return {s: sets[Math.floor(Math.random() * sets.length)]};
    } },
  { id: 'lps', name: 'Longest Palindromic Subseq.',
    desc: 'Longest subsequence that reads the same forwards and backwards. dp[i][j] covers the substring s[i..j]; fill by increasing length.',
    recurrence: 's[i]=s[j] → dp[i+1][j−1]+2   else → max(dp[i+1][j], dp[i][j−1])',
    code: ['dp[i][i] = 1                   // base: single chars',
           'for len in 2..n:',
           '  for i, j = i+len-1:',
           '    if s[i] == s[j]:',
           '      dp[i][j] = dp[i+1][j-1] + 2',
           '    else:',
           '      dp[i][j] = max(dp[i+1][j], dp[i][j-1])',
           'answer = dp[0][n-1]'],
    fields: [
      {key: 's', label: 'String', def: 'bbbab', hint: 'Max 10 characters.'}],
    parse(v) {
      const s = v.s.trim();
      if (!s || s.length > 10) throw 'String needs 1–10 characters.';
      return buildLPS(s);
    },
    random() {
      const sets = ['bbbab', 'cbbd', 'racecarx', 'agbdba', 'character', 'abca'];
      return {s: sets[Math.floor(Math.random() * sets.length)]};
    } },
  { id: 'partition', name: 'Partition Equal Subset',
    desc: 'Can the array split into two subsets with equal sums? That needs a subset summing to total/2 — a subset-sum grid.',
    recurrence: 'dp[i][t] = dp[i−1][t]  or  dp[i−1][t − nums[i]]',
    code: ['target = sum / 2               // odd sum → impossible',
           'dp[i][0] = true                // base: empty subset',
           'for i in 1..n:',
           '  for t in 1..target:',
           '    dp[i][t] = dp[i-1][t] or',
           '               dp[i-1][t-nums[i]]',
           'answer = dp[n][target]'],
    fields: [
      {key: 'nums', label: 'Array', def: '1, 5, 11, 5', hint: 'Max 8 numbers, total ≤ 40.'}],
    parse(v) {
      const nums = v.nums.split(/[,\s]+/).filter(Boolean).map(Number);
      if (!nums.length || nums.length > 8 || nums.some(x => !(x >= 1 && x <= 20))) throw 'Enter 1–8 numbers, each 1–20.';
      if (nums.reduce((a, b) => a + b, 0) > 40) throw 'Total must be ≤ 40 so the grid stays readable.';
      return buildPartition(nums);
    },
    random() {
      const sets = [[1,5,11,5], [1,2,3,5], [3,3,3,4,5], [2,2,3,5], [1,1,1,1], [4,4,4,4,4,4]];
      return {nums: sets[Math.floor(Math.random() * sets.length)].join(', ')};
    } },
];

/* ---------------- full problem statements ---------------- */
const STATEMENTS = {
  knapsack: {pattern: 'Knapsack family · 2D DP', level: 'Medium',
    body: 'You have a bag with a fixed weight capacity and a set of items, each with a weight and a value. Each item can be taken at most once — hence "0/1". Choose the subset of items that fits in the bag and maximizes total value, and return that maximum value.',
    example: 'Items (weight,value): (2,3), (3,4), (4,5), (5,6), capacity 5 → <strong>7</strong>. Take items 1 and 2 (weight 2+3=5, value 3+4=7); the single heaviest item only gives 6.',
    constraints: 'Visualizer: up to 8 items, capacity ≤ 12. Interview: n up to ~100, capacity up to ~10⁴ — the table is n × capacity, so this is pseudo-polynomial: fine when capacity is modest, a trap when it is 10⁹.',
    recognize: ['"Each item once" + a capacity/budget limit', 'Maximize value under a weight constraint', 'Greedy by value-density fails — that failure is the tell'],
    complexity: 'Time O(n · capacity), space O(n · capacity). Space-optimized: one row, iterating capacity backwards so each item is used once — O(capacity).'},
  edit: {pattern: 'String DP · 2D grid', level: 'Medium',
    body: 'Given two strings, find the minimum number of single-character edits — insert, delete, or substitute — needed to turn the first string into the second. This is the Levenshtein distance behind spell-checkers and diff tools.',
    example: '"kitten" → "sitting" = <strong>3</strong>: substitute k→s, substitute e→i, insert g. No two-edit sequence works.',
    constraints: 'Visualizer: strings up to 10 chars. Interview: lengths up to ~500 each; O(n·m) table is expected.',
    recognize: ['Two strings, minimum operations to convert one to the other', 'Each character: match, replace, insert, or delete', 'The answer for prefixes builds the answer for longer prefixes'],
    complexity: 'Time O(n · m), space O(n · m). Space-optimized: keep two rows — O(m) — but then you lose the ability to reconstruct the edits.'},
  lcs: {pattern: 'String DP · 2D grid', level: 'Medium',
    body: 'Given two strings, find the length of the longest subsequence common to both. A subsequence keeps the relative order of characters but may skip any of them — it does not need to be contiguous (that would be a substring, a different problem).',
    example: '"ABCBDAB" and "BDCABA" → <strong>4</strong>, e.g. "BCBA" appears in order in both. No common subsequence of length 5 exists.',
    constraints: 'Visualizer: strings up to 10 chars. Interview: lengths up to ~1000; O(n·m) expected, and mention the O(m) row optimization.',
    recognize: ['Two sequences, "longest common" anything', 'Order matters, contiguity does not', 'Match extends the diagonal; mismatch carries the better neighbor'],
    complexity: 'Time O(n · m), space O(n · m). Space-optimized: two rows, O(m); reconstructing the actual subsequence needs the full table or Hirschberg\'s algorithm.'},
  coins: {pattern: 'Unbounded knapsack · 1D DP', level: 'Medium',
    body: 'Given coin denominations and a target amount, return the fewest coins that sum to the amount, using each denomination as many times as you like. If the amount cannot be formed, return −1. Greedy (largest coin first) is not correct in general.',
    example: 'Coins [1, 3, 4], amount 6 → <strong>2</strong> (3 + 3). Greedy takes 4 + 1 + 1 = 3 coins — that counterexample is why this is a DP problem.',
    constraints: 'Visualizer: amount ≤ 15, up to 6 denominations. Interview: amount up to ~10⁴, denominations up to ~12.',
    recognize: ['"Fewest coins / minimum pieces to reach a target"', 'Unlimited reuse of each item (unbounded)', 'Greedy fails on a small counterexample you can construct'],
    complexity: 'Time O(amount · coins), space O(amount). Already 1D — no further optimization needed; BFS on amounts is an equivalent view.'},
  paths: {pattern: '2D grid DP · counting', level: 'Easy',
    body: 'A robot sits at the top-left of a grid and can move only right or down. Count the distinct paths to the bottom-right corner. Some cells may be blocked by obstacles, which no path may pass through.',
    example: 'A 3 × 7 empty grid → <strong>28</strong> paths. Every cell\'s count is the sum of the counts above and to its left, so the numbers grow like Pascal\'s triangle.',
    constraints: 'Visualizer: up to 8 × 10, click cells to toggle obstacles. Interview: grid up to ~100 × 100; watch for counts overflowing 32-bit ints.',
    recognize: ['Grid, moves restricted to right/down', '"How many ways" = counting DP, sum of predecessors', 'Obstacles just zero out a cell'],
    complexity: 'Time O(rows · cols), space O(rows · cols). Space-optimized: one row updated left-to-right — O(cols). Combinatorics (choose) solves the obstacle-free case in O(1) space.'},
  lis: {pattern: '1D DP · subsequence', level: 'Medium',
    body: 'Given an array of numbers, find the length of the longest strictly increasing subsequence — elements in their original order, not necessarily adjacent, each larger than the previous.',
    example: '[10, 9, 2, 5, 3, 7, 101, 18] → <strong>4</strong>, e.g. 2 → 3 → 7 → 101. Starting at 10 or 9 strands you at length 2.',
    constraints: 'Visualizer: up to 12 numbers. Interview: n up to ~2500 for the O(n²) DP; strong candidates then give the O(n log n) patience-sorting version.',
    recognize: ['"Longest subsequence" with an ordering condition', 'dp[i] = best chain ending exactly at i', 'Each element asks: what is the best chain I can extend?'],
    complexity: 'Time O(n²), space O(n) for the table version shown. Optimized: binary search over pile tops gives O(n log n) time, O(n) space — but reconstructing the subsequence takes extra bookkeeping.'},
  robber: {pattern: '1D decision DP', level: 'Easy',
    body: 'Houses in a row each contain some money. You may rob any subset, but robbing two adjacent houses triggers the alarm. Return the maximum amount you can take. The whole problem is one repeated decision: at each house, rob it or skip it.',
    example: '[2, 7, 9, 3, 1] → <strong>12</strong>: rob houses 1, 3, 5 (2 + 9 + 1). Robbing the 7 blocks both the 2 and the 9 and loses.',
    constraints: 'Visualizer: up to 12 houses. Interview: n up to ~100 (or 10⁵ — the O(n) DP handles either).',
    recognize: ['Linear sequence, take-or-skip with an adjacency penalty', 'dp[i] depends only on dp[i−1] and dp[i−2]', 'Fibonacci-shaped recurrence with weights'],
    complexity: 'Time O(n), space O(n) for the table. Space-optimized: two variables — O(1) — since each step reads only the previous two.'},
  minpath: {pattern: '2D grid DP · optimization', level: 'Medium',
    body: 'Given a grid of non-negative costs, find a path from the top-left to the bottom-right moving only right or down that minimizes the sum of the cells visited, including both endpoints. Unlike Unique Paths, which counts routes, this one optimizes over them.',
    example: 'Grid [[1,3,1],[1,5,1],[4,2,1]] → <strong>7</strong> via 1 → 3 → 1 → 1 → 1 across the top and down the right edge, dodging the 5.',
    constraints: 'Visualizer: up to 6 × 8, click a cell to cycle its cost. Interview: grid up to ~200 × 200.',
    recognize: ['Grid + right/down moves + minimum/maximum cost', 'dp[cell] = own cost + best predecessor', 'Same skeleton as Unique Paths — swap sum-of-counts for min-plus-cost'],
    complexity: 'Time O(rows · cols), space O(rows · cols). Space-optimized: one row, O(cols), updating in place left-to-right.'},
  wordbreak: {pattern: 'String DP · 1D boolean', level: 'Medium',
    body: 'Given a string and a dictionary of words, determine whether the string can be segmented into a sequence of one or more dictionary words. Words may be reused. Return true or false (a follow-up variant asks for all segmentations).',
    example: '"leetcode" with [leet, code] → <strong>true</strong> ("leet" + "code"). But "catsandog" with [cats, dog, sand, and, cat] → <strong>false</strong>: every cut strands an "og" or similar.',
    constraints: 'Visualizer: string ≤ 12 chars, dictionary ≤ 10 words. Interview: string up to ~300, dictionary up to ~1000 words; cap word length to prune.',
    recognize: ['"Can this string be segmented / partitioned into valid pieces?"', 'dp[i] = prefix of length i is valid; check every last cut', 'Boolean reachability DP, like subset-sum on a string'],
    complexity: 'Time O(n²) substring checks (O(n · maxWordLen) with pruning), space O(n). Already 1D.'},
  decode: {pattern: '1D decision DP · counting', level: 'Medium',
    body: 'Letters are encoded as numbers: A=1, B=2, …, Z=26. Given a string of digits, count how many ways it can be decoded back into letters. The catch is zero: it is not a letter by itself and only works as the second digit of 10 or 20.',
    example: '"226" → <strong>3</strong>: 2-2-6 (BBF), 22-6 (VF), 2-26 (BZ). And "06" → <strong>0</strong>: no letter starts with 0.',
    constraints: 'Visualizer: up to 12 digits. Interview: length up to ~100; counts can overflow — some versions ask for the count modulo 10⁹+7.',
    recognize: ['Count decodings/segmentations of a sequence', 'Each position: take 1 digit or 2, with validity rules', 'House Robber / climbing-stairs skeleton with guards'],
    complexity: 'Time O(n), space O(n) for the table. Space-optimized: two variables, O(1), reading only dp[i−1] and dp[i−2].'},
  lps: {pattern: 'Interval DP', level: 'Medium',
    body: 'Given a string, find the length of the longest palindromic subsequence — characters in order, not necessarily contiguous, reading the same forwards and backwards. The state is an interval: dp[i][j] answers the question for the substring s[i..j], so the table fills by increasing interval length, not row by row.',
    example: '"bbbab" → <strong>4</strong>: "bbbb" (skip the a). The full string is not a palindrome, but dropping one character fixes it.',
    constraints: 'Visualizer: up to 10 chars. Interview: length up to ~1000; O(n²) table expected. Equivalent trick: LPS(s) = LCS(s, reverse(s)).',
    recognize: ['Palindrome + subsequence (not substring)', 'State is a range [i, j]; ends either match and wrap, or one end drops', 'Fill order by length — the interval-DP signature'],
    complexity: 'Time O(n²), space O(n²). Space-optimized: one row updated carefully with a saved diagonal — O(n) — fiddly enough that interviewers usually accept the table.'},
  partition: {pattern: 'Knapsack family · subset-sum', level: 'Medium',
    body: 'Given an array of positive integers, determine whether it can be split into two subsets with equal sums. Every element goes to exactly one side. The reduction is the insight: an equal split exists exactly when some subset sums to half the total.',
    example: '[1, 5, 11, 5] → <strong>true</strong>: [11] and [1, 5, 5] both sum to 11. [1, 2, 3, 5] → <strong>false</strong>: total 11 is odd, so no split is even arithmetically possible.',
    constraints: 'Visualizer: up to 8 numbers, total ≤ 40. Interview: n up to ~200, each value up to ~100; pseudo-polynomial in the total sum.',
    recognize: ['"Split into two equal halves" → subset-sum to total/2', 'Boolean knapsack: reachable sums, each number once', 'Odd total is an instant no — say it before coding'],
    complexity: 'Time O(n · total/2), space O(n · total/2). Space-optimized: one boolean row iterated backwards — O(total/2) — or a bitset shift for the slick O(n · total/wordsize) version.'},
};


/* ---------------- teaching layer data ---------------- */

/* Recurrence split into terms; winRules pick the term(s) that won,
   keyed off the step narration the builders already produce. */
const REC_TERMS = {
  knapsack: {terms: ['dp[i][c] = max(', 'dp[i−1][c]', ', ', 'value[i] + dp[i−1][c − weight[i]]', ')'],
    rules: [[/Take wins/, [3]], [/Skip wins|doesn't fit/, [1]], [/Tie/, [1, 3]]]},
  edit: {terms: ['dp[i][j] = min(', 'dp[i−1][j]+1', ', ', 'dp[i][j−1]+1', ', ', 'dp[i−1][j−1] + (a[i]≠b[j])', ')'],
    rules: [[/Cheapest: delete/, [1]], [/Cheapest: insert/, [3]], [/Cheapest: (match|substitute)/, [5]]]},
  lcs: {terms: ['a[i]=b[j] → ', 'dp[i−1][j−1]+1', '   else → max(', 'dp[i−1][j]', ', ', 'dp[i][j−1]', ')'],
    rules: [[/a match/, [1]], [/Carry the better/, [3, 5]]]},
  coins: {terms: ['dp[x] = 1 + ', 'min(dp[x − coin])', '  over all coins ≤ x'],
    rules: [[/dp\[/, [1]]]},
  paths: {terms: ['dp[r][c] = ', 'dp[r−1][c]', ' + ', 'dp[r][c−1]'],
    rules: [[/dp\[/, [1, 3]]]},
  lis: {terms: ['dp[i] = 1 + ', 'max(dp[j])', '  over j < i with nums[j] < nums[i]   (else 1)'],
    rules: [[/dp\[/, [1]]]},
  robber: {terms: ['dp[i] = max(', 'dp[i−1]', ',  ', 'nums[i] + dp[i−2]', ')'],
    rules: [[/Robbing wins/, [3]], [/Skipping wins/, [1]], [/Tie/, [1, 3]]]},
  minpath: {terms: ['dp[r][c] = cost[r][c] + min(', 'dp[r−1][c]', ', ', 'dp[r][c−1]', ')'],
    rules: [[/Come from above/, [1]], [/Come from the left/, [3]], [/Come from/, [1, 3]]]},
  wordbreak: {terms: ['dp[i] = ', 'any(dp[j] and s[j..i] in dictionary)', '  for j < i'],
    rules: [[/dp\[/, [1]]]},
  decode: {terms: ['dp[i] = ', "(s[i]≠'0' ? dp[i−1] : 0)", ' + ', '(10≤s[i−1..i]≤26 ? dp[i−2] : 0)'],
    rules: [[/dp\[/, [1, 3]]]},
  lps: {terms: ['s[i]=s[j] → ', 'dp[i+1][j−1]+2', '   else → max(', 'dp[i+1][j]', ', ', 'dp[i][j−1]', ')'],
    rules: [[/ends match|wrap/, [1]], [/drop one end/, [3, 5]]]},
  partition: {terms: ['dp[i][t] = ', 'dp[i−1][t]', '  or  ', 'dp[i−1][t − nums[i]]'],
    rules: [[/dp\[/, [1, 3]]]},
};

/* What the current cell means, in words. r/c are grid coordinates. */
const STATE_MEANING = {
  knapsack: (r, c) => `dp[${r}][${c}] means: best value using some of the first ${r} item${r === 1 ? '' : 's'} within capacity ${c}.`,
  edit: (r, c) => `dp[${r}][${c}] means: fewest edits turning the first ${r} characters into the first ${c}.`,
  lcs: (r, c) => `dp[${r}][${c}] means: LCS length of the first ${r} and first ${c} characters.`,
  coins: (r, c) => `dp[${c}] means: fewest coins that sum to exactly ${c}.`,
  paths: (r, c) => `dp[${r}][${c}] means: number of right/down routes from the start to row ${r}, column ${c}.`,
  lis: (r, c) => `dp[${c}] means: length of the longest increasing subsequence ending exactly at element ${c}.`,
  robber: (r, c) => `dp[${c}] means: best haul from the first ${c} house${c === 1 ? '' : 's'}.`,
  minpath: (r, c) => `dp[${r}][${c}] means: cheapest route cost from the start to row ${r}, column ${c}, including that cell.`,
  wordbreak: (r, c) => `dp[${c}] means: whether the first ${c} character${c === 1 ? '' : 's'} split cleanly into dictionary words.`,
  decode: (r, c) => `dp[${c}] means: number of ways to decode the first ${c} digit${c === 1 ? '' : 's'}.`,
  lps: (r, c) => `dp[${r}][${c}] means: longest palindromic subsequence inside s[${r}..${c}].`,
  partition: (r, c) => `dp[${r}][${c}] means: whether some subset of the first ${r} number${r === 1 ? '' : 's'} sums to ${c}.`,
};

const STAGE_NOTES = {
  recursion: 'Stage 1: plain recursion. Correct, but it recomputes the same states over and over — exponential time.',
  memo: 'Stage 2: same recursion, plus a cache. Each state is solved once, so time drops to one visit per cell.',
  table: 'Stage 3: fill the table in dependency order. No recursion, no cache lookups — this is the grid above, as loops.',
};


/* ---------------- UI ---------------- */

if (typeof document !== 'undefined') {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let prob = PROBLEMS[0], built = null, stepIdx = 0, timer = null;
  let obstacles = [], gridState = null;
  let stage = 'table', lang = 'js';
  let predictOn = false, predictScore = {right: 0, asked: 0}, predictAnswered = null;

  /* family-grouped tabs */
  const tabsEl = $('#tabs');
  FAMILIES.forEach(fam => {
    const group = document.createElement('div');
    group.className = 'family-group';
    const label = document.createElement('span');
    label.className = 'family-label';
    label.textContent = fam.name;
    group.appendChild(label);
    fam.problems.forEach(id => {
      const p = PROBLEMS.find(x => x.id === id);
      const b = document.createElement('button');
      b.className = 'tab'; b.textContent = p.name; b.dataset.id = p.id;
      b.onclick = () => selectProblem(p);
      group.appendChild(b);
    });
    tabsEl.appendChild(group);
  });

  function familyOf(id) { return FAMILIES.find(f => f.problems.includes(id)); }

  function renderFamily() {
    const fam = familyOf(prob.id);
    $('#family-name').textContent = fam.name + ' family';
    $('#family-intro').textContent = fam.intro;
    $('#family-recognize').innerHTML = fam.recognize.map(([w, m]) =>
      `<li><span class="wording">${esc(w)}</span> → ${esc(m)}</li>`).join('');
    $('#lang-note').textContent = LANG_NOTE;
  }

  function renderRecurrence(step) {
    const rec = REC_TERMS[prob.id];
    let win = [];
    if (step && step.current) {
      for (const [re, terms] of rec.rules)
        if (re.test(step.text)) { win = terms; break; }
    }
    $('#prob-recurrence').innerHTML = rec.terms.map((t, i) =>
      `<span class="term${win.includes(i) ? ' win' : ''}">${esc(t)}</span>`).join('');
  }

  function renderCode(step) {
    const entry = CODE[prob.id];
    const src = entry[stage][lang];
    let active = -1;
    if (step) {
      if (stage === 'table') active = entry.lineMap[step.line] ?? -1;
      else active = entry.core[stage];
    }
    const codeEl = $('#code');
    codeEl.innerHTML = src.split('\n').map((l, i) =>
      `<span class="line${i === active ? ' active' : ''}" data-line="${i}">${esc(l) || ' '}</span>`).join('');
    $('#code-note').textContent = STAGE_NOTES[stage];
    document.querySelectorAll('.stage-toggle').forEach(b =>
      b.classList.toggle('active', b.dataset.stage === stage));
    document.querySelectorAll('.lang-toggle').forEach(b =>
      b.classList.toggle('active', b.dataset.lang === lang));
    const act = codeEl.querySelector('.line.active');
    if (act) codeEl.scrollTop = Math.max(0,
      act.offsetTop - codeEl.clientHeight / 2 + act.offsetHeight / 2);
  }

  function selectProblem(p) {
    prob = p; obstacles = []; gridState = null;
    predictAnswered = null;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.id === p.id));
    $('#prob-title').textContent = p.name;
    $('#prob-desc').textContent = p.desc;
    renderFamily();
    const st = STATEMENTS[p.id];
    $('#statement-summary').innerHTML =
      `<span class="stmt-title">Problem statement</span>` +
      `<span class="tag">${st.pattern}</span><span class="tag level">${st.level}</span>`;
    $('#statement-body').innerHTML =
      `<p>${st.body}</p>` +
      `<p><strong>Example.</strong> ${st.example}</p>` +
      `<p><strong>Constraints.</strong> ${st.constraints}</p>` +
      `<p><strong>How to recognize it.</strong></p><ul>${st.recognize.map(r => `<li>${r}</li>`).join('')}</ul>` +
      `<p><strong>Complexity.</strong> ${st.complexity}</p>`;
    $('#statement').open = window.innerWidth >= 700;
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
      built = prob.parse(readInputs(), prob.id === 'minpath' ? gridState : obstacles);
      $('#input-error').hidden = true;
    } catch (e) {
      $('#input-error').textContent = String(e);
      $('#input-error').hidden = false;
      return;
    }
    stepIdx = 0;
    predictAnswered = null;
    render();
  }

  /* next predictable cell: next step fills a cell not yet filled */
  function predictTarget() {
    if (!predictOn || stepIdx >= built.steps.length - 1) return null;
    const cur = built.steps[stepIdx], nxt = built.steps[stepIdx + 1];
    if (!nxt.current) return null;
    const [r, c] = nxt.current;
    if (cur.grid[r][c] !== null) return null;
    return {r, c, value: nxt.grid[r][c], step: nxt};
  }

  function predictOptions(target) {
    const v = target.value;
    const opts = new Set([String(v)]);
    const srcVals = target.step.sources
      .map(([r, c]) => built.steps[stepIdx].grid[r][c])
      .filter(x => x !== null).map(String);
    srcVals.forEach(x => opts.add(x));
    if (typeof v === 'number') { opts.add(String(v + 1)); opts.add(String(Math.max(0, v - 1))); }
    if (v === '✓') opts.add('✗');
    if (v === '✗') opts.add('✓');
    if (v === '∞') { opts.add('0'); opts.add('1'); }
    let arr = [...opts].slice(0, 4);
    if (!arr.includes(String(v))) arr[0] = String(v);
    /* deterministic shuffle so re-renders don't move buttons */
    arr.sort((a, b) => ((a.charCodeAt(0) * 31 + stepIdx * 7) % 13) -
                       ((b.charCodeAt(0) * 31 + stepIdx * 7) % 13));
    return arr;
  }

  function renderPredict() {
    const box = $('#predict');
    const target = predictTarget();
    if (!predictOn) { box.hidden = true; return; }
    box.hidden = false;
    if (!target) {
      box.innerHTML = `<p>${stepIdx >= built.steps.length - 1
        ? 'Done. Reset to predict through it again.'
        : 'Next step reveals several cells at once — press step forward, then predict the one after.'}</p>` +
        scoreHtml();
      return;
    }
    const opts = predictOptions(target);
    const answered = predictAnswered && predictAnswered.step === stepIdx + 1;
    box.innerHTML =
      `<p>Predict: what value goes in the outlined cell <strong>dp[${target.r}][${target.c}]</strong> next?</p>` +
      `<div class="options">${opts.map(o => {
        let cls = 'opt';
        if (answered && o === String(target.value)) cls += ' right';
        if (answered && o === predictAnswered.pick && o !== String(target.value)) cls += ' wrong';
        return `<button class="${cls}" data-pick="${esc(o)}" ${answered ? 'disabled' : ''}>${esc(o)}</button>`;
      }).join('')}</div>` +
      (answered
        ? `<p>${predictAnswered.pick === String(target.value)
            ? 'Correct.' : `Not quite — it is ${esc(target.value)}.`} Press step forward to see the arithmetic.</p>`
        : '') +
      scoreHtml();
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      predictAnswered = {step: stepIdx + 1, pick: b.dataset.pick};
      predictScore.asked++;
      if (b.dataset.pick === String(target.value)) predictScore.right++;
      render();
    });
  }
  function scoreHtml() {
    return predictScore.asked
      ? `<p class="score">Predictions: ${predictScore.right} of ${predictScore.asked} correct.</p>` : '';
  }

  function renderChips(step) {
    const chips = [];
    if (step.current) {
      const [r, c] = step.current;
      chips.push(`<span class="chip">row <strong>${r}</strong></span>`);
      chips.push(`<span class="chip">col <strong>${c}</strong></span>`);
      if (step.sources.length)
        chips.push(`<span class="chip">reads ${step.sources.map(([sr, sc]) =>
          `<strong>dp[${sr}][${sc}]=${esc(step.grid[sr][sc] ?? '·')}</strong>`).join(' ')}</span>`);
      chips.push(`<span class="chip meaning">${esc(STATE_MEANING[prob.id](r, c))}</span>`);
    } else {
      chips.push(`<span class="chip meaning">Backtracking the finished table to recover the actual answer.</span>`);
    }
    $('#state-chips').innerHTML = chips.join('');
  }

  function drawArrows(step) {
    const svg = $('#arrows'), grid = $('#grid');
    if (!step.current || !step.sources.length) { svg.innerHTML = ''; return; }
    const cellEl = (r, c) => grid.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    const cur = cellEl(step.current[0], step.current[1]);
    if (!cur) { svg.innerHTML = ''; return; }
    const cx = cur.offsetLeft + cur.offsetWidth / 2;
    const cy = cur.offsetTop + cur.offsetHeight / 2;
    let lines = `<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 z"></path></marker></defs>`;
    step.sources.forEach(([r, c]) => {
      const el = cellEl(r, c);
      if (!el) return;
      const x = el.offsetLeft + el.offsetWidth / 2;
      const y = el.offsetTop + el.offsetHeight / 2;
      const dx = cx - x, dy = cy - y, len = Math.hypot(dx, dy) || 1;
      const shrink = Math.min(24, len * 0.35);
      lines += `<line x1="${x}" y1="${y}" x2="${cx - dx / len * shrink}" y2="${cy - dy / len * shrink}" marker-end="url(#ah)"></line>`;
    });
    svg.setAttribute('viewBox', `0 0 ${grid.offsetWidth} ${grid.offsetHeight}`);
    svg.innerHTML = lines;
  }

  function render() {
    const step = built.steps[stepIdx];
    const grid = $('#grid');
    grid.style.gridTemplateColumns = `auto repeat(${built.cols}, minmax(40px, 1fr))`;
    const srcSet = new Set(step.sources.map(([r, c]) => r + ',' + c));
    const pathSet = new Set((step.path || []).map(([r, c]) => r + ',' + c));
    const obsSet = new Set((built.obstacles || []).map(([r, c]) => r + ',' + c));
    const target = predictTarget();
    let html = '<div class="cell corner"></div>' +
      built.colLabels.map(l => `<div class="cell label">${esc(l)}</div>`).join('');
    for (let r = 0; r < built.rows; r++) {
      html += `<div class="cell label">${esc(built.rowLabels[r])}</div>`;
      for (let c = 0; c < built.cols; c++) {
        const v = step.grid[r][c];
        const cls = ['cell'];
        if (v !== null) cls.push('filled');
        if (step.current && step.current[0] === r && step.current[1] === c) cls.push('current');
        else if (srcSet.has(r + ',' + c)) cls.push('source');
        if (pathSet.has(r + ',' + c)) cls.push('path');
        if (obsSet.has(r + ',' + c)) cls.push('obstacle');
        if (target && target.r === r && target.c === c) cls.push('mystery');
        if (prob.id === 'paths' || prob.id === 'minpath') cls.push('clickable');
        const shown = (target && target.r === r && target.c === c) ? '?'
          : (v === null ? '·' : v);
        html += `<div class="${cls.join(' ')}" data-r="${r}" data-c="${c}">${esc(shown)}</div>`;
      }
    }
    grid.innerHTML = html;
    if (prob.id === 'paths' || prob.id === 'minpath') {
      grid.querySelectorAll('.cell[data-r]').forEach(cell => {
        cell.onclick = () => {
          const r = +cell.dataset.r, c = +cell.dataset.c;
          if (prob.id === 'paths') {
            const i = obstacles.findIndex(([or, oc]) => or === r && oc === c);
            if (i >= 0) obstacles.splice(i, 1); else obstacles.push([r, c]);
          } else {
            gridState = built.values.map(row => row.slice());
            gridState[r][c] = gridState[r][c] % 9 + 1;
          }
          apply();
        };
      });
    }
    $('#explain').innerHTML = step.text;
    $('#step-count').textContent = `step ${stepIdx + 1} / ${built.steps.length}`;
    $('#progress-bar').style.width = ((stepIdx + 1) / built.steps.length * 100) + '%';
    renderRecurrence(step);
    renderChips(step);
    renderCode(step);
    renderPredict();
    drawArrows(step);
    const done = stepIdx === built.steps.length - 1;
    $('#answer').hidden = !done;
    if (done) $('#answer').innerHTML = built.answerText;
    $('#btn-play').textContent = timer ? '⏸ Pause' : (done ? '↺ Replay' : '▶ Play');
  }

  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function play() {
    if (timer) { stop(); render(); return; }
    if (predictOn) { /* prediction needs a human pace */ }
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
  $('#btn-reset').onclick = () => { stop(); stepIdx = 0; predictAnswered = null; render(); };
  $('#btn-apply').onclick = apply;
  $('#predict-mode').onchange = e => {
    predictOn = e.target.checked;
    if (predictOn) stop();
    render();
  };
  document.querySelectorAll('.stage-toggle').forEach(b =>
    b.onclick = () => { stage = b.dataset.stage; render(); });
  document.querySelectorAll('.lang-toggle').forEach(b =>
    b.onclick = () => { lang = b.dataset.lang; render(); });
  window.addEventListener('resize', () => { if (built) drawArrows(built.steps[stepIdx]); });
  $('#btn-random').onclick = () => {
    const v = prob.random();
    if (v._state) gridState = v._state;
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
  module.exports = {buildKnapsack, buildEditDistance, buildLCS, buildCoinChange, buildUniquePaths, buildLIS, buildHouseRobber, buildMinPathSum, buildWordBreak, buildDecodeWays, buildLPS, buildPartition, PROBLEMS, STATEMENTS, REC_TERMS, STATE_MEANING};
}
