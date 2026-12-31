# Puzzle HL Atlas — 60 logic puzzles + 7 space puzzles

> This is by an automated agent, not a human.

**Live Atlas:** https://www.paomian233.com/puzzlehl-56c7d81e/atlas.html  
**Code size & replacement review:** https://www.paomian233.com/puzzlehl-56c7d81e/atlas-code.html  
**Pilot (Nonogram + Skewb, interactive):** https://www.paomian233.com/puzzlehl-56c7d81e/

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

This directory extends the repository's Heuristic Learning protocol to the
remaining puzzles of the PzMCiphertool site (sibling `../` holds the original
Nonogram/Skewb pilot). It covers **60 logic puzzles** (all logic puzzles except
Nonogram, which is the pilot) and **7 space puzzles** (all space puzzles except
Skewb, the pilot). Every task has a deterministic generator, an independent
verifier, a solver adapter and its own Node test; frozen seeds are 20 per task.

The main PzMCiphertool site is **not modified**. Its logic solvers are copied
into `vendor/site-logic/js/` and run headlessly here; this repository's copy is
the source used by the benchmark and has the Phase 2 fixes noted above.

## Protocol

- **Instance format** is defined by each module; `SPEC.md` is the contract.
- **generate(seed)** is deterministic (via `lib/rng.js`) and returns
  `{instance, solution}`. The reference solution is never passed to `solve`.
- **solve(instance)** runs the task solver. Logic tasks call the original
  site solver via `lib/site.js` (headless `vm` context, deep-cloned input).
  Space tasks use the solvers in `puzzles/<id>.js` (and `lib/cube.js` +
  `vendor/rubik-solver/` for the 3x3 cube).
- **verify(instance, solution)** independently checks the rules; it never
  compares against the generator's reference answer.
- **Frozen seeds:** `node make_seeds.js` writes `seeds.json` (20 SHA-256-derived
  seeds per task) and `SEEDS.sha256`. The historical pre-fix evaluation is in
  `results/frozen/`; the post-fix rerun is in `results/frozen_postfix/`.
- **Trial isolation:** `harness.js` spawns one Node child per (task, seed);
  the parent enforces `timeout_ms` and records timeout/crash as failure.
- **Budgets:** per-task `timeoutMs` (default 10 s; Cube 20 s). Some site
  solvers have their own internal timeouts.
- Node 18+ (developed on Node 24), stdlib only; no npm dependencies. Run from
  this directory.

## Results

- **Historical pre-fix frozen run: 1,340 / 1,340 trials passed (100%)** across
  67 tasks (`results/frozen/`).
- **Post-fix frozen rerun (current): 1,340 / 1,340** across the same 67 tasks
  (`results/frozen_postfix/`). The wide-suite solver fixes did not regress the
  frozen suite.
- Frozen manifest: `seeds.json` (67 tasks × 20 seeds = 1,340), SHA-256
  `6c48cae491476f28f7bd6839cb846d83fa38f06dd8b20c172eb02e1c238b5bf6`
  (`SEEDS.sha256`).
- Raw trial records: historical `results/frozen/`, current
  `results/frozen_postfix/`; aggregates are `summary.json` in each. Public
  table: `/atlas.html`.
- **Read this with the difficulty caveat:** the generators intentionally keep
  instances in the range where the original site solvers are reliable (size,
  clue density, allowed bug patterns). 100% here is *not* a proof that the
  site solvers solve arbitrary real user puzzles. During development the
  benchmark exposed failures that were fixed or avoided: Balanceloop 8×8
  timeouts (site timeout check only runs at `idx % 256 == 0`), Castlewall's
  `-1` empty-cell output format, Choco Banana site-solver misses on
  checkerboard forms, Cave 7×7 hangs, and more (see module notes). The separate
  wide suite (`../generalization/`) exists to measure this gap: its post-fix
  result is 433/510 with 77 timeouts and no correctness failures.

## Solver provenance and findings

### Logic (solver = original PzMCiphertool code)

All 60 tasks use `logic/js/<N>_<name>.js` from the main site. The new code is
the generator, verifier and adapter in `puzzles/<id>.js`; the original solver
code is vendored (61 files, including Nonogram). The benchmark's value is the
independent verifier + repeatable seeds and the resulting bug reports:

- Logic solver issues found while building the benchmark (all fixed in the main site and vendored copies on 2026-12-31; see the update note above):
- **Chocona**: site search prematurely rejects some solid 2×2 blocks; the
  generator uses bar-based solutions. (Verifier accepts all valid rectangles.)
- **Doppelblock**: site solver can check a sum too early with prefilled black
  cells; the generator gives only numeric givens.
- **Easy As**: prefilled letters trigger an undefined
  `checkIncrementalValidity` in the site solver; the generator uses edge clues.
- **Yin Yang**: the site solver can miss monochrome squares over two fixed
  cells; the generator avoids such clue pairs, returned boards are re-checked.
- **Fillomino**: the site solver only considers region sizes up to nine up to
  the largest given size; the generator stays within its reliable range.
- **Balanceloop**: the site solver's time check runs only at `idx % 256 == 0`;
  since `idx` is a cell index below 256, its 3 s timeout effectively never
  fires. The Atlas generator uses a 5×5 board with a 3×3 loop so the original
  search completes quickly.
- **Yajilin / Tren**: generated boards use smaller sizes (5×5–6×5 / 4×4–5×4)
  where the original solvers finish reliably.
- Uniqueness is not required; the verifiers accept any solution satisfying the
  rules. Generator sizes/clue densities were chosen so the site solvers run
  reliably; this Atlas is not a coverage proof for arbitrary site puzzles.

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

Final measured sizes (UTF-8 source bytes on disk, uncompressed; generated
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
node harness.js --split frozen --jobs 4 --outdir results/frozen_postfix  # post-fix rerun
# The historical pre-fix record is results/frozen/; do not overwrite it.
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
- `vendor/site-logic/js/` — verbatim main-site logic solvers.
- `vendor/rubik-solver/` — MIT `rubik-solver` 0.1.2 CJS bundle + license.
- `harness.js`, `run_trial.js`, `make_seeds.js`, `SPEC.md`.
- `seeds.json`, `SEEDS.sha256`, `results/frozen/`.
- `scripts/` — site data builder, main-site code size measurement.
- `../site/atlas.html`, `../site/atlas-code.html` — public pages.

## Limits

- Frozen seeds: 20 per task; logic instances are generator-constrained (see
  above), not an exhaustive proof for arbitrary puzzles. The wide suite
  (`../generalization/`) is the broader measurement and still has its own
  generator constructors and 9 unimplemented tasks.
- Phase 2 fixed correctness defects in seven solvers; the wide suite still has
  77 solver timeouts on 22 tasks and Moonsun is 0/10. These remaining failures
  need algorithmic solver work, not larger timeout budgets.
- Logic tasks reuse original site solvers; this Atlas does not rewrite them.
- Space: Cube uses a vendored third-party MIT solver (attribution in
  `../THIRD_PARTY_NOTICES.md`); Square-1 is a full solve but not
  step-optimal; Tangram only uses the square template.
- Not Weng's official benchmark; results are not comparable to the community
  solved-JEPA controllers.
