# Puzzle HL Atlas — logic generalization suite

> **Status: Phase 1, separate from the frozen Atlas.** This directory is an
> independent suite for the 60 logic puzzles. It does **not** replace the old
> 20-seed frozen manifest or its results, and the main site was not modified.

The old Atlas is a regression suite: its generators restrict sizes, clue
densities and solution geometry around the abilities of the current site
solvers. The 60 logic tasks still score 1,200/1,200 on that suite. This
directory adds a second, deliberately wider suite to measure generalization
and failure honestly, without changing the solvers.

- **Suite:** 51 of the 60 logic tasks, 10 fixed seeds each → **510 trials**.
- **Manifest:** `generalization/seeds.json`, version `atlas-generalization-v1`,
  SHA-256 `8b9f549d1e59521042fb97a447bf6b81c4cd714c44b06c7197f56abdeac1031b`
  (`generalization/SEEDS.sha256`). The old `atlas/seeds.json` and
  `atlas/SEEDS.sha256` are untouched.
- **Generator audit:** [`AUDIT.md`](AUDIT.md) covers all 60 old generators,
  including the 19 that return one seed-invariant instance and the 4 files
  whose duplicate `generated()` definitions shadow the larger attempt.
- **Raw results:** `generalization/results/<task>.json` (one record per trial)
  and `generalization/results/summary.json`.
- **Scope:** 51 wide generators are in `generalization/puzzles/`; the 9 tasks
  without one yet are listed in `AUDIT.md` (and in the manifest's
  `not_included`) and are not part of the 510-trial result. They remain on
  their old constrained generators in the frozen suite.

## Result (2026-12-31, unchanged vendored site solvers)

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
after normalization the same solver output is accepted. The final run below
uses the normalized adapter. This is an adapter-format normalization, not a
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
- The old suite's 100% and this suite's 71.4% are on different instance
  distributions and are not directly comparable; the difference is the point.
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
node make_seeds.js                    # regenerate seeds.json + SEEDS.sha256
node tests/run_all.js                 # generator tests (dev seeds + tamper checks)
node harness.js --jobs 4 --outdir results   # 51 x 10 generalization trials
```

`node tests/run_all.js akari cave` runs selected task tests. The generator
tests check three development seeds (101, 202, 303) for: generated solution
verifies, generation is deterministic, at least one tampered solution is
rejected, and generation makes no site-solver calls (the solver export is
stubbed to throw during the test). They do not require the site solver to
succeed — requiring that would reintroduce solver-based filtering.

## Files

- `puzzles/<id>.js` — wide generator plus inherited solver adapter/verifier metadata.
- `tests/<id>.test.js` — generator test wrapper; `tests/_runner.js` is the shared body.
- `seeds.json`, `SEEDS.sha256` — new fixed 10-seed manifest.
- `harness.js`, `run_trial.js` — isolated trial harness.
- `results/` — raw per-trial JSON and `summary.json` from the run above.
- `AUDIT.md` — all 60 old logic generators, restrictions, and wide-suite status.
- `lib/` — loader, seed derivation, construction helpers.

## Excluded from the wide suite (9)

`aqre`, `aquapelago`, `heteromino`, `onsen`, `rippleeffect`, `shakashaka`,
`shimaguni`, `spiralgalaxies`, `statuepark`. Each needs a richer solution
constructor before a natural instance distribution is possible; the audit
gives the specific blocker for each. They remain old-generator-only tasks and
should not be cited as generalization evidence.
