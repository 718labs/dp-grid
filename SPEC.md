# DP Grid — SPEC

Live: https://718labs.github.io/dp-grid/ (assets `?v=3` as of Dec 19, 2026)

## Purpose / audience
Dynamic-programming visualizer for interview prep: watch the DP table fill one cell at a time. Audience: candidates who find DP abstract; the grid shown concretely, one step at a time.

## Feature set (as built)
- 12 problems: 0/1 Knapsack, Edit Distance, LCS, Coin Change, Unique Paths (click cells to toggle obstacles), LIS, House Robber, Min Path Sum (click cells to cycle costs), Word Break, Decode Ways, LPS, Partition Equal Subset Sum.
- Each: interview-style statement (pattern tag, example, constraints, recognition signals, complexity incl. space optimization), recurrence display, source cells outlined, arithmetic narration per cell, backtrack step reconstructing the answer.
- Family layer: problems grouped into 7 families (1D decision, knapsack, 2D strings, grid paths, subsequence, interval, segmentation), each with concept intro (state, transition) and recognition patterns tied to concrete problem wording. One global language note (Python `@lru_cache` vs JS manual memo / stack depth).
- Real code in three stages per problem — brute-force recursion → memoized → tabulation — in JavaScript and Python, stage + language toggles, executing line highlighted and auto-centered, lines <=41 chars.
- Predict-next-cell mode: hides next cell value, learner predicts, feedback + running score.
- State chips (row/col, cells read with values, "dp[i][j] means…" in words), dependency arrows from source cells, winning recurrence term lights up per step.
- Sticky simultaneous layout: desktop sticky code column; phone fixed bottom step toolbar. Editable inputs, randomize, play/pause, speed, keyboard.

## Design / UX rules (718labs family)
- Responsive, modern, clean design; phone-first.
- Dark Grid family look where applicable; PNG favicon/apple-touch-icon (Safari ignores SVG-only favicons).
- No horizontal scrolling for code/content on a 360px phone; short code lines (<=41 chars) where code is shown.
- Content voice: plain, specific, no AI tells. Banned: "wearing a costume", "wearing [x]'s clothes", "in disguise" and that cute-metaphor family; verbal tics ("here's the thing", "the whole ___", "sit with that"); em-dash overuse; antithesis as a default move.

## Tech constraints
- Static site, vanilla JS, no build step, zero external requests.
- Deploy: GitHub Pages from `main` root under 718labs; relative paths only.

## Monetization stance
Free tool (distribution). Paid layer, if any, shared across Grid suite: progress/review queue, cohort use. Predict mode + family layer are the outcome-changing features.

## Tests
`node test.js` — executes every code snippet in Node and python3 against known examples + edge cases, family coverage, line lengths, banned phrases.

## Open / next
- Recursion-tree view for 2–3 problems, state-definition trainer, family "next rung" ladder links (proposed, not approved).
- Recurrence winning-term detection keys off narration wording; keep in sync if narration changes.
