'use strict';
/* DP Grid teaching data: families + real code in three stages.
   Every snippet defines solve(...) and is executed by test.js.
   Lines are kept <= 41 chars so code never scrolls sideways. */

const FAMILIES = [
  {id:'decision', name:'1D decision',
   problems:['robber','decode'],
   intro:'One row, one repeated choice. The state dp[i] answers the question for the first i elements, and each step looks back one or two cells. If you can state what dp[i] means in a sentence, the recurrence usually writes itself.',
   recognize:[
     ['"Rob houses, never two adjacent, maximize the take"','take-or-skip: dp[i] = max(dp[i-1], nums[i] + dp[i-2]).'],
     ['"Count ways to decode a digit string, 1=A to 26=Z"','take 1 digit or 2: dp[i] adds dp[i-1] and dp[i-2] when each reading is valid.'],
     ['"Climb stairs taking 1 or 2 steps; how many ways?"','same skeleton with no weights: dp[i] = dp[i-1] + dp[i-2].']]},
  {id:'knapsack', name:'Knapsack',
   problems:['knapsack','coins','partition'],
   intro:'Items plus a capacity. The state adds a second dimension for how much room is left: dp[i][c] is the best result using some of the first i items within capacity c. Each item is a choice — take it and spend capacity, or skip it. Whether an item may repeat decides the loop direction.',
   recognize:[
     ['"Items with weight and value, bag capacity, each item once"','0/1 knapsack: dp[i][c] compares skip vs take.'],
     ['"Fewest coins to reach an amount, unlimited coins"','unbounded: dp[x] = 1 + min(dp[x - coin]).'],
     ['"Split the array into two equal-sum subsets"','subset-sum: can some subset reach total / 2?']]},
  {id:'strings', name:'2D strings',
   problems:['edit','lcs'],
   intro:'Two strings, one grid. dp[i][j] answers the question for the first i characters of one string and the first j of the other. Each cell compares the two current characters and reads the diagonal, the cell above, or the cell left.',
   recognize:[
     ['"Minimum insert/delete/substitute edits to convert A into B"','edit distance: cheapest of three neighbors, diagonal free on a match.'],
     ['"Longest sequence appearing in both strings, in order"','LCS: match extends the diagonal, mismatch carries the better neighbor.'],
     ['"Shortest common supersequence of two strings"','same grid; answer is n + m - LCS.']]},
  {id:'grid', name:'Grid paths',
   problems:['paths','minpath'],
   intro:'Movement is restricted, usually right and down, so every cell is reached from exactly two predecessors. dp[r][c] is the answer for routes ending at that cell. Counting routes sums the predecessors; optimizing cost takes the cheaper one and adds the cell cost.',
   recognize:[
     ['"Count routes from top-left to bottom-right, right/down only"','dp[r][c] = dp[r-1][c] + dp[r][c-1].'],
     ['"Cheapest right/down route through a cost grid"','dp[r][c] = cost + min(above, left).'],
     ['"Grid with blocked cells; how many routes remain?"','same counting recurrence, blocked cells forced to 0.']]},
  {id:'subseq', name:'Subsequence',
   problems:['lis'],
   intro:'The state is anchored at an element: dp[i] is the best chain that ends exactly at index i. Each element scans every earlier element it could extend. The final answer is the best dp[i] anywhere, not necessarily the last cell.',
   recognize:[
     ['"Longest strictly increasing subsequence"','dp[i] = 1 + best dp[j] over j < i with nums[j] < nums[i].'],
     ['"Longest chain where each pair fits inside the next"','sort first, then the same ending-at-i scan.'],
     ['"Maximum sum of an increasing subsequence"','same scan, dp[i] stores a sum instead of a length.']]},
  {id:'interval', name:'Interval',
   problems:['lps'],
   intro:'The state is a range: dp[i][j] answers the question for the substring s[i..j]. Short ranges feed longer ones, so the table fills by increasing length, not row by row. The two ends either match and wrap the inside, or one end is dropped.',
   recognize:[
     ['"Longest palindromic subsequence"','ends match: dp[i+1][j-1] + 2; else drop one end.'],
     ['"Minimum insertions to make a string a palindrome"','same interval state, count the fixes instead.'],
     ['"Burst balloons / matrix chain multiplication"','split the interval at every k and combine both sides.']]},
  {id:'segment', name:'Segmentation',
   problems:['wordbreak'],
   intro:'Can a sequence be cut into valid pieces? dp[i] says whether the first i characters segment cleanly. Each cell tries every position for the last cut and checks whether the piece after it is valid.',
   recognize:[
     ['"Can this string be split into dictionary words?"','dp[i] = any dp[j] where s[j..i] is a word.'],
     ['"Count ways to segment a string into valid pieces"','same cuts, sum instead of any.'],
     ['"Split an array so every piece satisfies a rule"','dp[i] over prefixes, last piece checked separately.']]},
];

const LANG_NOTE = 'In your language: Python makes the memoized stage nearly free — decorate the recursion with @lru_cache and repeated states return instantly. JavaScript has no built-in memo decorator, so you keep a Map or an array yourself, and deep recursion can overflow the call stack sooner. The tabulation stage is the same loops in both languages; that is the version to write when input size is large.';

/* CODE[id] = {recursion:{js,py}, memo:{js,py}, table:{js,py},
               core:{recursion:n, memo:n}, lineMap:[old pseudocode line -> table line]} */
const CODE = {
knapsack:{
 core:{recursion:6,memo:8}, lineMap:[0,1,3,5,8,8,8,11],
 recursion:{
  js:`function solve(items, cap) {
  function go(i, c) {
    if (i === 0) return 0;
    const [w, v] = items[i - 1];
    if (w > c) return go(i - 1, c);
    const skip = go(i - 1, c);
    const take = v + go(i - 1, c - w);
    return Math.max(skip, take);
  }
  return go(items.length, cap);
}`,
  py:`def solve(items, cap):
    def go(i, c):
        if i == 0:
            return 0
        w, v = items[i - 1]
        if w > c:
            return go(i - 1, c)
        skip = go(i - 1, c)
        take = v + go(i - 1, c - w)
        return max(skip, take)
    return go(len(items), cap)`},
 memo:{
  js:`function solve(items, cap) {
  const memo = new Map();
  function go(i, c) {
    if (i === 0) return 0;
    const key = i + ',' + c;
    if (memo.has(key))
      return memo.get(key);
    const [w, v] = items[i - 1];
    let best = go(i - 1, c);
    if (w <= c) best = Math.max(
      best, v + go(i - 1, c - w));
    memo.set(key, best);
    return best;
  }
  return go(items.length, cap);
}`,
  py:`from functools import lru_cache

def solve(items, cap):
    @lru_cache(maxsize=None)
    def go(i, c):
        if i == 0:
            return 0
        w, v = items[i - 1]
        best = go(i - 1, c)
        if w <= c:
            take = v + go(i - 1, c - w)
            best = max(best, take)
        return best
    return go(len(items), cap)`},
 table:{
  js:`function solve(items, cap) {
  const n = items.length;
  const dp = Array.from(
    {length: n + 1},
    () => Array(cap + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    const [w, v] = items[i - 1];
    for (let c = 0; c <= cap; c++) {
      dp[i][c] = dp[i - 1][c];
      if (w <= c) dp[i][c] =
        Math.max(dp[i][c],
          v + dp[i - 1][c - w]);
    }
  }
  return dp[n][cap];
}`,
  py:`def solve(items, cap):
    n = len(items)
    dp = [[0] * (cap + 1)
          for _ in range(n + 1)]
    for i in range(1, n + 1):
        w, v = items[i - 1]
        for c in range(cap + 1):
            dp[i][c] = dp[i - 1][c]
            if w <= c:
                take = v + dp[i-1][c-w]
                dp[i][c] = max(
                    dp[i][c], take)
    return dp[n][cap]`}},

edit:{
 core:{recursion:7,memo:9}, lineMap:[0,1,3,5,7,7,7,7,11],
 recursion:{
  js:`function solve(a, b) {
  function go(i, j) {
    if (i === 0) return j;
    if (j === 0) return i;
    const cost =
      a[i - 1] === b[j - 1] ? 0 : 1;
    return Math.min(
      go(i - 1, j) + 1,
      go(i, j - 1) + 1,
      go(i - 1, j - 1) + cost);
  }
  return go(a.length, b.length);
}`,
  py:`def solve(a, b):
    def go(i, j):
        if i == 0:
            return j
        if j == 0:
            return i
        same = a[i-1] == b[j-1]
        cost = 0 if same else 1
        return min(
            go(i - 1, j) + 1,
            go(i, j - 1) + 1,
            go(i - 1, j - 1) + cost)
    return go(len(a), len(b))`},
 memo:{
  js:`function solve(a, b) {
  const memo = new Map();
  function go(i, j) {
    if (i === 0) return j;
    if (j === 0) return i;
    const key = i + ',' + j;
    if (memo.has(key))
      return memo.get(key);
    const cost =
      a[i - 1] === b[j - 1] ? 0 : 1;
    const best = Math.min(
      go(i - 1, j) + 1,
      go(i, j - 1) + 1,
      go(i - 1, j - 1) + cost);
    memo.set(key, best);
    return best;
  }
  return go(a.length, b.length);
}`,
  py:`from functools import lru_cache

def solve(a, b):
    @lru_cache(maxsize=None)
    def go(i, j):
        if i == 0:
            return j
        if j == 0:
            return i
        same = a[i-1] == b[j-1]
        cost = 0 if same else 1
        return min(
            go(i - 1, j) + 1,
            go(i, j - 1) + 1,
            go(i - 1, j - 1) + cost)
    return go(len(a), len(b))`},
 table:{
  js:`function solve(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from(
    {length: n + 1},
    () => Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++)
    dp[i][0] = i;
  for (let j = 0; j <= m; j++)
    dp[0][j] = j;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const cost =
        a[i-1] === b[j-1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost);
    }
  return dp[n][m];
}`,
  py:`def solve(a, b):
    n, m = len(a), len(b)
    dp = [[0] * (m + 1)
          for _ in range(n + 1)]
    for i in range(n + 1):
        dp[i][0] = i
    for j in range(m + 1):
        dp[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            cost = (0 if a[i-1] == b[j-1]
                    else 1)
            dp[i][j] = min(
                dp[i - 1][j] + 1,
                dp[i][j - 1] + 1,
                dp[i - 1][j - 1] + cost)
    return dp[n][m]`}},

lcs:{
 core:{recursion:6,memo:8}, lineMap:[0,1,3,5,8,10,11,11,13],
 recursion:{
  js:`function solve(a, b) {
  function go(i, j) {
    if (i === 0 || j === 0) return 0;
    if (a[i - 1] === b[j - 1])
      return go(i - 1, j - 1) + 1;
    return Math.max(
      go(i - 1, j), go(i, j - 1));
  }
  return go(a.length, b.length);
}`,
  py:`def solve(a, b):
    def go(i, j):
        if i == 0 or j == 0:
            return 0
        if a[i - 1] == b[j - 1]:
            return go(i-1, j-1) + 1
        return max(go(i - 1, j),
                   go(i, j - 1))
    return go(len(a), len(b))`},
 memo:{
  js:`function solve(a, b) {
  const memo = new Map();
  function go(i, j) {
    if (i === 0 || j === 0) return 0;
    const key = i + ',' + j;
    if (memo.has(key))
      return memo.get(key);
    let best;
    if (a[i - 1] === b[j - 1])
      best = go(i - 1, j - 1) + 1;
    else best = Math.max(
      go(i - 1, j), go(i, j - 1));
    memo.set(key, best);
    return best;
  }
  return go(a.length, b.length);
}`,
  py:`from functools import lru_cache

def solve(a, b):
    @lru_cache(maxsize=None)
    def go(i, j):
        if i == 0 or j == 0:
            return 0
        if a[i - 1] == b[j - 1]:
            return go(i-1, j-1) + 1
        return max(go(i - 1, j),
                   go(i, j - 1))
    return go(len(a), len(b))`},
 table:{
  js:`function solve(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from(
    {length: n + 1},
    () => Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      if (a[i - 1] === b[j - 1])
        dp[i][j] =
          dp[i - 1][j - 1] + 1;
      else dp[i][j] = Math.max(
        dp[i - 1][j], dp[i][j - 1]);
    }
  return dp[n][m];
}`,
  py:`def solve(a, b):
    n, m = len(a), len(b)
    dp = [[0] * (m + 1)
          for _ in range(n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = (
                    dp[i-1][j-1] + 1)
            else:
                dp[i][j] = max(
                    dp[i - 1][j],
                    dp[i][j - 1])
    return dp[n][m]`}},

coins:{
 core:{recursion:7,memo:9}, lineMap:[0,1,3,5,7,7,9],
 recursion:{
  js:`function solve(coins, amount) {
  function go(x) {
    if (x === 0) return 0;
    let best = Infinity;
    for (const c of coins)
      if (c <= x)
        best = Math.min(best,
          go(x - c) + 1);
    return best;
  }
  const ans = go(amount);
  return ans === Infinity ? -1 : ans;
}`,
  py:`def solve(coins, amount):
    def go(x):
        if x == 0:
            return 0
        best = float('inf')
        for c in coins:
            if c <= x:
                best = min(best,
                           go(x - c) + 1)
        return best
    ans = go(amount)
    if ans == float('inf'):
        return -1
    return ans`},
 memo:{
  js:`function solve(coins, amount) {
  const memo = new Map();
  function go(x) {
    if (x === 0) return 0;
    if (memo.has(x))
      return memo.get(x);
    let best = Infinity;
    for (const c of coins)
      if (c <= x)
        best = Math.min(best,
          go(x - c) + 1);
    memo.set(x, best);
    return best;
  }
  const ans = go(amount);
  return ans === Infinity ? -1 : ans;
}`,
  py:`from functools import lru_cache

def solve(coins, amount):
    @lru_cache(maxsize=None)
    def go(x):
        if x == 0:
            return 0
        best = float('inf')
        for c in coins:
            if c <= x:
                best = min(best,
                           go(x - c) + 1)
        return best
    ans = go(amount)
    if ans == float('inf'):
        return -1
    return ans`},
 table:{
  js:`function solve(coins, amount) {
  const dp = Array(amount + 1)
    .fill(Infinity);
  dp[0] = 0;
  for (let x = 1; x <= amount; x++)
    for (const c of coins)
      if (c <= x)
        dp[x] = Math.min(dp[x],
          dp[x - c] + 1);
  return dp[amount] === Infinity
    ? -1 : dp[amount];
}`,
  py:`def solve(coins, amount):
    dp = [float('inf')] * (amount + 1)
    dp[0] = 0
    for x in range(1, amount + 1):
        for c in coins:
            if c <= x:
                dp[x] = min(dp[x],
                           dp[x-c] + 1)
    if dp[amount] == float('inf'):
        return -1
    return dp[amount]`}},

paths:{
 core:{recursion:6,memo:8}, lineMap:[0,1,3,5,7,7,9],
 recursion:{
  js:`function solve(rows, cols, obs) {
  const blocked = new Set(
    obs.map(p => p[0] + ',' + p[1]));
  function go(r, c) {
    if (blocked.has(r + ',' + c))
      return 0;
    if (r === 0 && c === 0) return 1;
    let ways = 0;
    if (r > 0) ways += go(r - 1, c);
    if (c > 0) ways += go(r, c - 1);
    return ways;
  }
  return go(rows - 1, cols - 1);
}`,
  py:`def solve(rows, cols, obs):
    blocked = set(map(tuple, obs))
    def go(r, c):
        if (r, c) in blocked:
            return 0
        if r == 0 and c == 0:
            return 1
        ways = 0
        if r > 0:
            ways += go(r - 1, c)
        if c > 0:
            ways += go(r, c - 1)
        return ways
    return go(rows - 1, cols - 1)`},
 memo:{
  js:`function solve(rows, cols, obs) {
  const blocked = new Set(
    obs.map(p => p[0] + ',' + p[1]));
  const memo = new Map();
  function go(r, c) {
    if (blocked.has(r + ',' + c))
      return 0;
    if (r === 0 && c === 0) return 1;
    const key = r + ',' + c;
    if (memo.has(key))
      return memo.get(key);
    let ways = 0;
    if (r > 0) ways += go(r - 1, c);
    if (c > 0) ways += go(r, c - 1);
    memo.set(key, ways);
    return ways;
  }
  return go(rows - 1, cols - 1);
}`,
  py:`from functools import lru_cache

def solve(rows, cols, obs):
    blocked = set(map(tuple, obs))
    @lru_cache(maxsize=None)
    def go(r, c):
        if (r, c) in blocked:
            return 0
        if r == 0 and c == 0:
            return 1
        ways = 0
        if r > 0:
            ways += go(r - 1, c)
        if c > 0:
            ways += go(r, c - 1)
        return ways
    return go(rows - 1, cols - 1)`},
 table:{
  js:`function solve(rows, cols, obs) {
  const blocked = new Set(
    obs.map(p => p[0] + ',' + p[1]));
  const dp = Array.from(
    {length: rows},
    () => Array(cols).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (blocked.has(r + ',' + c))
        continue;
      if (r === 0 && c === 0)
        dp[r][c] = 1;
      else dp[r][c] =
        (r ? dp[r - 1][c] : 0) +
        (c ? dp[r][c - 1] : 0);
    }
  return dp[rows - 1][cols - 1];
}`,
  py:`def solve(rows, cols, obs):
    blocked = set(map(tuple, obs))
    dp = [[0] * cols
          for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if (r, c) in blocked:
                continue
            if r == 0 and c == 0:
                dp[r][c] = 1
            else:
                top = (dp[r-1][c]
                       if r else 0)
                left = (dp[r][c-1]
                        if c else 0)
                dp[r][c] = top + left
    return dp[rows - 1][cols - 1]`}},

lis:{
 core:{recursion:7,memo:9}, lineMap:[0,1,3,5,7,7,9],
 recursion:{
  js:`function solve(nums) {
  function go(i) {
    let best = 1;
    for (let j = 0; j < i; j++)
      if (nums[j] < nums[i])
        best = Math.max(best,
          go(j) + 1);
    return best;
  }
  let ans = 0;
  for (let i = 0; i < nums.length; i++)
    ans = Math.max(ans, go(i));
  return ans;
}`,
  py:`def solve(nums):
    def go(i):
        best = 1
        for j in range(i):
            if nums[j] < nums[i]:
                best = max(best,
                           go(j) + 1)
        return best
    ans = 0
    for i in range(len(nums)):
        ans = max(ans, go(i))
    return ans`},
 memo:{
  js:`function solve(nums) {
  const memo = new Map();
  function go(i) {
    if (memo.has(i))
      return memo.get(i);
    let best = 1;
    for (let j = 0; j < i; j++)
      if (nums[j] < nums[i])
        best = Math.max(best,
          go(j) + 1);
    memo.set(i, best);
    return best;
  }
  let ans = 0;
  for (let i = 0; i < nums.length; i++)
    ans = Math.max(ans, go(i));
  return ans;
}`,
  py:`from functools import lru_cache

def solve(nums):
    @lru_cache(maxsize=None)
    def go(i):
        best = 1
        for j in range(i):
            if nums[j] < nums[i]:
                best = max(best,
                           go(j) + 1)
        return best
    ans = 0
    for i in range(len(nums)):
        ans = max(ans, go(i))
    return ans`},
 table:{
  js:`function solve(nums) {
  const n = nums.length;
  const dp = Array(n).fill(1);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < i; j++)
      if (nums[j] < nums[i])
        dp[i] = Math.max(dp[i],
          dp[j] + 1);
  return n ? Math.max(...dp) : 0;
}`,
  py:`def solve(nums):
    n = len(nums)
    dp = [1] * n
    for i in range(n):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i],
                            dp[j] + 1)
    return max(dp) if n else 0`}},

robber:{
 core:{recursion:6,memo:8}, lineMap:[0,1,3,3,3,6],
 recursion:{
  js:`function solve(nums) {
  function go(i) {
    if (i >= nums.length) return 0;
    const rob =
      nums[i] + go(i + 2);
    const skip = go(i + 1);
    return Math.max(rob, skip);
  }
  return go(0);
}`,
  py:`def solve(nums):
    def go(i):
        if i >= len(nums):
            return 0
        rob = nums[i] + go(i + 2)
        skip = go(i + 1)
        return max(rob, skip)
    return go(0)`},
 memo:{
  js:`function solve(nums) {
  const memo = new Map();
  function go(i) {
    if (i >= nums.length) return 0;
    if (memo.has(i))
      return memo.get(i);
    const rob =
      nums[i] + go(i + 2);
    const skip = go(i + 1);
    const best = Math.max(rob, skip);
    memo.set(i, best);
    return best;
  }
  return go(0);
}`,
  py:`from functools import lru_cache

def solve(nums):
    @lru_cache(maxsize=None)
    def go(i):
        if i >= len(nums):
            return 0
        rob = nums[i] + go(i + 2)
        skip = go(i + 1)
        return max(rob, skip)
    return go(0)`},
 table:{
  js:`function solve(nums) {
  const n = nums.length;
  const dp = Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    const rob = nums[i - 1] +
      (i >= 2 ? dp[i - 2] : 0);
    dp[i] = Math.max(dp[i - 1], rob);
  }
  return dp[n];
}`,
  py:`def solve(nums):
    n = len(nums)
    dp = [0] * (n + 1)
    for i in range(1, n + 1):
        rob = nums[i - 1] + (
            dp[i - 2] if i >= 2 else 0)
        dp[i] = max(dp[i - 1], rob)
    return dp[n]`}},

minpath:{
 core:{recursion:7,memo:9}, lineMap:[0,1,3,5,7,7,9],
 recursion:{
  js:`function solve(grid) {
  const R = grid.length;
  const C = grid[0].length;
  function go(r, c) {
    if (r === 0 && c === 0)
      return grid[0][0];
    let best = Infinity;
    if (r > 0)
      best = Math.min(best,
        go(r - 1, c));
    if (c > 0)
      best = Math.min(best,
        go(r, c - 1));
    return grid[r][c] + best;
  }
  return go(R - 1, C - 1);
}`,
  py:`def solve(grid):
    R, C = len(grid), len(grid[0])
    def go(r, c):
        if r == 0 and c == 0:
            return grid[0][0]
        best = float('inf')
        if r > 0:
            best = min(best,
                       go(r - 1, c))
        if c > 0:
            best = min(best,
                       go(r, c - 1))
        return grid[r][c] + best
    return go(R - 1, C - 1)`},
 memo:{
  js:`function solve(grid) {
  const R = grid.length;
  const C = grid[0].length;
  const memo = new Map();
  function go(r, c) {
    if (r === 0 && c === 0)
      return grid[0][0];
    const key = r + ',' + c;
    if (memo.has(key))
      return memo.get(key);
    let best = Infinity;
    if (r > 0)
      best = Math.min(best,
        go(r - 1, c));
    if (c > 0)
      best = Math.min(best,
        go(r, c - 1));
    const ans = grid[r][c] + best;
    memo.set(key, ans);
    return ans;
  }
  return go(R - 1, C - 1);
}`,
  py:`from functools import lru_cache

def solve(grid):
    R, C = len(grid), len(grid[0])
    @lru_cache(maxsize=None)
    def go(r, c):
        if r == 0 and c == 0:
            return grid[0][0]
        best = float('inf')
        if r > 0:
            best = min(best,
                       go(r - 1, c))
        if c > 0:
            best = min(best,
                       go(r, c - 1))
        return grid[r][c] + best
    return go(R - 1, C - 1)`},
 table:{
  js:`function solve(grid) {
  const R = grid.length;
  const C = grid[0].length;
  const dp = Array.from(
    {length: R},
    () => Array(C).fill(0));
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (r === 0 && c === 0)
        dp[r][c] = grid[0][0];
      else {
        const top = r
          ? dp[r - 1][c] : Infinity;
        const left = c
          ? dp[r][c - 1] : Infinity;
        dp[r][c] = grid[r][c] +
          Math.min(top, left);
      }
    }
  return dp[R - 1][C - 1];
}`,
  py:`def solve(grid):
    R, C = len(grid), len(grid[0])
    dp = [[0] * C for _ in range(R)]
    for r in range(R):
        for c in range(C):
            if r == 0 and c == 0:
                dp[r][c] = grid[0][0]
            else:
                inf = float('inf')
                top = (dp[r-1][c]
                       if r else inf)
                left = (dp[r][c-1]
                        if c else inf)
                best = min(top, left)
                dp[r][c] = (grid[r][c]
                            + best)
    return dp[R - 1][C - 1]`}},

wordbreak:{
 core:{recursion:6,memo:8}, lineMap:[0,1,3,5,7,7,9],
 recursion:{
  js:`function solve(s, words) {
  const dict = new Set(words);
  function go(i) {
    if (i === s.length) return true;
    for (let j = i + 1;
         j <= s.length; j++)
      if (dict.has(s.slice(i, j)) &&
          go(j)) return true;
    return false;
  }
  return go(0);
}`,
  py:`def solve(s, words):
    dict_ = set(words)
    def go(i):
        if i == len(s):
            return True
        for j in range(i + 1,
                       len(s) + 1):
            if s[i:j] in dict_ and go(j):
                return True
        return False
    return go(0)`},
 memo:{
  js:`function solve(s, words) {
  const dict = new Set(words);
  const memo = new Map();
  function go(i) {
    if (i === s.length) return true;
    if (memo.has(i))
      return memo.get(i);
    let ok = false;
    for (let j = i + 1;
         j <= s.length; j++)
      if (dict.has(s.slice(i, j)) &&
          go(j)) ok = true;
    memo.set(i, ok);
    return ok;
  }
  return go(0);
}`,
  py:`from functools import lru_cache

def solve(s, words):
    dict_ = set(words)
    @lru_cache(maxsize=None)
    def go(i):
        if i == len(s):
            return True
        for j in range(i + 1,
                       len(s) + 1):
            if s[i:j] in dict_ and go(j):
                return True
        return False
    return go(0)`},
 table:{
  js:`function solve(s, words) {
  const dict = new Set(words);
  const n = s.length;
  const dp = Array(n + 1).fill(false);
  dp[0] = true;
  for (let i = 1; i <= n; i++)
    for (let j = 0; j < i; j++)
      if (dp[j] &&
          dict.has(s.slice(j, i)))
        dp[i] = true;
  return dp[n];
}`,
  py:`def solve(s, words):
    dict_ = set(words)
    n = len(s)
    dp = [False] * (n + 1)
    dp[0] = True
    for i in range(1, n + 1):
        for j in range(i):
            if dp[j] and s[j:i] in dict_:
                dp[i] = True
    return dp[n]`}},

decode:{
 core:{recursion:7,memo:9}, lineMap:[0,1,3,5,7,7,9],
 recursion:{
  js:`function solve(s) {
  function go(i) {
    if (i === s.length) return 1;
    if (s[i] === '0') return 0;
    let ways = go(i + 1);
    const two = Number(
      s.slice(i, i + 2));
    if (two >= 10 && two <= 26)
      ways += go(i + 2);
    return ways;
  }
  return go(0);
}`,
  py:`def solve(s):
    def go(i):
        if i == len(s):
            return 1
        if s[i] == '0':
            return 0
        ways = go(i + 1)
        two = int(s[i:i+2] or 0)
        if 10 <= two <= 26:
            ways += go(i + 2)
        return ways
    return go(0)`},
 memo:{
  js:`function solve(s) {
  const memo = new Map();
  function go(i) {
    if (i === s.length) return 1;
    if (s[i] === '0') return 0;
    if (memo.has(i))
      return memo.get(i);
    let ways = go(i + 1);
    const two = Number(
      s.slice(i, i + 2));
    if (two >= 10 && two <= 26)
      ways += go(i + 2);
    memo.set(i, ways);
    return ways;
  }
  return go(0);
}`,
  py:`from functools import lru_cache

def solve(s):
    @lru_cache(maxsize=None)
    def go(i):
        if i == len(s):
            return 1
        if s[i] == '0':
            return 0
        ways = go(i + 1)
        two = int(s[i:i+2] or 0)
        if 10 <= two <= 26:
            ways += go(i + 2)
        return ways
    return go(0)`},
 table:{
  js:`function solve(s) {
  const n = s.length;
  const dp = Array(n + 1).fill(0);
  dp[0] = 1;
  for (let i = 1; i <= n; i++) {
    if (s[i - 1] !== '0')
      dp[i] += dp[i - 1];
    const two = Number(
      s.slice(i - 2, i));
    if (i >= 2 && two >= 10 &&
        two <= 26)
      dp[i] += dp[i - 2];
  }
  return dp[n];
}`,
  py:`def solve(s):
    n = len(s)
    dp = [0] * (n + 1)
    dp[0] = 1
    for i in range(1, n + 1):
        if s[i - 1] != '0':
            dp[i] += dp[i - 1]
        two = int(s[i-2:i] or 0)
        if i >= 2 and 10 <= two <= 26:
            dp[i] += dp[i - 2]
    return dp[n]`}},

lps:{
 core:{recursion:6,memo:8}, lineMap:[0,1,3,5,7,9,10,10,12],
 recursion:{
  js:`function solve(s) {
  function go(i, j) {
    if (i > j) return 0;
    if (i === j) return 1;
    if (s[i] === s[j])
      return go(i + 1, j - 1) + 2;
    return Math.max(
      go(i + 1, j), go(i, j - 1));
  }
  return go(0, s.length - 1);
}`,
  py:`def solve(s):
    def go(i, j):
        if i > j:
            return 0
        if i == j:
            return 1
        if s[i] == s[j]:
            return go(i+1, j-1) + 2
        return max(go(i + 1, j),
                   go(i, j - 1))
    return go(0, len(s) - 1)`},
 memo:{
  js:`function solve(s) {
  const memo = new Map();
  function go(i, j) {
    if (i > j) return 0;
    if (i === j) return 1;
    const key = i + ',' + j;
    if (memo.has(key))
      return memo.get(key);
    let best;
    if (s[i] === s[j])
      best = go(i + 1, j - 1) + 2;
    else best = Math.max(
      go(i + 1, j), go(i, j - 1));
    memo.set(key, best);
    return best;
  }
  return go(0, s.length - 1);
}`,
  py:`from functools import lru_cache

def solve(s):
    @lru_cache(maxsize=None)
    def go(i, j):
        if i > j:
            return 0
        if i == j:
            return 1
        if s[i] == s[j]:
            return go(i+1, j-1) + 2
        return max(go(i + 1, j),
                   go(i, j - 1))
    return go(0, len(s) - 1)`},
 table:{
  js:`function solve(s) {
  const n = s.length;
  const dp = Array.from(
    {length: n},
    () => Array(n).fill(0));
  for (let i = 0; i < n; i++)
    dp[i][i] = 1;
  for (let len = 2; len <= n; len++)
    for (let i = 0; i + len <= n; i++) {
      const j = i + len - 1;
      if (s[i] === s[j])
        dp[i][j] =
          (len === 2 ? 0
            : dp[i + 1][j - 1]) + 2;
      else dp[i][j] = Math.max(
        dp[i + 1][j], dp[i][j - 1]);
    }
  return n ? dp[0][n - 1] : 0;
}`,
  py:`def solve(s):
    n = len(s)
    dp = [[0] * n for _ in range(n)]
    for i in range(n):
        dp[i][i] = 1
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            if s[i] == s[j]:
                inner = 0
                if length > 2:
                    inner = dp[i+1][j-1]
                dp[i][j] = inner + 2
            else:
                dp[i][j] = max(
                    dp[i + 1][j],
                    dp[i][j - 1])
    return dp[0][n - 1] if n else 0`}},

partition:{
 core:{recursion:6,memo:8}, lineMap:[0,1,3,5,7,7,9],
 recursion:{
  js:`function solve(nums) {
  const total = nums.reduce(
    (a, b) => a + b, 0);
  if (total % 2) return false;
  const target = total / 2;
  function go(i, t) {
    if (t === 0) return true;
    if (i === 0) return false;
    if (go(i - 1, t)) return true;
    return nums[i - 1] <= t &&
      go(i - 1, t - nums[i - 1]);
  }
  return go(nums.length, target);
}`,
  py:`def solve(nums):
    total = sum(nums)
    if total % 2:
        return False
    target = total // 2
    def go(i, t):
        if t == 0:
            return True
        if i == 0:
            return False
        if go(i - 1, t):
            return True
        return (nums[i - 1] <= t and
                go(i - 1, t - nums[i-1]))
    return go(len(nums), target)`},
 memo:{
  js:`function solve(nums) {
  const total = nums.reduce(
    (a, b) => a + b, 0);
  if (total % 2) return false;
  const target = total / 2;
  const memo = new Map();
  function go(i, t) {
    if (t === 0) return true;
    if (i === 0) return false;
    const key = i + ',' + t;
    if (memo.has(key))
      return memo.get(key);
    let ok = go(i - 1, t);
    if (!ok && nums[i - 1] <= t)
      ok = go(i - 1, t - nums[i - 1]);
    memo.set(key, ok);
    return ok;
  }
  return go(nums.length, target);
}`,
  py:`from functools import lru_cache

def solve(nums):
    total = sum(nums)
    if total % 2:
        return False
    target = total // 2
    @lru_cache(maxsize=None)
    def go(i, t):
        if t == 0:
            return True
        if i == 0:
            return False
        if go(i - 1, t):
            return True
        return (nums[i - 1] <= t and
                go(i - 1, t - nums[i-1]))
    return go(len(nums), target)`},
 table:{
  js:`function solve(nums) {
  const total = nums.reduce(
    (a, b) => a + b, 0);
  if (total % 2) return false;
  const target = total / 2;
  const n = nums.length;
  const dp = Array.from(
    {length: n + 1},
    () => Array(target + 1)
      .fill(false));
  for (let i = 0; i <= n; i++)
    dp[i][0] = true;
  for (let i = 1; i <= n; i++)
    for (let t = 1; t <= target; t++) {
      dp[i][t] = dp[i - 1][t] ||
        (nums[i - 1] <= t &&
         dp[i - 1][t - nums[i - 1]]);
    }
  return dp[n][target];
}`,
  py:`def solve(nums):
    total = sum(nums)
    if total % 2:
        return False
    target = total // 2
    n = len(nums)
    dp = [[False] * (target + 1)
          for _ in range(n + 1)]
    for i in range(n + 1):
        dp[i][0] = True
    for i in range(1, n + 1):
        for t in range(1, target + 1):
            take = (nums[i-1] <= t and
                    dp[i-1][t-nums[i-1]])
            dp[i][t] = dp[i-1][t] or take
    return dp[n][target]`}},
};

if (typeof module !== 'undefined') {
  module.exports = {FAMILIES, LANG_NOTE, CODE};
}
