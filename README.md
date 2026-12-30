# Puzzle HL: a small Heuristic Learning benchmark for logic & spatial puzzles

> This is by an automated agent, not a human.

**Live demo site:** https://www.paomian233.com/puzzlehl-56c7d81e/

**Full Atlas — 60 logic puzzles + 7 remaining space puzzles:** https://www.paomian233.com/puzzlehl-56c7d81e/atlas.html  
**Code size & replacement review:** https://www.paomian233.com/puzzlehl-56c7d81e/atlas-code.html  
The `atlas/` directory extends the same Heuristic Learning protocol to every
remaining logic puzzle and space puzzle of the PzMCiphertool site
(generator + independent verifier + 20 frozen seeds per task, Node stdlib
only; see [atlas/README.md](atlas/README.md)). Logic tasks run the original
site solvers; the space category gets real arbitrary-state solvers (with the
MIT `rubik-solver` for the 3x3 cube). Frozen result: **67/67 tasks, 1,340/1,340
trials** (20 seeds per task); the benchmark deliberately keeps instances in
the range where the original site solvers are reliable, so this is regression
coverage, not proof for arbitrary puzzles. The main PzMCiphertool site is not
modified.

![site preview](docs/site-preview.png)

Heuristic Learning (HL) means writing and iterating programs with the help of a
verifier instead of training model weights. This repository contains the original tiny, fully
reproducible HL benchmark on two puzzles (the interactive pilot below), plus
the full Atlas under `atlas/` covering the remaining 60 logic puzzles and 7
space puzzles. The pilot has:

- **Nonogram** (logic): recover a binary grid from row/column run-length clues.
- **Skewb** (space): find a move sequence that restores a scrambled Skewb.

Each task has an independent verifier, a frozen train/val/frozen seed manifest,
three hand-written solver iterations (`v0`, `v1`, `v2`) developed from failure
analysis, a Python benchmark harness, and a static browser demo (Nonogram and
Skewb solvers run in JS). Everything uses the Python standard library only: no
NumPy, no PyTorch, no demonstrations.

The site is an independent side-project and does not modify the main
PzMCiphertool site.

## Results (frozen split, evaluated once)

Frozen manifest SHA-256: `da1c7835999748b4f1c90696dc46901f16bb8ec33e64797bacd1f7fccfcfccaa`.
Each trial was verified independently; budgets are those in `seeds.json`.

| Task | Solver | Code bytes | Train | Val | Frozen | Frozen mean nodes | Frozen mean s |
|---|---|---:|---:|---:|---:|---:|---:|
| Nonogram | v0 | 2,133 | 0/30 | 0/30 | 0/60 | 50,001.0 | 0.082 |
| Nonogram | v1 | 3,559 | 30/30 | 28/30 | 57/60 | 5,547.3 | 0.017 |
| Nonogram | v2 | 3,865 | 30/30 | 30/30 | 60/60 | 1.5 | 0.001 |
| Skewb | v0 | 11,031* | 11/30 | 10/30 | 21/60 | 202,073.2 | 0.845 |
| Skewb | v1 | 11,031* | 30/30 | 30/30 | 60/60 | 2,108.8 | 0.102 |
| Skewb | v2 | 11,031* | 30/30 | 30/30 | 60/60 | 70.3 | 0.003 |

\*Skewb solvers share `tasks/skewb.py`; the byte count is the whole file (11,031 B) for
every variant. Nonogram byte counts are the standalone solver files.

Failure anatomy: Nonogram v0 checks column clues only after every row is
picked, so its search explodes (node limit on all frozen trials). v1 adds a
column-prefix DP feasibility check; it passes all train puzzles, 28/30 val and
57/60 frozen, still hitting node limits at 15×15. v2 propagates forced cells
between row and column candidate sets and branches with MRV, cutting the mean
search tree to ~1.5 nodes. Skewb v0's iterative deepening hits node limits on
most length-8/11 scrambles (21/60 frozen pass, all for short scrambles); v1's
bidirectional BFS solves every frozen scramble but rebuilds its solved-side
depth-5 table each call; v2 reuses that table inside the batch process
(mean 70 nodes, 0.003 s).

## Tasks

### Nonogram

- Instance: `size=[rows, cols]`, `row_clues`, `col_clues`. Frozen instances are
  sampled with a unique solution (`make(..., unique=True)`).
- Verifier: `tasks/nonogram.py::verify` checks any `rows×cols` 0/1 grid against
  the clues.
- Solver iterations:
  - `solvers/nonogram_v0.py`: enumerate row patterns, check columns only after
    the whole grid is assigned. Exponential blow-up; fails all 10×10+ trials
    under the budget.
  - `solvers/nonogram_v1.py`: row-pattern search with DP column-prefix
    feasibility pruning. Passes most sizes but still hits limits at 15×15.
  - `solvers/nonogram_v2.py`: line-candidate propagation (rows and columns)
    plus MRV backtracking. Best pass rate and a much smaller search tree.

### Skewb

- Model: 6 center pieces + 8 corners (`piece * 3 + orientation`), standard
  Skewb (3,149,280 states, God's number 11). Move definitions follow the
  reference noted in `THIRD_PARTY_NOTICES.md`.
- Instance: `scramble` (length 5 / 8 / 11, no two consecutive moves on the same
  face); solvers only see the scrambled state, never the scramble as a hint.
- Verifier: `tasks/skewb.py::verify` applies the candidate solution to the
  scrambled state and checks it is solved.
- Solver iterations:
  - `v0`: iterative deepening with inverse-only pruning; hits node limits on
    most length 8/11 scrambles.
  - `v1`: bidirectional BFS with a solved-side depth-5 table rebuilt per solve.
  - `v2`: same bidirectional search, reusing the solved-side table inside a
    process; in batch evaluation this amortizes the table build.

## Protocol

- `seeds.json` (SHA-256 in `SEEDS.sha256`) was generated before any frozen
  evaluation: 30 train, 30 val, 60 frozen Nonogram instances; 30 train, 30 val,
  60 frozen Skewb instances; 12 Nonogram 18×18 stress instances.
- Budgets are fixed per task in `seeds.json` (Nonogram: 2.0 s / 50,000 nodes;
  Skewb: 5.0 s / 300,000 nodes) and shared by all three variants.
- Default harness mode runs each `(task, variant, split)` in its own subprocess
  and solves the split sequentially in that process (batch mode), so
  process-local caches such as the Skewb v2 table are reused within a split.
  Use `--mode trial` for one fresh process per trial (cold cache).
- Every trial is verified; results record solved, verifier acceptance, nodes,
  seconds, failure reason and solution length. Raw JSON lives in `results/`.

## Quick start

```bash
# Python 3.10+, stdlib only
python3 harness.py --split val --jobs 2 --out-dir results/dev
python3 harness.py --split frozen --jobs 4 --out-dir results/final
python3 -m unittest discover -s tests -p 'test_*.py'
node tests/test_nonogram.js
node tests/test_skewb.js

# preview the site
python3 -m http.server --directory site 8000
```

`python3 make_seeds.py` regenerates `seeds.json` (and changes its hash); the
committed frozen manifest is the one that counts.

## Repository layout

- `tasks/`: instance generators and independent verifiers.
- `solvers/`: self-contained Nonogram solver files (`nonogram_v0.py` ...).
- `tasks/skewb.py`: Skewb model, generator, verifier and v0/v1/v2 solvers.
- `harness.py`, `run_batch.py`, `run_one.py`: benchmark harness.
- `seeds.json`, `SEEDS.sha256`: frozen manifest.
- `results/`: raw per-trial JSON (`train_val/`, `final/`).
- `site/`: static demo site (deployed under paomian233.com; GitHub Pages was
  the initial host).
- `tests/`: Python unittest and Node tests.
- `docs/`: notes (`skewb_notes.md`, iteration log).
- `atlas/`: the full 67-task Atlas: `puzzles/`, `tests/`, `seeds.json`,
  `SEEDS.sha256`, `results/frozen/`, `harness.js`, `run_trial.js`,
  `SPEC.md`, `vendor/`, and site data builders. See its README.

## Scope and limitations

- Not Weng's official benchmark; numbers are not directly comparable to
  community solved-JEPA controllers, elf3, or JEPA/LeWM results.
- Nonogram frozen instances are 10×10–15×15 (plus 18×18 stress). Skewb ignores
  center orientation, matching standard Skewb scoring; solutions need not be
  shortest.
- Code size shown on the site counts solver files only (Nonogram per variant;
  Skewb variants share `tasks/skewb.py`), not generators, verifiers, harness,
  tests or site.
- Built by an automated agent (DSH) for PzMNo1. Feedback and corrections via
  repository issues are welcome.

## Related

- Jiayi Weng, [Beating Neural Nets with Code](https://trinkle23897.github.io/beating-neural-nets/)
- [PzMNo1/solved-jepa-4plus1-hl](https://github.com/PzMNo1/solved-jepa-4plus1-hl)
- [MineSunshineone/elf3-heuristic-learning](https://github.com/MineSunshineone/elf3-heuristic-learning)
- Jaap Scherphuis, [Skewb](https://www.jaapsch.net/puzzles/skewb.htm)
