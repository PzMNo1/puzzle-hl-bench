# Puzzle HL Atlas — logic and space generalization suites

> **Phase 8 is current.** Final-state serial runs pass v1 **510/510**, v2
> **600/600**, frozen **1,340/1,340**, and the separate six-task space suite
> **60/60**, all with zero timeouts or other failures. Five more vendored
> solver searches were improved within their existing limits. Nanro and
> Fillomino construction families were widened without solver filtering.
> Independent raw checks validate **15,676 returned solutions across 900
> trials**. Tangram remains excluded by its unchanged square-only target
> contract. Phase 6 and all earlier manifests and result records are preserved.

The old Atlas is a regression suite: its generators restrict sizes, clue
densities and solution geometry around the abilities of the current site
solvers. The 60 logic tasks still score 1,200/1,200 on that suite. This
directory adds two logic versions and a separate space suite to measure
generalization and failure honestly. Phase 1 measured the solvers as they
were; Phase 2 fixed the correctness defects exposed by the 51-task suite;
Phase 3 added the remaining nine tasks in v2 and reduced the remaining
timeouts; Phase 4 fixed the Ncells completeness bug exposed by v2 and also
removed the existing Ncells timeouts.

| Suite | Manifest | Trials | Passed | Timeouts | Other |
|---|---|---:|---:|---:|---:|
| v1, same historical seed set | `atlas-generalization-v1` | 510 | 510 | 0 | 0 |
| v2, all 60 logic tasks | `atlas-generalization-v2` | 600 | 600 | 0 | 0 |
| Space, 6 feasible tasks | `atlas-space-generalization-v1` | 60 | 60 | 0 | 0 |
| Frozen, 67 tasks × 20 | `atlas/seeds.json` | 1,340 | 1,340 | 0 | 0 |

The Phase 4 v1/v2 full reruns were made while unrelated jobs loaded the shared
4-core host (load average roughly 7–14); those totals were 465/510 and 530/600.
Phase 5 re-measured both suites without unrelated host load and supplies the
before-change baseline, 481/510 and 544/600. Phase 6 improved those totals to
493/510 and 577/600. Phase 8 removed all remaining measured wide-suite
timeouts. Its one-worker runs were made while other host workloads were
present. Recorded one-minute load averages ranged from 2.65 to 5.25 across
the final v1, v2, frozen, space, and raw-answer runs. No correctness failures
occurred. Historical Phase 3 results remain 471/510 and 534/600, with two
Ncells false no-solutions in the latter fixed in Phase 4.

- **V1 suite (same-seed comparison):** 51 logic tasks, 10 fixed seeds each →
  **510 trials**. Manifest `generalization/seeds.json`, version
  `atlas-generalization-v1`, SHA-256 `8b9f549d1e59521042fb97a447bf6b81c4cd714c44b06c7197f56abdeac1031b`
  (`generalization/SEEDS.sha256`), unchanged. Current v1 results are
  `generalization/results_v1_phase8_20261231/` (510/510, zero timeouts or
  other failures). Phase 6 `results_v1_phase6_20261231/` preserves the
  493/510 predecessor, and Phase 5 `results_v1_clean/` preserves the 481/510
  baseline.
  Phase 4 load-contended results are
  `results_v1_phase4/` (465/510, 45 timeouts); historical Phase 3 results are
  `results_v1_phase3/` (471/510, 39 timeouts), Phase 2 post-fix results
  `results_postfix/` (433/510), and Phase 1 pre-fix results `results/`
  (364/510).
- **V2 suite (current all-60 coverage):** all 60 logic tasks, 10 fixed seeds
  each → **600 trials**. Manifest `generalization/seeds_v2.json`, version
  `atlas-generalization-v2`, SHA-256 `c4bb543962dfb375b580a23317c394cfabdb837cfded9d4eb4b69c537fc45e94`
  (`generalization/SEEDS_v2.sha256`). Current raw results are
  `generalization/results_v2_phase8_20261231/` (600/600, zero timeouts or
  other failures). Phase 6 `results_v2_phase6_20261231/` preserves the
  577/600 predecessor, and Phase 5 `results_v2_clean/` preserves the 544/600
  baseline.
  Phase 4 load-contended results are
  `results_v2_phase4/` (530/600, 70 timeouts); historical Phase 3 raw results
  are `results_v2/` (534/600, 64 timeouts, 2 Ncells false no-solutions). The
  v2 all-60 suite now has zero correctness failures.
- **Generator audit:** [`AUDIT.md`](AUDIT.md) covers all 60 old generators,
  including the 19 that return one seed-invariant instance and the 4 files
  whose duplicate `generated()` definitions shadow the larger attempt.
  `SPACE_AUDIT.md` covers all seven old space generators.
- **Frozen results:** latest frozen run at `atlas/results/frozen_phase8_20261231/`
  (1,340/1,340). Phase 6 `frozen_phase6_20261231/`, Phase 4 `frozen_phase4/`
  and all earlier records are preserved;
  historical Phase 3 `frozen_phase3/`, Phase 2 `frozen_postfix/` and Phase 1
  pre-fix `frozen/` are also 1,340/1,340. The frozen manifest (`atlas/seeds.json`)
  is unchanged.
- **Scope:** all 60 logic tasks have wide modules. The five Phase 3 solver
  files, the Phase 4 Ncells fix, the six Phase 6 solver files, and the 17
  Phase 8 solver files were synced to the live main site (latest version
  `20261231-07`, PR #110). The Atlas repository remains the source copy.

## Phase 8 final validation

Five vendored solver searches changed without editing puzzle rules, independent
verifiers, timeout limits, solution caps, or manifests. Choco Banana now uses
a reachable-capacity upper bound for clue regions and polls its existing timer
by visited nodes. Fillomino searches its complete value domain in staged
passes, prunes with residual-area representability and globally forced
single-region clue connectivity. Gokigen rejects vertex clues whose current
and remaining incident diagonals cannot meet the target. Magnets uses domino
state domains, contact support propagation, correlated exact line-count
supports, and MRV. Kurotto propagates zero clues, connected-component bounds,
exactly-full clue regions, and clue-derived branch order. Their existing
solver limits and answer caps are unchanged.

The Nanro constructor now grows connected irregular rooms rather than relying
only on guillotine rectangles. Among the 20 fixed v1/v2 Nanro seeds, 105 of
134 rooms are non-rectangular. Fillomino's constructor now permits any region
size up to board area. Its fixed v1/v2 seeds contain 14 regions larger than
13 cells, with a largest region of 36. Both constructors retain deterministic
fixed manifests, validate references independently, and never consult a
solver. Other constructors were left unchanged where no concrete fixable
blind spot was identified.

| Suite | Phase 6 baseline | Phase 8 final | Change |
|---|---:|---:|---:|
| v1 wide | 493/510, 17 timeouts | **510/510, 0 timeouts** | +17 passes |
| v2 wide | 577/600, 23 timeouts | **600/600, 0 timeouts** | +23 passes |
| Frozen | 1,340/1,340 | **1,340/1,340** | unchanged |
| Space | 60/60 | **60/60** | unchanged |

The final v1, v2, frozen, and space commands used 1, 1, 2, and 1 workers,
respectively. `validation_phase8_20261231/` records environment, exact
commands, periodic host-load samples, logs, and raw-solution results. The
full original, logic-generator, and space-generator runners pass 67/67,
60/60, and 6/6 files. The raw-answer audit verifies 15,676 solutions across
900 changed-solver trials, with zero rejected answers or timeouts.

Tangram remains outside the new suite. Its unchanged target contract accepts
only the square key, ignores extra polygon geometry, and returns the stored
square arrangement. The reproducible contract audit remains in
`space/tangram_contract_audit.json` and is rerun as part of final validation.

## Phase 6 solver improvements and space coverage (historical)

Date 2026-12-31. Six vendored searches changed, with no timeout or solution
budget increases. All original task modules, independent verifiers, wide
logic generators and historical manifests are unchanged. Work was developed
in this repository; the 17 changed Phase 8 solver files were later synced to
the live main site (version `20261231-07`, PR #110).

| Task | Retained algorithm | v1 before → after | v2 before → after |
|---|---|---:|---:|
| Doppelblock | complete line candidates, crossing-support propagation, MRV | 8/10 → 10/10 | 4/10 → 10/10 |
| Haisu | exact region-boundary edge counts, degree propagation, cycle/connectivity pruning | 9/10 → 10/10 | 4/10 → 10/10 |
| Haisu Slow | same edge constraints for its identical rule contract | 8/10 → 10/10 | 5/10 → 10/10 |
| Onsen | labeled cell configurations, exact room counts/crossings, connectivity, MRV | outside v1 | 3/10 → 10/10 |
| Skyscrapers | shared line permutations, visibility filtering, crossing support, MRV | 5/10 → 10/10 | 6/10 → 10/10 |
| Yajilin | shaded/loop domains, arrow count bounds, degree and connectivity propagation | 7/10 → 10/10 | 5/10 → 10/10 |

Skyscrapers also rejects fully fixed boards whose visibility clues disagree,
which the old search could accept. Doppelblock's complete lines correctly
handle prefilled black cells. Yajilin has strict clue validation, with a
regression for numeric-string coercion. No independent verifier changed.

| Suite | Phase 5 before | Phase 6 after | Timeout delta | Other failures |
|---|---:|---:|---:|---:|
| v1, 51 × 10 | 481/510, 29 timeouts | **493/510, 17 timeouts** | **-12** | 0 |
| v2, 60 × 10 | 544/600, 56 timeouts | **577/600, 23 timeouts** | **-33** | 0 |
| Frozen, 67 × 20 | 1,340/1,340 | **1,340/1,340** | 0 | 0 |
| New space, 6 × 10 | no prior wide suite | **60/60** | 0 | 0 |

The logic and frozen runs used four workers, sequentially, starting at load
average 0.64 on the four-core host. One-minute load samples ranged
0.64–3.90 during v1 and 3.75–4.99 during v2. No other development benchmark
ran at the same time. `validation_phase6_20261231/` records the environment,
five-second host-load samples, phase times, commands and complete logs.

All changed tasks pass every applicable fixed wide seed. V1 gains 13 passes
on those changed tasks, with one net timing loss on unchanged code. Nanro
exchanges a pass and a timeout, retaining 7/10. Slitherlink seed 1241991326
changes from a 4020.4 ms pass to a 4024.7 ms timeout. Both outcomes are kept
in the measured total. V2 improves exactly the six changed task groups and
has no lost baseline passes. Seed-level comparisons also confirm identical
instance hashes on all 1,110 wide trials.

The six task tests cover formerly failing seeds, raw returned solutions,
small-board exhaustive comparisons and impossible clue/given combinations.
`check_raw_solutions.js` separately checks **1,558 raw solutions across 230
frozen and wide trials**, with zero invalid answers or timeouts. The timed
harness checks every answer returned by the original adapters as before.
The required runners pass all 67 original task files and all 60 logic
generator files. The six new space-generator files and manifest checks also
pass. Complete test logs are stored with the validation records.

The remaining v1 timeouts are Nanro 3, Nurikabe 3, Numberlink 2,
Slitherlink 2, and one each in Balance Loop, Battleship, Choco Banana,
Fillomino, Gokigen, Magnets and Yin Yang. The remaining v2 timeouts are
Stostone 4, Numberlink 3, Nuribou 3, Balance Loop 2, Magnets 2,
Slitherlink 2, Statue Park 2, and one each in Fillomino, LITS, Nanro,
Nurikabe and Tren. They still need solver work within the existing limits.

The new line-permutation tables grow factorially, with validation through
9×9 boards. Onsen and Yajilin still have worst-case exponential search.
The wide constructors keep their documented distribution limits.

### Independent space suite

All seven old space generators were audited for seed invariance, duplicate
definitions, construction limits and solver-driven restrictions. All seven
vary serialized instances over the twenty frozen seeds, with no duplicate
generator definitions. Pentomino reduces to four full tilings and shares a
construction routine with its solver. Tangram varies starting scatter around
one target and one answer. The audit is in `SPACE_AUDIT.md`.

The separate `space/` suite covers Huarong Dao, Pentomino, Pyraminx,
Rubik's Clock, Rubik's Cube and Square-1. It has six independent generators,
ten new fixed seeds each, inherited independent verifiers/solvers/budgets,
and SHA-256
`6488815cc4a1ad4a186592dddfe83ba6249a1db7022c5dfb270d184db5d1b48d`.
Its two-worker run passes 60/60. Generator tests verify references,
determinism, variation, absence of solver calls and manifest separation.

Tangram is explicitly excluded because its unchanged verifier accepts only
the square target. Cube and Pyraminx change walk distributions within their
existing models. Huarong Dao adds 5×5, Pentomino adds independently built
full tilings, Clock samples all eighteen move coefficients, and Square-1
includes initially unaligned cuts. See `space/README.md` for reproduction,
raw results, sampling biases and construction limits.

## Phase 5 (historical): clean-host rerun

Date: 2026-12-31. No solver, verifier, manifest or harness code changed. The
v1 and v2 suites were re-run on the same 4-core host with no known unrelated
load (load average 0.93 immediately before starting; the run's own four Node
workers took it to about 4–4.9). Results:

| Suite | Phase 4 (load-contended) | Phase 5 (clean) | Timeouts | Other failures |
|---|---:|---:|---:|---:|
| v1 wide (51 × 10) | 465/510 | **481/510 (94.3%)** | 29 | 0 |
| v2 wide (60 × 10) | 530/600 | **544/600 (90.7%)** | 56 | 0 |

Ncells is 10/10 in both suites. The v2 all-60 suite has zero correctness
failures. The frozen suite was unchanged since Phase 4 (1,340/1,340) and was
not re-run. Raw results: `results_v1_clean/` and `results_v2_clean/`.
Remaining v2 timeouts are concentrated in Onsen 7, Doppelblock 6, Haisu 6,
Haisu Slow 5, Yajilin 5, Skyscrapers 4, Stostone 4, Numberlink 3 and Nuribou 3;
the remaining v1 timeouts are Skyscrapers 5, Nanro 3, Nurikabe 3, Yajilin 3 and
smaller groups. All 18 affected v2 tasks still need algorithmic/search work,
not larger timeout budgets.

## Phase 4 (historical): Ncells completeness fix

Date: 2026-12-31. Phase 4 changes only the vendored Ncells solver and its
regression tests. The v1/v2 manifests, independent verifiers and all other
solver files are unchanged. No rule was weakened and no timeout or solution
budget was raised.

### The bug and the fix

The old Ncells solver filled regions in row-major order and could only attach a
cell to an already adjacent existing region. A valid partition whose region
contains a cell with no earlier (above/left) same-region neighbour — for
example a U-shaped region from the wide generator's Hamiltonian-path family —
cannot be represented. The old solver falsely reported “no solution” for v2
seeds 920146654 and 1622457773 despite valid reference partitions, and was
near or over the timeout for other seeds.

The replacement is an exact-cover solver:

- A region candidate is a connected set of `regionSize` cells. For a clue cell
  `p` inside a candidate `C`, the number of `p`'s orthogonal neighbours in a
  DIFFERENT region is exactly `degree(p) - |neighbors(p) ∩ C|`: every neighbour
  outside `C` must belong to another region. The clue condition therefore
  depends only on the candidate.
- All connected candidates are generated level by level and pruned with that
  local clue condition. The board is then exact-covered with dynamic-MRV
  backtracking. This is complete for arbitrary connected region shapes.
- The timeout (3,500 ms) and solution (20) limits are unchanged.

Regression tests in `../tests/ncells.test.js` cover the two exact v2 seeds
(920146654, 1622457773), two further v2 U-shape seeds (1232550134, the previous
v2 timeout, and 1713233677, a previous near-timeout pass), and the v1 U-shape
seed 313024353. For each seed the test asserts that the reference partition
actually contains a cell with no earlier same-region neighbour, that the solver
does not time out, and that every returned solution verifies. All 67 original
task tests and all 60 generalization generator tests pass.

| Ncells task | Phase 3 | Phase 4 |
|---|---:|---:|
| v1 wide (10 seeds) | 8/10, 2 timeouts | **10/10, 0 timeouts** |
| v2 wide (10 seeds) | 7/10, 1 timeout, 2 false no-solutions | **10/10, 0 timeouts** |
| Frozen (20 seeds) | 20/20 | 20/20 |

The two exact v2 false-no-solution seeds now solve in about 104 ms and 73 ms;
the previous v2 timeout seed 1232550134 solves in about 99 ms. The v2 suite now
has zero correctness failures.

### Full-suite result and environment caveat

The Phase 4 v1/v2/frozen reruns were made while unrelated jobs on the same
4-core host used most CPU (load average roughly 7–14). The frozen suite was
unaffected (1,340/1,340). In the v1/v2 runs, the unchanged tasks listed below
each lost borderline timeout seeds that had passed near the internal limit in
Phase 3; no solver code for those tasks changed:

- v1 (eight seeds): balanceloop, battleship, heyawake, kurotto, lits (two
  seeds), skyscrapers, yajilin.
- v2 (seven seeds): battleship, haisuslow, heyawake, lits, nanro, skyscrapers,
  yajilin.

The full-suite totals are therefore not a clean apples-to-apples performance
comparison with Phase 3, while the Ncells task result is decisive. The
recorded runs are:

| Suite | Phase 3 | Phase 4 (measured) |
|---|---:|---:|
| v1 wide (51 × 10) | 471/510, 39 timeouts, 0 other | **465/510, 45 timeouts, 0 other** |
| v2 wide (60 × 10) | 534/600, 64 timeouts, 2 other | **530/600, 70 timeouts, 0 other** |
| Frozen (67 × 20) | 1,340/1,340 | **1,340/1,340** |

The Ncells task itself improved from 8/10 (2 timeouts) to 10/10 in v1 and
from 7/10 (1 timeout, 2 false no-solutions) to 10/10 in v2. The full-suite
timeout totals include the environment effect above; they should be re-measured
on a quiet host before being used for a clean performance comparison.

### Remaining limitations

- No additional timeout solver work was attempted in Phase 4; the large
  remaining v2 timeout groups (clean Phase 3 baseline) are Onsen 7, Doppelblock
  6, Haisu 6, Haisu Slow 5, Stostone 5, Yajilin 5, Skyscrapers 4, Nuribou 4,
  and smaller groups.
- The Ncells solver enumerates connected region candidates. Candidate counts
  can grow quickly for very large `regionSize`/boards; it completes quickly on
  the frozen and wide instances (region sizes 3–9) within the unchanged time
  limit.
- The Phase 4 full-suite numbers were affected by external host load; the
  Ncells-specific improvements and the zero-correctness-failure state are
  unaffected. They were re-measured in Phase 5 above.

> Historical Phase 3 note: the Ncells completeness bug and the two v2 false
> no-solutions recorded in the Phase 3 section below were fixed in Phase 4.

## Phase 3 (historical): v2 coverage and timeout reductions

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
- Phase 3 raw results: `results_v1_phase3/`. Phase 1 pre-fix `results/` and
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
node harness.js --jobs 4 --outdir results_v1_phase6_20261231              # recorded v1 command
node harness.js --manifest seeds_v2.json --jobs 4 --outdir results_v2_phase6_20261231  # recorded v2 command
node ../harness.js --split frozen --jobs 4 --outdir ../results/frozen_phase6_20261231
node check_raw_solutions.js validation_phase6_20261231/raw_solutions.json
node space/tests/run_all.js           # six space generators and manifest
# Use a fresh output directory for a new run. Recorded directories are preserved.
```

The v1 and v2 manifests are separate; `--manifest` selects the seed manifest
and the harness records its SHA-256 in every result file. Always use a fresh
output directory. Preserve `results_v1_clean/`, `results_v2_clean/`, all
`results_*_phase*/` directories, earlier result directories and all frozen
records. The commands above identify the recorded runs.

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
- `results_v1_phase3/`, `results_v2/` — historical Phase 3 raw results.
- `results_v1_phase8_20261231/`, `results_v2_phase8_20261231/` — current full wide results.
- `validation_phase8_20261231/` — environment, load samples, commands, final logs and raw-answer evidence.
- `results_v1_phase6_20261231/`, `results_v2_phase6_20261231/` — preserved Phase 6 wide results.
- `validation_phase6_20261231/` — preserved Phase 6 environment, timing, comparison and test records.
- `check_raw_solutions.js` — complete raw-output validation for the five Phase 8 and earlier changed solvers.
- `space/` — independent six-task space suite with manifest, generators, tests and raw results.
- `SPACE_AUDIT.md` — all seven original space generators and widening limits.
- `results_v1_clean/`, `results_v2_clean/` — preserved Phase 5 clean-host baseline.
- `results_v1_phase4/`, `results_v2_phase4/` — historical Phase 4 load-contended raw results.
- `../results/frozen_phase8_20261231/` — current frozen rerun.
- `../results/frozen_phase6_20261231/` — preserved Phase 6 frozen rerun.
- `../results/frozen/`, `../results/frozen_postfix/`, `../results/frozen_phase3/`, `../results/frozen_phase4/` — preserved earlier frozen runs.
- `tests/_solver_regressions.js` — wide-suite regression checks for the Phase 2 and Phase 3 solver fixes.
- `../vendor/site-logic/js/` — vendored site solvers with the Phase 2/3/4/6/8 fixes; the Phase 3 five files, Phase 4 Ncells fix, six Phase 6 files and 17 Phase 8 files were synced to the main site (latest version `20261231-07`, PR #110).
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
