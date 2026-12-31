# Puzzle HL Atlas — logic generalization suite

> **Status: Phase 3 (current).** This is an independent suite for the 60 logic
> puzzles. It does **not** replace the old 20-seed frozen manifest or its
> results, and the main site was not modified. Phase 3 adds the nine missing
> wide generators and a separately versioned v2 manifest covering all 60 logic
> tasks. The v1 manifest and all historical results are preserved. Current
> results are in `generalization/results_v1_phase3/` (v1 seed set),
> `generalization/results_v2/` (all 60 tasks) and `atlas/results/frozen_phase3/`;
> Phase 1/2 histories remain in `results/`, `results_postfix/`,
> `atlas/results/frozen/` and `atlas/results/frozen_postfix/`.

The old Atlas is a regression suite: its generators restrict sizes, clue
densities and solution geometry around the abilities of the current site
solvers. The 60 logic tasks still score 1,200/1,200 on that suite. This
directory adds two versions of a deliberately wider suite to measure
generalization and failure honestly. Phase 1 measured the solvers as they
were; Phase 2 fixed the correctness defects exposed by the 51-task suite;
Phase 3 adds the remaining nine tasks in v2 and reduces the remaining
timeouts with algorithmic search/pruning changes (no verifier or budget
changes).

| Suite | Manifest | Trials | Passed | Timeouts | Other |
|---|---|---:|---:|---:|---:|
| v1, same seed set as Phase 2 | `atlas-generalization-v1` | 510 | 471 | 39 | 0 |
| v2, all 60 logic tasks | `atlas-generalization-v2` | 600 | 534 | 64 | 2 (Ncells false no-solution) |
| Frozen, 67 tasks x 20 | `atlas/seeds.json` | 1,340 | 1,340 | 0 | 0 |

- **V1 suite (same-seed comparison):** 51 logic tasks, 10 fixed seeds each →
  **510 trials**. Manifest `generalization/seeds.json`, version
  `atlas-generalization-v1`, SHA-256 `8b9f549d1e59521042fb97a447bf6b81c4cd714c44b06c7197f56abdeac1031b`
  (`generalization/SEEDS.sha256`), byte-identical to Phase 2. Current v1
  results are `generalization/results_v1_phase3/` (471/510, 39 timeouts,
  0 invalid/no-solution). Historical Phase 1 pre-fix results are in
  `results/` (364/510) and Phase 2 post-fix results in `results_postfix/`
  (433/510).
- **V2 suite (current all-60 coverage):** all 60 logic tasks, 10 fixed seeds
  each → **600 trials**. Manifest `generalization/seeds_v2.json`, version
  `atlas-generalization-v2`, SHA-256 `c4bb543962dfb375b580a23317c394cfabdb837cfded9d4eb4b69c537fc45e94`
  (`generalization/SEEDS_v2.sha256`). Seeds use a separate v2 namespace
  (`puzzle-hl-atlas-generalization-v2:<id>:wide:<i>`). Raw results are
  `generalization/results_v2/` (534/600, 64 timeouts, 2 Ncells false
  no-solution, 0 invalid/no-solution elsewhere).
- **Generator audit:** [`AUDIT.md`](AUDIT.md) covers all 60 old generators,
  including the 19 that return one seed-invariant instance and the 4 files
  whose duplicate `generated()` definitions shadow the larger attempt.
- **Frozen results:** current Phase 3 rerun at
  `atlas/results/frozen_phase3/` (1,340/1,340); historical Phase 2
  `frozen_postfix/` and Phase 1 pre-fix `frozen/` are also 1,340/1,340. The
  frozen manifest (`atlas/seeds.json`) is unchanged.
- **Scope:** all 60 logic tasks now have wide modules in
  `generalization/puzzles/`. The nine added in Phase 3 are listed in the
  Phase 3 section and in AUDIT. The frozen suite remains the regression suite.

## Phase 3 (current): v2 coverage and timeout reductions

Date: 2026-12-31. The v1 51-task manifest and its historical results were not
modified. Phase 3 adds the nine missing wide generators in a separately
hashed v2 manifest and reduces the remaining v1 timeouts with algorithmic
search/pruning changes. No independent verifier was changed and no manifest
or internal solver timeout was raised.

### V2 manifest and coverage

- **Manifest:** `seeds_v2.json` / `SEEDS_v2.sha256`, version
  `atlas-generalization-v2`, all 60 logic tasks × 10 seeds = **600 trials**,
  SHA-256 `c4bb543962dfb375b580a23317c394cfabdb837cfded9d4eb4b69c537fc45e94`.
- The v1 manifest remains the 51-task `seeds.json` (`8b9f549d1e59521042fb97a447bf6b81c4cd714c44b06c7197f56abdeac1031b`), byte-identical
  after the v1 seed builder was pinned to the original 51 task ids. The nine
  v2-only modules are excluded from v1 and included only in v2.
- All 60 generator test files pass. In both the v1 and v2 harness runs every
  generated reference solution verified (`generated_verify`), so generation
  failures are zero. The generators never call a site solver.
- The nine new modules are all in `generalization/puzzles/`; no logic task is
  now left without a wide generator. Their construction families and limits
  are also described in [`AUDIT.md`](AUDIT.md).

| Task | Construction family | v2 passed | v2 timeouts | v2 other |
|---|---|---:|---:|---:|
| aqre | connected black growth hitting every 4-window; random guillotine regions | 9/10 | 1 | 0 |
| aquapelago | parity lattice + diagonal connectors; one clue per island | 10/10 | 0 | 0 |
| heteromino | random black cells; exact-cover I/L tromino tiling | 10/10 | 0 | 0 |
| onsen | one random loop; rooms grown from equal-length loop arcs | 3/10 | 7 | 0 |
| rippleeffect | random rooms; MRV value search with room/row/column constraints | 10/10 | 0 | 0 |
| shakashaka | local rule backtracking over 4x4..9x9 boards | 10/10 | 0 | 0 |
| shimaguni | random rooms; adjacency colouring + connected shading candidates | 10/10 | 0 | 0 |
| spiralgalaxies | random guillotine rectangle partition | 10/10 | 0 | 0 |
| statuepark | randomized non-touching placement of every piece; connected empties | 8/10 | 2 | 0 |

### Solver changes (Phase 3)

No independent verifier was changed, no rule was weakened, and the solver
timeout/solution limits were not raised.

| Task | Change | v1 Phase 2 | v1 Phase 3 |
|---|---|---:|---:|
| moonsun | region/symbol propagation + MRV cell branching | 0/10, 10 timeouts | 10/10, 0 timeouts |
| masyu | local-pair propagation + MRV; circle-neighbour rules | 2/10, 8 timeouts | 10/10, 0 timeouts |
| balanceloop | incremental clue arm-length intervals | 3/10, 7 timeouts | 9/10, 1 timeout |
| nagare | directed cell configs + precomputed wind-ray requirements | 3/10, 7 timeouts | 10/10, 0 timeouts |
| tren | incremental vehicle travel-distance bounds | 3/10, 7 timeouts | 10/10, 0 timeouts |

- Moonsun now uses region-type/symbol propagation and MRV cell branching
  instead of raw edge enumeration.
- Masyu now uses local-pair propagation and MRV cell branching, including the
  white/black circle neighbour rules missing from the old end-of-search check.
- Balance Loop now prunes with feasible arm-length intervals for every
  already-assigned clue.
- Nagare now chooses directed local flow configurations and precomputes the
  wind-ray requirements per cell.
- Tren now prunes with the sound empty-space interval around each placed
  clue-bearing vehicle.

The affected solvers were also checked against the 20 frozen seeds of each
task, and regression checks for previously failing wide seeds were added to
the task tests. Old tests: **67/67**. Generalization generator tests: **60/60**.

### V1 result (same 51-task seed set as Phase 2)

- Phase 2: **433/510 (84.9%)**, 77 timeouts, 0 correctness failures.
- Phase 3: **471/510 (92.4%)**, **39 timeouts**, **0 correctness failures**.
  Delta: **+38 passes and -38 timeouts**. **33 of 51** tasks pass 10/10.
  The five changed tasks are the ones in the table above; all other v1 task
  counts are unchanged.
- Remaining v1 timeouts (18 tasks, 39): balanceloop:1, battleship:2, chocobanana:1, doppelblock:2, fillomino:1, gokigen:1, haisu:3, haisuslow:4, kurotto:1, magnets:1, nanro:4, ncells:2, numberlink:2, nurikabe:3, skyscrapers:5, slitherlink:2, yajilin:3, yinyang:1.
- Current raw results: `results_v1_phase3/`. Phase 1 pre-fix `results/` and
  Phase 2 `results_postfix/` remain as historical records.

### V2 result (all 60 logic tasks)

**534/600 (89.0%) passed, 64 timeouts, 2 non-timeout failures (both Ncells
"found no solution"), 0 invalid solutions. 38 of 60 tasks pass 10/10.** The
nine new modules contribute **80/90** (10 timeouts, 0
other failures). Raw results are in `results_v2/`.

| Task | Passed | Timeouts | Other |
|---|---:|---:|---:|
| akari | 10/10 | 0 | 0 |
| aqre | 9/10 | 1 | 0 |
| aquapelago | 10/10 | 0 | 0 |
| aquarium | 10/10 | 0 | 0 |
| balanceloop | 8/10 | 2 | 0 |
| battleship | 10/10 | 0 | 0 |
| binairo | 10/10 | 0 | 0 |
| castlewall | 10/10 | 0 | 0 |
| cave | 10/10 | 0 | 0 |
| chocobanana | 9/10 | 1 | 0 |
| chocona | 10/10 | 0 | 0 |
| countryroad | 10/10 | 0 | 0 |
| doppelblock | 4/10 | 6 | 0 |
| easyas | 10/10 | 0 | 0 |
| fillomino | 8/10 | 2 | 0 |
| gokigen | 10/10 | 0 | 0 |
| haisu | 4/10 | 6 | 0 |
| haisuslow | 5/10 | 5 | 0 |
| hamle | 10/10 | 0 | 0 |
| hashi | 10/10 | 0 | 0 |
| heteromino | 10/10 | 0 | 0 |
| heyawake | 10/10 | 0 | 0 |
| hitori | 10/10 | 0 | 0 |
| hotaru | 9/10 | 1 | 0 |
| kakuro | 10/10 | 0 | 0 |
| kuromasu | 10/10 | 0 | 0 |
| kurotto | 10/10 | 0 | 0 |
| lits | 9/10 | 1 | 0 |
| magnets | 8/10 | 2 | 0 |
| masyu | 10/10 | 0 | 0 |
| minesweeper | 10/10 | 0 | 0 |
| moonsun | 10/10 | 0 | 0 |
| nagare | 10/10 | 0 | 0 |
| nanro | 9/10 | 1 | 0 |
| ncells | 7/10 | 1 | 2 |
| norinori | 10/10 | 0 | 0 |
| numberlink | 7/10 | 3 | 0 |
| nuribou | 6/10 | 4 | 0 |
| nurikabe | 8/10 | 2 | 0 |
| nurimisaki | 10/10 | 0 | 0 |
| onsen | 3/10 | 7 | 0 |
| rippleeffect | 10/10 | 0 | 0 |
| shakashaka | 10/10 | 0 | 0 |
| shikaku | 10/10 | 0 | 0 |
| shimaguni | 10/10 | 0 | 0 |
| skyscrapers | 6/10 | 4 | 0 |
| slitherlink | 8/10 | 2 | 0 |
| spiralgalaxies | 10/10 | 0 | 0 |
| starbattle | 10/10 | 0 | 0 |
| statuepark | 8/10 | 2 | 0 |
| stostone | 5/10 | 5 | 0 |
| sudoku | 10/10 | 0 | 0 |
| tapa | 10/10 | 0 | 0 |
| tatamibari | 10/10 | 0 | 0 |
| tents | 10/10 | 0 | 0 |
| tll | 10/10 | 0 | 0 |
| tren | 9/10 | 1 | 0 |
| yajilin | 5/10 | 5 | 0 |
| yajisankazusan | 10/10 | 0 | 0 |
| yinyang | 10/10 | 0 | 0 |

- Remaining v2 timeouts (22 tasks, 64): aqre:1, balanceloop:2, chocobanana:1, doppelblock:6, fillomino:2, haisu:6, haisuslow:5, hotaru:1, lits:1, magnets:2, nanro:1, ncells:1, numberlink:3, nuribou:4, nurikabe:2, onsen:7, skyscrapers:4, slitherlink:2, statuepark:2, stostone:5, tren:1, yajilin:5.
- The two non-timeout failures are Ncells seeds 920146654 and 1622457773.
  Their generated reference solutions verify. The site solver's row-major
  region search only attaches a cell to an already adjacent region; the wide
  generator's Hamiltonian-path regions can be U-shaped, so the solver's
  "no solution" is a completeness bug. Fixing it requires allowing a cell to
  join a region before its eventual connectivity is established (or a
  redesign); it was not changed in this pass. This is a solver limitation,
  not a generator failure.

### Frozen result

- Current Phase 3 rerun: **1,340/1,340** (`atlas/results/frozen_phase3/`).
- Phase 2 `atlas/results/frozen_postfix/` and Phase 1 pre-fix
  `atlas/results/frozen/` are also 1,340/1,340 and are preserved.
- The frozen manifest (`atlas/seeds.json`, SHA-256
  `6c48cae491476f28f7bd6839cb846d83fa38f06dd8b20c172eb02e1c238b5bf6`) was not
  changed.

### Remaining limitations and blockers

- **Ncells solver completeness:** the two v2 false no-solutions described
  above are a pre-existing solver limitation. They need a solver redesign;
  the wide generator is valid and its reference partition verifies.
- **Timeouts:** Haisu/HaisuSlow (3/4 v1 timeouts), Skyscrapers (5), and other
  unchanged tasks still need further solver work. Onsen's new generator is
  valid but the site solver times out on 7 of 10 v2 seeds; Statue Park adds 2
  and Aqre 1. These are recorded honestly rather than filtered.
- **Construction limits:** the new generators are real constructors but still
  restricted families (one-loop Onsen, rectangular Spiral Galaxies, a parity
  lattice for Aquapelago, random local-rule boards for Shakashaka, etc.).
  They are not solver-filtered; the detailed limits are in `AUDIT.md`.

## Phase 2 (historical): solver fixes and post-fix results

Date: 2026-12-31. The 51 wide generators and the v1 seed manifest are
unchanged. The vendored site solvers under `atlas/vendor/site-logic/js/` were
fixed; the independent verifiers were **not** changed. The old pre-fix wide
and frozen results are preserved.

### Correctness fixes

The pre-fix wide run had 41 non-timeout failures: 15 invalid solver outputs and
26 false "no solution" results. All 41 are gone in the post-fix run; every
remaining failure is a timeout. The source fixes were:

- **LITS** — the incremental 2x2 check only saw a monochrome block when the
  current tetromino supplied the last cell; two already adjacent placements
  could complete a block. Check all 2x2s containing the newly placed
  tetromino after placing all four cells. (Pre-fix invalid seeds: 4.)
- **Nuribou** — equal-size black components were only compared for adjacent
  directions around a white cell, missing opposite-side components. Compare
  all pairs. (5 invalid seeds.)
- **Castlewall** — a clue cell skipped the trigger check for directional and
  colour hints ending on it; numeric hints were therefore not always
  enforced. Check triggers at clue cells and add a final all-hints check.
  (5 invalid seeds.)
- **Heyawake** — the old white-run pruning counted room borders from the board
  edge to the first black cell (not part of the rule) while missing the border
  at the second black cell. Replaced it with the exact verifier rule between
  consecutive black cells. (7 false no-solution seeds, 1 invalid seed.)
- **Yajisan-Kazusan** — undecided cells used the same 0 value as unshaded
  cells, so clues were enforced before the cell's shade status was known;
  switched to an explicit undecided state and only force known-white arrows.
  (10 false no-solution seeds.)
- **Nurimisaki** — the clue lower bound counted known white cells beyond
  undecided cells, rejecting valid boards; stop the lower bound at the first
  undecided cell while keeping the upper bound. (8 false no-solution seeds.)
- **Country Road** — the isolated-empty branch restored `regionRemaining`
  twice, so after many backtracks the Int16 counter overflowed and the
  feasibility test falsely pruned valid branches. Removed the extra restore.
  (1 false no-solution seed.)
- **Yin Yang** — the known fixed-lower-cell monochrome-square bug had already
  been fixed by commit `0dbc097`; the wide run produced no invalid Yin Yang
  outputs. No further correctness change was needed in Phase 2.
- **Hotaru** — the solver/verifier corner-mark encoding mismatch was already
  handled in the wide adapter in Phase 1; no solver change was made.

### Performance improvements (no timeout budgets raised)

- **Cave** — added sound clue lower/upper feasibility and potential
  cave/wall-connectivity pruning. Wide pass rate 3/10 → 10/10
  (timeouts 7 → 0).
- **Haisu / Haisu Slow** — Warnsdorff neighbour ordering, early goal-entry
  skip, and region leave/complete feasibility pruning. Haisu 1/10 → 7/10
  (timeouts 9 → 3); Haisu Slow 1/10 → 6/10 (timeouts 9 → 4).
- **Yin Yang** — sound incremental connectivity pruning for both colours.
  3/10 → 9/10 (timeouts 7 → 1).
- Experiments on Skyscrapers (forward checking) and Moonsun (symbol
  feasibility) did not improve results and were reverted; they are not in the
  final code. No internal solver timeout or manifest timeout was extended.
  The remaining timeouts are at the solvers' existing internal limits or the
  harness's per-task hard limit and need further algorithmic work.

### Post-fix wide result

| Metric | Count |
|---|---:|
| Trials | 510 |
| Passed (valid solver solution) | **433 / 510 (84.9%)** |
| Timeouts | 77 |
| Other failures | 0 |
| Generation timeouts | 0 |

29 of 51 tasks now pass 10/10. The only remaining 0/10 task is `moonsun`.
The full pre-fix vs post-fix per-task table is below. `Pre other`/`Post other`
count invalid-solution and no-solution failures; single-seed changes on
unmodified, timeout-limited tasks can be run-to-run timing variance.

| Task | Pre-fix pass | Pre timeouts | Pre other | Post-fix pass | Post timeouts | Post other |
|---|---:|---:|---:|---:|---:|---:|
| akari | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| aquarium | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| balanceloop | 3/10 | 7 | 0 | 3/10 | 7 | 0 |
| battleship | 8/10 | 2 | 0 | 8/10 | 2 | 0 |
| binairo | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| castlewall | 5/10 | 0 | 5 | 10/10 | 0 | 0 |
| cave | 3/10 | 7 | 0 | 10/10 | 0 | 0 |
| chocobanana | 9/10 | 1 | 0 | 9/10 | 1 | 0 |
| chocona | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| countryroad | 9/10 | 0 | 1 | 10/10 | 0 | 0 |
| doppelblock | 8/10 | 2 | 0 | 8/10 | 2 | 0 |
| easyas | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| fillomino | 9/10 | 1 | 0 | 9/10 | 1 | 0 |
| gokigen | 9/10 | 1 | 0 | 9/10 | 1 | 0 |
| haisu | 1/10 | 9 | 0 | 7/10 | 3 | 0 |
| haisuslow | 1/10 | 9 | 0 | 6/10 | 4 | 0 |
| hamle | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| hashi | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| heyawake | 1/10 | 1 | 8 | 10/10 | 0 | 0 |
| hitori | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| hotaru | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| kakuro | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| kuromasu | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| kurotto | 8/10 | 2 | 0 | 9/10 | 1 | 0 |
| lits | 6/10 | 0 | 4 | 10/10 | 0 | 0 |
| magnets | 9/10 | 1 | 0 | 9/10 | 1 | 0 |
| masyu | 2/10 | 8 | 0 | 2/10 | 8 | 0 |
| minesweeper | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| moonsun | 0/10 | 10 | 0 | 0/10 | 10 | 0 |
| nagare | 3/10 | 7 | 0 | 3/10 | 7 | 0 |
| nanro | 6/10 | 4 | 0 | 6/10 | 4 | 0 |
| ncells | 8/10 | 2 | 0 | 8/10 | 2 | 0 |
| norinori | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| numberlink | 8/10 | 2 | 0 | 8/10 | 2 | 0 |
| nuribou | 5/10 | 0 | 5 | 10/10 | 0 | 0 |
| nurikabe | 7/10 | 3 | 0 | 7/10 | 3 | 0 |
| nurimisaki | 2/10 | 0 | 8 | 10/10 | 0 | 0 |
| shikaku | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| skyscrapers | 4/10 | 6 | 0 | 5/10 | 5 | 0 |
| slitherlink | 8/10 | 2 | 0 | 8/10 | 2 | 0 |
| starbattle | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| stostone | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| sudoku | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| tapa | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| tatamibari | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| tents | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| tll | 10/10 | 0 | 0 | 10/10 | 0 | 0 |
| tren | 3/10 | 7 | 0 | 3/10 | 7 | 0 |
| yajilin | 6/10 | 4 | 0 | 7/10 | 3 | 0 |
| yajisankazusan | 0/10 | 0 | 10 | 10/10 | 0 | 0 |
| yinyang | 3/10 | 7 | 0 | 9/10 | 1 | 0 |
| **Total** | **364/510** | **105** | **41** | **433/510** | **77** | **0** |


### Frozen suite

Post-fix frozen results: **1,340 / 1,340** (all 60 logic + 7 space tasks),
identical to the pre-fix run. Post-fix raw data is in
`atlas/results/frozen_postfix/`; the pre-fix record remains in
`atlas/results/frozen/`.

### Tests

Both suites pass after the fixes: the original `node tests/run_all.js` 67/67
files and `node generalization/tests/run_all.js` 51/51 files. New
`tests/_solver_regressions.js` checks all raw solutions (not just the first)
for the previously invalid/no-solution wide seeds, and the timeout fixtures
were updated to still-hard wide instances because the improved solvers now
solve the old fixtures before the fake-clock check.

## Phase 1 pre-fix result (historical, preserved)

This is the pre-fix wide run from commit `0203bb9`; it is retained, not current.

| Metric | Count |
|---|---:|
| Trials | 510 |
| Passed (valid solver solution) | **364 / 510 (71.4%)** |
| Timeouts (site-internal or parent hard timeout) | 105 |
| Other failures | 41 |
| — invalid solution returned by the solver | 15 |
| — solver reported no solution (without timeout) | 26 |

All 510 generators completed; there were **0 generation timeouts**.

Two tasks scored **0/10**: `moonsun`, `yajisankazusan`. No solver code was
fixed in this phase. Examples of the observed failure modes:

- **Timeouts**: Balance Loop, Cave, Haisu/Haisu Slow, Masyu, Moonsun, Nagare,
  Tren, Yin Yang, etc. Some site solvers have their own 3.5 s timeouts; 14
  trials additionally exceeded the per-task hard solver timeout and were killed.
- **Invalid returned solutions**: LITS returned a 2×2 shaded block on 4;
  Nuribou returned equal-size black components that touch the same white cell
  on 5; Castlewall returned solutions violating directional clues on 5;
  Heyawake returned one too-many-room-boundaries solution.
- **No solution reported**: Yajisan-Kazusan 0/10 (the wide generator
  deliberately stops avoiding the clue directions the old generator skipped),
  Nurimisaki 8, Heyawake 7, Country Road 1.

**Hotaru adapter note.** The site Hotaru solver labels corner path tiles by
their two grid-edge directions, while the frozen verifier's `nextDirs()`
expects travel directions. The old frozen 4×4 loop had no intermediate
corner, so the mismatch was latent. The wide Hotaru adapter re-labels those
corner tiles (the path itself is not changed and the unchanged verifier still
judges the result). A development run before this normalization showed
`solver solution rejected: invalid path mark` on all ten wide Hotaru boards;
after normalization the same solver output is accepted. The Phase 1 pre-fix run below used the normalized adapter. This is an adapter-format normalization, not a
solver fix. The frozen 4×4 Hotaru data is untouched.

The per-task breakdown is below. `timeouts` counts both site-internal
timeouts and parent hard kills; `other` counts invalid-solution and no-solution
failures.

| Task | Passed | Timeouts | Other failures |
|---|---:|---:|---:|
| akari | 10/10 | 0 | 0 |
| aquarium | 10/10 | 0 | 0 |
| balanceloop | 3/10 | 7 | 0 |
| battleship | 8/10 | 2 | 0 |
| binairo | 10/10 | 0 | 0 |
| castlewall | 5/10 | 0 | 5 |
| cave | 3/10 | 7 | 0 |
| chocobanana | 9/10 | 1 | 0 |
| chocona | 10/10 | 0 | 0 |
| countryroad | 9/10 | 0 | 1 |
| doppelblock | 8/10 | 2 | 0 |
| easyas | 10/10 | 0 | 0 |
| fillomino | 9/10 | 1 | 0 |
| gokigen | 9/10 | 1 | 0 |
| haisu | 1/10 | 9 | 0 |
| haisuslow | 1/10 | 9 | 0 |
| hamle | 10/10 | 0 | 0 |
| hashi | 10/10 | 0 | 0 |
| heyawake | 1/10 | 1 | 8 |
| hitori | 10/10 | 0 | 0 |
| hotaru | 10/10 | 0 | 0 |
| kakuro | 10/10 | 0 | 0 |
| kuromasu | 10/10 | 0 | 0 |
| kurotto | 8/10 | 2 | 0 |
| lits | 6/10 | 0 | 4 |
| magnets | 9/10 | 1 | 0 |
| masyu | 2/10 | 8 | 0 |
| minesweeper | 10/10 | 0 | 0 |
| moonsun | 0/10 | 10 | 0 |
| nagare | 3/10 | 7 | 0 |
| nanro | 6/10 | 4 | 0 |
| ncells | 8/10 | 2 | 0 |
| norinori | 10/10 | 0 | 0 |
| numberlink | 8/10 | 2 | 0 |
| nuribou | 5/10 | 0 | 5 |
| nurikabe | 7/10 | 3 | 0 |
| nurimisaki | 2/10 | 0 | 8 |
| shikaku | 10/10 | 0 | 0 |
| skyscrapers | 4/10 | 6 | 0 |
| slitherlink | 8/10 | 2 | 0 |
| starbattle | 10/10 | 0 | 0 |
| stostone | 10/10 | 0 | 0 |
| sudoku | 10/10 | 0 | 0 |
| tapa | 10/10 | 0 | 0 |
| tatamibari | 10/10 | 0 | 0 |
| tents | 10/10 | 0 | 0 |
| tll | 10/10 | 0 | 0 |
| tren | 3/10 | 7 | 0 |
| yajilin | 6/10 | 4 | 0 |
| yajisankazusan | 0/10 | 0 | 10 |
| yinyang | 3/10 | 7 | 0 |
| **Total** | **364/510** | **105** | **41** |

### What the numbers mean

- A pass means the **unchanged** site solver returned some solution that the
  independent verifier accepted. Uniqueness is not required (same convention
  as the old suite). The generator's reference solution is never passed to
  the solver.
- The old frozen suite remains 1,340/1,340; the wide suite scored 364/510
  pre-fix and 433/510 post-fix. These are different instance distributions
  and are not directly comparable; the difference is the point.
- The suite is not exhaustive. Wide constructors still use restricted
  construction families (loops grown by detours, Latin-square families,
  guillotine rooms, path-shaped Ncells regions, etc.); these are documented in
  `AUDIT.md` and in each module's header. Those are construction limits, not
  filtering by solver success.

## Independence and protocol

The wide generators follow the same contract as `atlas/SPEC.md`:

1. `generate(seed)` is deterministic. It constructs a reference solution and
   an instance **without** calling a solver. Failed construction attempts are
   retried using only constructor/verifier criteria, never the site solver's
   result.
2. The harness deep-clones the instance and passes only the instance to
   `solve`. It never passes the reference solution or the seed.
3. `verify(instance, solution)` is the independent rule verifier inherited
   from the task module. Where the old adapter searched for a valid solution
   among the solver's outputs (Yin Yang) or rejected an invalid first output
   before returning (Sudoku), the wide adapter returns the solver's first
   output unmodified and lets the verifier judge it.
4. Each trial runs in a fresh Node process. Generation and solving have
   separate budgets: generation has a 60 s allowance, and the declared
   per-task solve timeout starts only after generation writes a phase marker.
   A killed or crashed trial is recorded as a failure with its phase.

## Commands

From `atlas/generalization/` (Node 18+; stdlib only, no npm dependencies):

```bash
node make_seeds.js                    # regenerate v1 seeds.json + SEEDS.sha256
node make_seeds_v2.js                 # regenerate v2 seeds_v2.json + SEEDS_v2.sha256
node tests/run_all.js                 # generator tests, all 60 task files
node harness.js --jobs 4 --outdir results_v1_phase3              # v1, 51 x 10
node harness.js --manifest seeds_v2.json --jobs 4 --outdir results_v2  # v2, 60 x 10
```

The v1 and v2 manifests are separate; `--manifest` selects the seed manifest
and the harness records its SHA-256 in every result file. Do not point a rerun
at the historical `results/`, `results_postfix/`, or `atlas/results/frozen*`
directories unless you intend to replace those records.

`node tests/run_all.js akari cave` runs selected task tests. The generator
tests check three development seeds (101, 202, 303) for: generated solution
verifies, generation is deterministic, at least one tampered solution is
rejected, and generation makes no site-solver calls (the solver export is
stubbed to throw during the test). They do not require the site solver to
succeed — requiring that would reintroduce solver-based filtering.

## Files

- `puzzles/<id>.js` — wide generator plus inherited solver adapter/verifier metadata (60 modules).
- `tests/<id>.test.js` — generator test wrapper; `tests/_runner.js` is the shared body.
- `seeds.json`, `SEEDS.sha256` — v1 fixed 10-seed manifest for the original 51 tasks.
- `seeds_v2.json`, `SEEDS_v2.sha256` — v2 fixed 10-seed manifest for all 60 tasks.
- `make_seeds.js`, `make_seeds_v2.js` — manifest builders; `harness.js`, `run_trial.js` — isolated trial harness.
- `results/` — historical Phase 1 pre-fix raw per-trial JSON + summary (preserved).
- `results_postfix/` — historical Phase 2 post-fix raw per-trial JSON + summary (preserved).
- `results_v1_phase3/` — current Phase 3 v1 (51-task) raw results.
- `results_v2/` — current v2 (all 60 tasks) raw results.
- `../results/frozen/`, `../results/frozen_postfix/`, `../results/frozen_phase3/` — historical pre-fix, Phase 2 and Phase 3 frozen runs.
- `tests/_solver_regressions.js` — wide-suite regression checks for the Phase 2 and Phase 3 solver fixes.
- `../vendor/site-logic/js/` — vendored site solvers with the Phase 2/3 fixes (main site untouched in Phase 3).
- `AUDIT.md` — all 60 old logic generators, restrictions, and wide-suite status.
- `lib/` — loader, seed derivation, construction helpers.

## Previously excluded tasks (now in v2)

The nine tasks that v1 left out — `aqre`, `aquapelago`, `heteromino`, `onsen`,
`rippleeffect`, `shakashaka`, `shimaguni`, `spiralgalaxies`, `statuepark` —
now have wide generators in `generalization/puzzles/` and are part of the v2
result. They are not part of the v1 510-trial result because v1 is preserved
as a historical seed set. Their v2 outcomes and construction limits are in the
Phase 3 section and in `AUDIT.md`. No logic task is left without a wide
generator.
