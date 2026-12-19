# DP Grid

A dynamic-programming grid visualizer. Watch the DP table fill one cell at a
time: the current cell is highlighted, the cells it reads are outlined, and an
explanation panel shows the recurrence arithmetic in plain language. A code
panel highlights the loop line executing at each step, and the final step
backtracks the actual solution (items chosen, edit operations, subsequence,
coin multiset, example path).

Twelve problems, each with a full interview-style statement (pattern tag,
worked example, constraints, recognition signals, complexity): 0/1 Knapsack,
Edit Distance, Longest Common Subsequence, Coin Change, Unique Paths
(click cells to toggle obstacles), Longest Increasing Subsequence,
House Robber, Minimum Path Sum (click cells to cycle costs), Word Break,
Decode Ways, Longest Palindromic Subsequence, Partition Equal Subset Sum. Editable inputs, randomize, play/pause,
step forward/back, speed control, keyboard (space, arrow keys).

Static site, vanilla JS, zero external requests. Deploy: GitHub Pages,
deploy from branch `main`, root folder.

## Teaching layer (Dec 19, 2026)

Problems are grouped into seven families (1D decision, knapsack, 2D
strings, grid paths, subsequence, interval, segmentation), each with a
concept intro and recognition patterns tied to concrete problem wording.
The code panel shows real JavaScript and Python in three stages —
brute-force recursion, memoized recursion, tabulation — with the
executing line highlighted and auto-centered; code lines are capped at
41 characters so nothing scrolls sideways. Predict-next-cell mode hides
the next cell's value and quizzes the learner before revealing it.
State chips name the current cell, the cells it reads, and what the
state means in words; arrows show dependencies; the winning term of
the recurrence lights up each step. Desktop keeps the code column
sticky; phones get a fixed bottom step toolbar.

Tests: `node test.js` — executes every code snippet in Node and
python3 against known examples, checks family coverage, line lengths,
and banned phrases.
