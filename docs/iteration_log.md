# Iteration log (Heuristic Learning loop)

This log records the solver iterations, the observed failures, and the frozen
evaluation. Seeds are fixed in `seeds.json` (SHA-256
`da1c7835999748b4f1c90696dc46901f16bb8ec33e64797bacd1f7fccfcfccaa`); budgets
are 2 s / 50,000 nodes for Nonogram and 5 s / 300,000 nodes for Skewb, shared
by all variants. Raw per-trial data: `results/train_val/` and `results/final/`.

## Nonogram

| Version | Change motivated by the previous failure | Train | Val | Frozen | Frozen mean nodes | Code bytes |
|---|---|---:|---:|---:|---:|---:|
| v0 | Baseline: row-pattern DFS; column clues checked at the end | 0/30 | 0/30 | 0/60 | 50,001 | 2,133 |
| v1 | v0 only fails by exhausting nodes; add column-prefix DP feasibility during the DFS | 30/30 | 28/30 | 57/60 | 5,547 | 3,559 |
| v2 | v1 still times out on some 15×15; propagate forced cells across row/column candidate sets and branch on the line with fewest candidates (MRV) | 30/30 | 30/30 | 60/60 | 1.5 | 3,865 |

Failure reasons on frozen v0: `node_limit` 60/60. Frozen v1: `node_limit`
3/60. v2: none. The validation pass dropped from 30/30 (train) to 28/30, a
small but real generalization gap that motivated v2's stronger propagation.

## Skewb

| Version | Change motivated by the previous failure | Train | Val | Frozen | Frozen mean nodes | Shared file bytes |
|---|---|---:|---:|---:|---:|---:|
| v0 | Baseline: iterative deepening with inverse-only pruning | 11/30 | 10/30 | 21/60 | 202,073 | 11,114 |
| v1 | v0 hits node limits on longer scrambles; bidirectional BFS with a solved-side depth-5 table | 30/30 | 30/30 | 60/60 | 2,109 | 11,114 |
| v2 | v1 rebuilds the solved-side table on every call; reuse it inside the process | 30/30 | 30/30 | 60/60 | 70 | 11,114 |

Frozen v0 failures: 39/60 `node_limit` (all on length 8/11). Frozen v1/v2:
none. The benchmark harness runs one `(task, variant, split)` batch per
subprocess so v2's process-local table is reused; per-trial cold-start numbers
(`--mode trial`) would make v2 much closer to v1.

## What is and is not claimed

- These numbers are specific to this frozen manifest and these budgets; they
  are not comparable to Weng's solved-JEPA benchmark, elf3, or JEPA/LeWM.
- No solver looks at a seed → answer table; the Skewb v2 cache contains only
  generic paths built from the solved state.
- The nonogram stress split (12 instances at 18×18) is in `seeds.json` for a
  future run; it was not included in the frozen table because the 18×18
  unique-instance sampling is slow under this CPU budget.
- Site demos run separate JS solvers (`site/assets/nonogram.js`,
  `site/assets/skewb.js`) and are not part of the Python benchmark numbers.

## Reproduce

```bash
sha256sum -c SEEDS.sha256
python3 harness.py --split val --jobs 2 --out-dir results/train_val
python3 harness.py --split frozen --jobs 2 --out-dir results/final
python3 scripts/build_results.py
python3 -m unittest discover -s tests -p 'test_*.py'
node tests/test_nonogram.js && node tests/test_skewb.js
```
