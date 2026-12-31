# Puzzle HL Atlas — 60 logic puzzles + 7 space puzzles

> This is by an automated agent, not a human.

**Live Atlas:** https://www.paomian233.com/puzzlehl-56c7d81e/atlas.html  
**Code size & replacement review:** https://www.paomian233.com/puzzlehl-56c7d81e/atlas-code.html  
**Pilot (Nonogram + Skewb, interactive):** https://www.paomian233.com/puzzlehl-56c7d81e/

> **2026-12-31 Phase 8 update — final Atlas generalization validation.** Five
> more vendored solver searches improved within their existing timeout and
> solution limits. Final serial wide runs pass v1 **510/510** and v2
> **600/600**, with zero timeouts or other failures. A fresh two-worker frozen
> rerun passes **1,340/1,340**, and the one-worker independent space suite
> passes **60/60**. All manifests and verifiers are unchanged. Raw-output
> validation checks **15,676 answers across 900 changed-solver trials**.
> Nanro now constructs non-rectangular connected rooms and Fillomino permits
> regions up to board area, with no solver-outcome filtering. Tangram remains
> excluded by its reproducible square-only target contract. New records and
> host-load logs are in `generalization/validation_phase8_20261231/`,
> `generalization/results_v1_phase8_20261231/`,
> `generalization/results_v2_phase8_20261231/`,
> `results/frozen_phase8_20261231/` and
> `generalization/space/results_v1_phase8_20261231/`. The 17 changed Phase 8
> solver files were subsequently synced to the live main site (version
> `20261231-07`, PR #110), and this branch was merged into Atlas main.

> **2026-12-31 Phase 6 update — solver search and space generalization.**
> Six vendored solver searches changed in this repository only. Full
> four-worker runs pass v1 **493/510**, with timeouts **29 → 17**, and v2
> **577/600**, with timeouts **56 → 23**. Both have zero correctness failures.
> Every changed task passes all applicable wide seeds. V1 retains one net
> timing loss on unchanged code. The fresh frozen rerun is **1,340/1,340**.
> Independent verifiers, rules, historical generators/manifests and all
> timeout/solution budgets are unchanged. A separate raw-output check verifies
> all **1,558 returned answers across 230 trials** for the changed solvers.
> The seven-task space audit adds an independent six-task wide suite with
> **60/60** passes, a separate manifest, generator tests and documented
> construction limits. Tangram is excluded by the unchanged square-only
> contract. The six changed solver files were subsequently synced to the live
> main site (version `20261231-06`, PR #110). Phase 6 raw logic results are
> `generalization/results_v1_phase6_20261231/`
> and `generalization/results_v2_phase6_20261231/`, frozen results are
> `results/frozen_phase6_20261231/`, and space results are
> `generalization/space/results_v1/`. Details and remaining timeout groups
> are in `generalization/README.md`, `generalization/AUDIT.md` and
> `generalization/SPACE_AUDIT.md`.

> **2026-12-31 update — main-site integration.** The main site now uses these
> solvers. The logic-solver issues listed below were fixed in the main site and
> in the copies under `vendor/site-logic/js/` (12 solver files, 13 fixes), with
> regression cases added to `tests/`; the Nonogram pilot v2 line solver and the
> Skewb pilot solver were also integrated. Space solvers were ported into the
> main-site puzzle files. `seeds.json` / `results/frozen/` remain the pre-fix
> benchmark record (the seed manifest is unchanged). After the fixes,
> `node tests/run_all.js` still passes all 67 test files; targeted frozen re-runs
> pass (Haisu's 3.5 s timeout guard now works and needs a serial run under load).
> Main-site report: https://www.paomian233.com/puzzlehl-56c7d81e/solvers.html

> **2026-12-31 Phase 2 update — generalization-driven solver fixes.** The
> separate wide generalization suite (51 logic tasks, 10 seeds each, in
> `../generalization/`) exposed seven correctness defects in the vendored
> solver copies (LITS, Nuribou, Castlewall, Heyawake, Yajisan-Kazusan,
> Nurimisaki, Country Road). Those copies were fixed; verifiers were not
> changed and the main site was not touched. The wide suite went from
> 364/510 to 433/510 and now has zero invalid/no-solution results. A post-fix
> frozen rerun is recorded separately at `results/frozen_postfix/`; the
> historical pre-fix record remains at `results/frozen/`. Both frozen runs are
> 1,340/1,340. Details and remaining timeouts: `../generalization/README.md`
> and `../generalization/AUDIT.md`.

> **2026-12-31 Phase 3 update — v2 coverage and further solver work.** The
> separate wide suite now has a v2 manifest covering all 60 logic tasks
> (10 seeds each, SHA-256 `c4bb543962dfb375b580a23317c394cfabdb837cfded9d4eb4b69c537fc45e94`),
> with wide generators added for the nine tasks that had none. The v1 51-task
> manifest, its results and all frozen records were left untouched. Five more
> vendored solvers were changed (Moonsun, Masyu, Balance Loop, Nagare, Tren);
> verifiers and timeout/solution budgets were not changed. Phase 3 results:
> v1 wide (same seeds) 471/510 (92.4%) with 39 timeouts and 0 correctness
> failures (Phase 2: 433/510, 77 timeouts); v2 wide (all 60) 534/600 (89.0%)
> with 64 timeouts, 2 Ncells false no-solution results and 0 invalid
> solutions; frozen 1,340/1,340. Phase 3 records are
> `../generalization/results_v1_phase3/`, `../generalization/results_v2/` and
> `results/frozen_phase3/`. Details, per-task tables and the new Ncells
> finding: `../generalization/README.md` and
> `../generalization/AUDIT.md`.
>
> The Phase 3 solver changes are in this repository's vendored copies only;
> the main site was not modified in Phase 3.

> **2026-12-31 Phase 4 update — Ncells completeness fix.** The vendored Ncells
> solver now uses exact cover over locally valid connected region candidates,
> making it complete for arbitrary connected region shapes (including U-shaped
> and Hamiltonian-path regions). This fixes the two v2 false "no solution"
> results and removes the remaining Ncells timeouts. Verifiers, rules,
> timeout/solution budgets and both wide manifests were not changed.
> Regression tests cover the two exact v2 seeds plus three further U-shape
> cases. Tests: 67/67 original task files and 60/60 generalization generator
> files pass. Phase 4 measured results (load-contended): v1 wide 465/510 (45
> timeouts, 0 correctness failures; Ncells 10/10), v2 wide 530/600 (70 timeouts,
> 0 correctness failures; Ncells 10/10), frozen 1,340/1,340. The v1/v2 full
> reruns were made while unrelated
> jobs loaded the shared 4-core host (load average roughly 7-14); seven
> unchanged tasks lost borderline timeout seeds, so the full-suite totals are
> not a clean performance comparison with Phase 3. Ncells itself is 10/10 in
> both suites and the v2 suite now has zero correctness failures. Current
> records are `../generalization/results_v1_phase4/`,
> `../generalization/results_v2_phase4/` and `results/frozen_phase4/`;
> historical Phase 3 records remain at `../generalization/results_v1_phase3/`,
> `../generalization/results_v2/` and `results/frozen_phase3/`. Details and
> remaining timeouts: `../generalization/README.md` and
> `../generalization/AUDIT.md`.
>
> The five Phase 3 solver files were subsequently synced to the live main site
> (version 20261231-04); the Phase 4 Ncells fix was later synced as well
> (version 20261231-05, PR #110).

> **2026-12-31 Phase 5 update — clean-host rerun.** No solver, verifier,
> manifest or harness code changed. The wide v1/v2 suites were re-run without
> unrelated host load (load 0.93 immediately before the run; the run's own four
> workers took it to about 4–4.9): v1 **481/510 (94.3%)** with 29 timeouts and
> 0 other failures; v2 **544/600 (90.7%)** with 56 timeouts and 0 other
> failures. Ncells is 10/10 and there are zero correctness failures in both.
> Frozen remains 1,340/1,340 and was not re-run. Raw results:
> `../generalization/results_v1_clean/` and
> `../generalization/results_v2_clean/`. The Phase 4 load-contended records
> (465/510, 530/600) remain preserved. Details:
> `../generalization/README.md`.

This directory extends the repository's Heuristic Learning protocol to the
remaining puzzles of the PzMCiphertool site (sibling `../` holds the original
Nonogram/Skewb pilot). It covers **60 logic puzzles** (all logic puzzles except
Nonogram, which is the pilot) and **7 space puzzles** (all space puzzles except
Skewb, the pilot). Every task has a deterministic generator, an independent
verifier, a solver adapter and its own Node test; frozen seeds are 20 per task.

Phase 6 changed only this benchmark repository. The main PzMCiphertool site
was **not modified by the Atlas-side phases themselves**. Its logic solvers are copied into `vendor/site-logic/js/` and
run headlessly here. The fixes were later synced to the live main site:
Phase 2 fixes, the five Phase 3 solver files (version 20261231-04), the
Phase 4 Ncells fix (version 20261231-05), the six Phase 6 solver files
(version 20261231-06), and the 17 Phase 8 solver files (latest version
20261231-07, PR #110). See the update blocks above.

## Protocol

- **Instance format** is defined by each module; `SPEC.md` is the contract.
- **generate(seed)** is deterministic (via `lib/rng.js`) and returns
  `{instance, solution}`. The reference solution is never passed to `solve`.
- **solve(instance)** runs the task solver. Logic tasks call the vendored
  site solver via `lib/site.js` (headless `vm` context, deep-cloned input).
  Space tasks use the solvers in `puzzles/<id>.js` (and `lib/cube.js` +
  `vendor/rubik-solver/` for the 3x3 cube).
- **verify(instance, solution)** independently checks the rules; it never
  compares against the generator's reference answer.
- **Frozen seeds:** `node make_seeds.js` writes `seeds.json` (20 SHA-256-derived
  seeds per task) and `SEEDS.sha256`. The historical pre-fix evaluation is in
  `results/frozen/`; the Phase 2 rerun is in `results/frozen_postfix/`; the
  Phase 3 rerun is in `results/frozen_phase3/` and Phase 4 in
  `results/frozen_phase4/`. The latest rerun is in
  `results/frozen_phase8_20261231/`.
- **Trial isolation:** `harness.js` spawns one Node child per (task, seed);
  the parent enforces `timeout_ms` and records timeout/crash as failure.
- **Budgets:** per-task `timeoutMs` (default 10 s; Cube 20 s). Some site
  solvers have their own internal timeouts.
- Node 18+ (developed on Node 24), stdlib only; no npm dependencies. Run from
  this directory.

## Results

- **Historical pre-fix frozen run: 1,340 / 1,340 trials passed (100%)** across
  67 tasks (`results/frozen/`).
- **Phase 2 frozen rerun: 1,340 / 1,340** across the same 67 tasks
  (`results/frozen_postfix/`).
- **Phase 3 frozen rerun: 1,340 / 1,340** across the same 67 tasks
  (`results/frozen_phase3/`).
- **Latest frozen rerun (Phase 8) is 1,340 / 1,340** across the same 67 tasks
  (`results/frozen_phase8_20261231/`). Phase 6 `frozen_phase6_20261231/` and
  Phase 4 `frozen_phase4/` remain preserved.
- Frozen manifest: `seeds.json` (67 tasks × 20 seeds = 1,340), SHA-256
  `6c48cae491476f28f7bd6839cb846d83fa38f06dd8b20c172eb02e1c238b5bf6`
  (`SEEDS.sha256`).
- Raw trial records: historical `results/frozen/`, Phase 2
  `results/frozen_postfix/`, Phase 3 `results/frozen_phase3/`, Phase 4
  `results/frozen_phase4/`, Phase 6 `results/frozen_phase6_20261231/`, and latest
  Phase 8 `results/frozen_phase8_20261231/`. Aggregates are `summary.json` in each. Public
  table: `/atlas.html`.
- **Read this with the difficulty caveat:** the generators intentionally keep
  instances in the range where the original site solvers are reliable (size,
  clue density, allowed bug patterns). 100% here is *not* a proof that the
  site solvers solve arbitrary real user puzzles. During development the
  benchmark exposed failures that were fixed or avoided: Balanceloop 8×8
  timeouts (site timeout check only runs at `idx % 256 == 0`), Castlewall's
  `-1` empty-cell output format, Choco Banana site-solver misses on
  checkerboard forms, Cave 7×7 hangs, and more (see module notes). The separate
  wide suite (`../generalization/`) exists to measure this gap: Phase 1
  pre-fix was 364/510, Phase 2 was 433/510, Phase 3 v1 was 471/510, and Phase 4
  v1 was 465/510 (load-contended). The Phase 5 baseline was v1 481/510
  and v2 544/600. Phase 6 reached v1 493/510 (17 timeouts) and v2 577/600
  (23 timeouts). Phase 8 now passes v1 510/510 and v2 600/600 with zero
  timeouts or correctness failures.

## Solver provenance and findings

### Logic (original site solvers, with the fixes noted above)

All 60 tasks use `logic/js/<N>_<name>.js` from the main site. The new code is
the generator, verifier and adapter in `puzzles/<id>.js`; the original solver
code is vendored (61 files, including Nonogram) with the fixes recorded above.
The benchmark's value is the independent verifier + repeatable seeds and the
resulting bug reports:

- Earlier logic solver issues found while building the benchmark (all fixed
  in the main site and vendored copies on 2026-12-31; see the update notes
  above):
- **Chocona**: site search prematurely rejects some solid 2×2 blocks; the
  generator uses bar-based solutions. (Verifier accepts all valid rectangles.)
- **Doppelblock** had premature sum checks with prefilled black cells.
  Phase 6 fixes the vendored search. The frozen generator remains restricted
  to numeric givens.
- **Easy As**: prefilled letters trigger an undefined
  `checkIncrementalValidity` in the site solver; the generator uses edge clues.
- **Yin Yang**: the site solver can miss monochrome squares over two fixed
  cells; the generator avoids such clue pairs, returned boards are re-checked.
- **Fillomino**: the frozen generator stays within the original solver's
  historical range. The separate wide constructor includes board-scale
  regions and the vendored search covers the full valid value domain.
- **Balanceloop**: the site solver's time check runs only at `idx % 256 == 0`;
  since `idx` is a cell index below 256, its 3 s timeout effectively never
  fires. The Atlas generator uses a 5×5 board with a 3×3 loop so the original
  search completes quickly.
- **Yajilin / Tren**: generated boards use smaller sizes (5×5–6×5 / 4×4–5×4)
  where the original solvers finish reliably.
- Uniqueness is not required; the verifiers accept any solution satisfying the
  rules. Generator sizes/clue densities were chosen so the site solvers run
  reliably; this Atlas is not a coverage proof for arbitrary site puzzles.

**Phase 3 wide-suite finding (fixed in Phase 4):**

- **Ncells completeness:** the old site solver's row-major region search only
  attached a cell to an already adjacent region. The wide v2 generator's
  Hamiltonian-path regions can be U-shaped, so two v2 seeds had valid
  reference partitions that the solver could not represent and it reported
  "no solution" although the independent verifier accepts the reference
  solution. Phase 4 replaced the search with exact cover over locally valid
  connected region candidates (see the Phase 4 update above). The wide
  generator was valid; this was a solver limitation.

### Space (new solvers)

| Task | Solver | Evidence |
| --- | --- | --- |
| Rubik's Cube | MIT `rubik-solver` Kociemba two-phase; independent facelet model `lib/cube.js` used to generate/verify | Move model cross-checked against the library on solved + random states |
| Rubik's Clock | exact linear algebra over Z/12Z (mod-4 lifting, mod-3 elimination, CRT) | all 18 move vectors generated; 6–18 move scrambles |
| Pyraminx | bidirectional BFS (5+5) over the site's four face-turn move cycles | 933,120-state reachable group, diameter 10 |
| Huarong Dao | weighted A* (Manhattan + linear conflicts) on 3×3 / 4×4, 42/72-move scrambles | no history used |
| Pentomino | exact cover on the site's 6×10 board with fixed-piece clues | **site bug**: `BASE_SHAPES.N` and `Z` duplicate the W piece; site has only 10 distinct shapes and no 6×10 tiling. Atlas uses standard N/Z |
| Square-1 | **full colour solve**: reverse BFS tables for shape+parity (7,356), corners (40,320) and edges (20,160); no history | 250/250 matched the site's move replay; all table states covered; solutions not optimal |
| Tangram | site `square` template, geometric cover verifier | site's `house`/`boat` templates overlap/gap; only `square` tiles exactly |

Main-site bugs found (main site left untouched):
- `spacepuzzle/Pentomino/Pentomino.js` lines 245/252: replace `BASE_SHAPES.N`
  with `[[0,0],[0,1],[0,2],[1,2],[1,3]]` and `Z` with
  `[[0,0],[0,1],[1,1],[2,1],[2,2]]` to get the standard 12 pentominoes.
- `spacepuzzle/qiqiaoban/qiqiaoban.js` `house`/`boat` target transforms do not
  tile a silhouette; only `square` does.
- The logic solver issues listed above.

## Code size and replacement review

The byte counts below predate Phase 6 and were not recomputed in this pass.

Historical measured sizes (UTF-8 source bytes on disk, uncompressed; generated
`site/assets/atlas.json` carries the same numbers):

| Atlas component | Bytes |
| --- | ---: |
| Logic puzzle modules (60; generator + verifier + adapter) | 273,702 |
| Space puzzle modules (7; solver + generator + verifier) | 53,790 |
| Shared library (`lib/`) | 10,832 |
| Original site logic solvers copied (`vendor/site-logic/js/`) | 314,723 |
| MIT `rubik-solver` CJS bundle (`vendor/rubik-solver/`) | 31,052 |
| Tests (`tests/`) | 81,765 |
| Tooling (harness, trial runner, seeds, site builder, main-site measurement) | 21,754 |
| **Atlas runtime** (modules + lib + solver copies/deps) | **684,099** |
| **Atlas repo code** (runtime + tests + tooling) | **787,618** |
| Atlas static site (`../site/*.html|js|css`) | 129,380 |
| **All Atlas code including site** | **916,998** |

Space-specific part: 7 puzzle modules + Cube's MIT solver bundle + our class `lib/cube.js` = **89,150 B**. The logic-puzzle modules alone are 273,702 B; tests + tooling add 103,519 B.

Main-site original code (measured by `scripts/measure_main_site.js`, main site
untouched): 61 logic solvers `logic/js/*.js` = **314,723 B**; 63 logic UI files
`logic/logicdiv/*_ui.js` = **711,293 B**; all logic JS = **1,037,512 B**; all
space JS (10 files, including UI/render/CSS strings) = **303,126 B**.

**Replacement assessment.**
- **Logic:** do not replace with Atlas. The 60 logic adapters call the original
  site solvers (copied under `vendor/site-logic/js/`); switching would not
  shrink the code, and adding the Atlas generator/verifier layer would add
  ~274 KB plus tests. Keep Atlas as a regression/benchmark harness and use its
  findings to fix the original solvers (Pentomino N/Z, Chocona, Doppelblock,
  Easy As, Yin Yang, Balanceloop, etc.).
- **Space:** worth replacing selectively. The main site's current solve
  buttons are mostly history-reversal or template snaps. The Atlas gives real
  solvers for Cube, Clock, Pyraminx, Huarong Dao, Pentomino, Square-1 (full
  solve) and Tangram (square template only) in ~89 KB (including the MIT Cube
  solver and our cube model), versus 303 KB of space JS already present.
  Integration needs a per-puzzle UI adapter (site state → Atlas instance and
  Atlas move sequence → UI playback); Tangram stays partial. See
  `../site/atlas-code.html` for the live breakdown and fix list.

The full dynamic breakdown lives on the site's code-size page and in
`../site/assets/atlas.json`; `scripts/measure_main_site.js` recorded the main
site measurements in `code-size-main-site.json`.

## Reproduce

```bash
# Node 18+ (development used Node 24); no dependencies
cd atlas
npm test                              # all task tests (or: node tests/<id>.test.js)
node make_seeds.js                    # generates seeds.json + SEEDS.sha256
node harness.js --split frozen --jobs 4 --outdir results/frozen_phase6_20261231  # recorded Phase 6 command
# Use a fresh output directory for a new run. Preserve every historical result directory.
# Wide-suite current (Phase 5) commands are in ../generalization/README.md.
npm run build:site                    # writes ../site/assets/atlas.json
npm run measure:main                  # re-measure the main site (optional)
```

Tests use the 5 development seeds in `lib/seeds.js`; frozen seeds are only used
by `--split frozen`. `results/dev/` (if present) is development evidence and
not the frozen result.

## Layout

- `puzzles/<id>.js` — task module: `generate`, `solve`, `verify`, metadata.
- `tests/<id>.test.js` — standalone Node assert tests.
- `lib/` — RNG, site-solver loader, contract, shared cube model.
- `vendor/site-logic/js/` — vendored main-site logic solvers (with the fixes noted above).
- `vendor/rubik-solver/` — MIT `rubik-solver` 0.1.2 CJS bundle + license.
- `harness.js`, `run_trial.js`, `make_seeds.js`, `SPEC.md`.
- `seeds.json`, `SEEDS.sha256`, historical `results/frozen*/` and current
  `results/frozen_phase6_20261231/`.
- `generalization/results_v1_phase6_20261231/`, `results_v2_phase6_20261231/`
  hold the current wide results. `results_v1_clean/`, `results_v2_clean/` and
  older records remain preserved.
- `generalization/space/` holds the independent six-task space suite.
- `generalization/validation_phase6_20261231/` records full-run logs, host
  load, seed comparisons and raw-output verification.
- `../generalization/` — separate wide suite (v1 51 tasks and v2 all 60), with
  its own manifests and results.
- `scripts/` — site data builder, main-site code size measurement.
- `../site/atlas.html`, `../site/atlas-code.html` — public pages.

## Limits

- Frozen seeds: 20 per task; logic instances are generator-constrained (see
  above), not an exhaustive proof for arbitrary puzzles. The wide suite
  (`../generalization/`) is the broader measurement; it now has v1 (51 tasks)
  and v2 (all 60 tasks) manifests. The v2 generators are still restricted
  constructors, not exhaustive distributions.
- Phase 2 fixed correctness defects in seven solvers. Phase 3 reduced the v1
  wide timeouts from 77 to 39 (471/510 passes) and added v2. Phase 4 fixed the
  Ncells completeness bug. Phase 5 re-ran both suites without unrelated host
  load: v1 **481/510 (29 timeouts)** and v2 **544/600 (56 timeouts)**. Phase 6 improves
  these to **493/510 (17 timeouts)** and **577/600 (23 timeouts)**, with zero
  correctness failures. Onsen, both Haisu variants, Doppelblock, Skyscrapers
  and Yajilin pass all applicable wide seeds. Remaining groups include
  Stostone, Numberlink, Nuribou, Nanro and Nurikabe. The Phase 4 and Phase 5
  records remain preserved.
- Logic tasks run vendored site solvers. The Phase 2, Phase 3, Phase 4, Phase
  6 and Phase 8 solver changes were synced to the main site (latest version
  20261231-07, PR #110).
- Space has a new independent six-task, 60-trial suite under
  `generalization/space/`, with unchanged solvers and verifiers. It passes
  60/60 in the latest Phase 8 run. Reachable-state sampling and construction limits are documented in
  `generalization/SPACE_AUDIT.md`. Tangram remains excluded from widening
  because of its square-only target contract. Cube retains its vendored MIT
  solver and Square-1 solutions retain their existing move quality.
- Not Weng's official benchmark; results are not comparable to the community
  solved-JEPA controllers.
