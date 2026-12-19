'use strict';
/* DP Grid tests: builders, families, and every code snippet executed
   in Node (JS) and python3 (Python) against known examples. */
const assert = require('assert');
const {execFileSync} = require('child_process');
const fs = require('fs');
const app = require('./app.js');
const {FAMILIES, LANG_NOTE, CODE} = require('./code-data.js');

const CASES = {
  knapsack: {args: [[[2,3],[3,4],[4,5],[5,6]], 5], want: 7},
  edit: {args: ['kitten', 'sitting'], want: 3},
  lcs: {args: ['ABCBDAB', 'BDCABA'], want: 4},
  coins: {args: [[1,3,4], 6], want: 2},
  paths: {args: [3, 7, []], want: 28},
  lis: {args: [[10,9,2,5,3,7,101,18]], want: 4},
  robber: {args: [[2,7,9,3,1]], want: 12},
  minpath: {args: [[[1,3,1],[1,5,1],[4,2,1]]], want: 7},
  wordbreak: {args: ['leetcode', ['leet','code']], want: true},
  decode: {args: ['226'], want: 3},
  lps: {args: ['bbbab'], want: 4},
  partition: {args: [[1,5,11,5]], want: true},
};
const EXTRA = {
  coins: {args: [[2], 3], want: -1},
  decode: {args: ['06'], want: 0},
  partition: {args: [[1,2,3,5]], want: false},
  wordbreak: {args: ['catsandog', ['cats','dog','sand','and','cat']], want: false},
  paths: {args: [3, 3, [[1,1]]], want: 2},
};

let checks = 0;
function eq(got, want, label) {
  assert.deepStrictEqual(got, want, `${label}: got ${got}, want ${want}`);
  checks++;
}

/* families cover all 12 exactly once */
const covered = FAMILIES.flatMap(f => f.problems);
eq(covered.length, 12, 'family coverage count');
eq(new Set(covered).size, 12, 'family coverage unique');
app.PROBLEMS.forEach(p => assert(covered.includes(p.id), 'missing ' + p.id));
assert(LANG_NOTE.includes('@lru_cache'), 'language note mentions lru_cache');
checks++;

/* builders still produce the known answers with default inputs */
const builtAnswers = {
  knapsack: app.buildKnapsack([[2,3],[3,4],[4,5],[5,6]], 5).answer,
  edit: app.buildEditDistance('kitten', 'sitting').answer,
  lcs: app.buildLCS('ABCBDAB', 'BDCABA').answer,
  coins: app.buildCoinChange([1,3,4], 6).answer,
  paths: app.buildUniquePaths(3, 7, []).answer,
  lis: app.buildLIS([10,9,2,5,3,7,101,18]).answer,
  robber: app.buildHouseRobber([2,7,9,3,1]).answer,
  minpath: app.buildMinPathSum([[1,3,1],[1,5,1],[4,2,1]]).answer,
  wordbreak: app.buildWordBreak('leetcode', ['leet','code']).answer,
  decode: app.buildDecodeWays('226').answer,
  lps: app.buildLPS('bbbab').answer,
  partition: app.buildPartition([1,5,11,5]).answer,
};
for (const [id, ans] of Object.entries(builtAnswers)) {
  const want = id === 'wordbreak' || id === 'partition' ? true : CASES[id].want;
  /* boolean builders may answer with ✓/true; accept truthy markers */
  if (typeof want === 'boolean') assert(ans === true || ans === '✓', id + ' builder');
  else eq(ans, want, id + ' builder');
  checks++;
}

/* every snippet: line length, JS execution, Python execution */
for (const [id, entry] of Object.entries(CODE)) {
  for (const stage of ['recursion', 'memo', 'table']) {
    for (const lang of ['js', 'py']) {
      entry[stage][lang].split('\n').forEach((l, i) =>
        assert(l.length <= 41, `${id} ${stage} ${lang} line ${i + 1} is ${l.length} chars`));
      checks++;
    }
    const cases = [CASES[id], ...(EXTRA[id] ? [EXTRA[id]] : [])];
    for (const tc of cases) {
      const solve = new Function(entry[stage].js + '\nreturn solve;')();
      eq(solve(...JSON.parse(JSON.stringify(tc.args))), tc.want,
         `${id} ${stage} js`);
      const driver = entry[stage].py +
        `\nimport json,sys\nprint(json.dumps(solve(*json.loads(sys.argv[1]))))\n`;
      const out = execFileSync('python3', ['-c', driver, JSON.stringify(tc.args)],
        {encoding: 'utf8'});
      eq(JSON.parse(out), tc.want, `${id} ${stage} py`);
    }
    /* lineMap targets exist in table code */
    const tableLines = entry.table.js.split('\n').length;
    entry.lineMap.forEach(n => assert(n >= 0 && n < tableLines,
      `${id} lineMap ${n} out of range`));
    checks++;
  }
}

/* banned AI-ism phrases across shipped text */
const banned = /wearing a costume|wearing .* clothes|in disguise|here's the thing|sit with that|read that again/i;
for (const f of ['app.js', 'code-data.js', 'index.html']) {
  assert(!banned.test(fs.readFileSync(f, 'utf8')), 'banned phrase in ' + f);
  checks++;
}

/* UI hooks present */
const html = fs.readFileSync('index.html', 'utf8');
for (const hook of ['family-card', 'predict-mode', 'state-chips', 'arrows',
                    'stage-toggle', 'lang-toggle', 'code-data.js?v=3', 'app.js?v=3'])
  { assert(html.includes(hook), 'index.html missing ' + hook); checks++; }
const css = fs.readFileSync('style.css', 'utf8');
for (const hook of ['position:sticky', 'position:fixed', 'overflow-x:hidden'])
  { assert(css.includes(hook), 'style.css missing ' + hook); checks++; }

console.log(`all tests passed (${checks} checks)`);
