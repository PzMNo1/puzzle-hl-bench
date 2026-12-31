# Space generalization suite

This separate suite covers six of the seven Atlas space tasks with ten new
fixed seeds each. It preserves all old generators, verifiers, solvers,
manifests, and results. The standalone audit of all seven old generators is
in [`../SPACE_AUDIT.md`](../SPACE_AUDIT.md).

The latest final-state run is **60/60**, with zero generation failures,
timeouts, or other failures. Its raw records are in
`results_v1_phase8_20261231/`. Tangram remains excluded under the unchanged
square-only target contract documented in the space audit.

The generators never call the tested solver or accept/reject an instance
based on its result. Reachable-state walks produce inverse-move witnesses.
The independent Pentomino constructor uses randomized packing backtracking
before selecting fixed pieces. The solver receives only a cloned instance.
Every module exports the original solver and independent verifier unchanged,
with the original per-task timeout and internal solver limits.

## Manifest

`seeds.json` has version `atlas-space-generalization-v1`, six tasks and 60
trials. The SHA-256 is
`6488815cc4a1ad4a186592dddfe83ba6249a1db7022c5dfb270d184db5d1b48d`,
recorded in `SEEDS.sha256`. Seed derivation uses a separate namespace. All
60 seeds differ from the frozen, logic v1, and logic v2 manifests.

| Task | New construction | Limits |
|---|---|---|
| Huarong Dao | 3×3, 4×4, and 5×5 boards after 80–400 legal sliding moves | Reachable random walks with no immediate undo. Board distribution is not uniform. Witness length does not measure shortest distance. |
| Pentomino | Fresh randomized full 6×10 tiling, followed by 0–10 fixed pieces | Standard twelve-piece set and original 6×10 board. Deterministic construction has node-count bounds and can fail if all retries are exhausted. |
| Pyraminx | Independently replayed walks of 1–200 turns | Same site fixed-tip model. The old 15-turn generator already covers the small reachable group. This tests a changed walk distribution. |
| Rubik's Clock | Independently uniform mod-12 coefficient for every one of the 18 move generators | Uniform over the reachable image of those additive moves. Same site pin and wheel model. |
| Rubik's Cube | Walks of 1–200 face turns using the independent Atlas facelet model | The old 18–26-turn generator was already broad. This changes walk lengths and distribution, without a uniform-state claim. |
| Square-1 | Independently replayed 1–80 slash rounds and a final arbitrary layer rotation | Same unit and colour model. Final cuts can cross corners. Random-walk distribution is not uniform over reachable states. |

Tangram is excluded. Its unchanged verifier supports only the fixed square
target, and its solver returns that stored placement. The scattered starting
positions have no effect on the accepted final arrangement. Supporting new
silhouettes requires an extended target contract, independent verifier work,
and solver support for the added targets. The reproducible follow-up in
`../SPACE_AUDIT.md` records rejected target keys, ignored extra polygon data,
and the single target/answer across all 20 frozen seeds. It also records that
the pieces named `square` and `parallelogram` are congruent squares in this
model. A separately versioned extension could retain the legacy square
behavior, while introducing a new contract for further silhouettes. The
current suite preserves the original target semantics and verifier.

`audit_tangram_contract.js` and `tangram_contract_audit.json` provide the
asserted, reproducible evidence. The expanded original Tangram tests cover
the contract and accepted alternative square answers. These tests add no
new target instances or benchmark trials. The unit-spaced sampling
limitation of the original verifier remains unchanged.

## Reproduction

Run these commands from the repository root.

```bash
node atlas/generalization/space/make_seeds.js
node atlas/generalization/space/tests/run_all.js
node atlas/generalization/space/harness.js --jobs 2 --outdir atlas/generalization/space/results_v1
node atlas/generalization/space/audit_old_generators.js
node atlas/generalization/space/audit_tangram_contract.js
node atlas/tests/tangram.test.js
```

The harness isolates each trial in a fresh child process, gives construction
its own 60-second limit, and applies the inherited solver timeout after the
generation marker. Its 2.5-second termination allowance
matches the existing logic generalization harness. Each record includes the
manifest hash and an instance hash. Failed solver trials remain in the
results. They do not affect the manifest or generation.

Tests cover the ten fixed and five development seeds for each task, with
reference verification, repeatability, distinct instances, absence of
reference-history fields, identity of the unchanged solver and verifier,
unchanged budgets, and guards against calling the old generator or solver.
They also check the omitted 5×5 size, more than four Pentomino tilings, and
Square-1 states whose final cuts cross corners. A separate manifest test
checks derivation, hash, task coverage, budget inheritance, and seed separation.

## Phase 6 recorded run (historical)

The 2026-12-31 run used two workers and the inherited solver budgets. It
passed **60/60**, with zero solver timeouts, zero other failures, and zero
generation failures. Every task passed 10/10. Raw records are preserved in
`results_v1/` and each trial includes its generated-instance SHA-256.

| Task | Passed | Mean solve time in ms | Maximum solve time in ms |
|---|---:|---:|---:|
| huarongdao | 10/10 | 50.8 | 221.5 |
| pentomino | 10/10 | 419.5 | 2059.2 |
| pyraminx | 10/10 | 134.6 | 156.3 |
| rubiksclock | 10/10 | 4.2 | 6.5 |
| rubikscube | 10/10 | 2273.8 | 2329.8 |
| square1full | 10/10 | 163.7 | 190.2 |

This establishes success on the declared six-task sample. It does not
establish uniform state coverage or arbitrary-instance completeness. In
particular, Cube and Pyraminx use changed walk distributions within models
that were already broadly exercised by the old generators. Tangram remains
excluded for the target-contract limit described above.

## Final Phase 8 run

The final-state command was

```bash
node atlas/generalization/space/harness.js --jobs 1 --outdir atlas/generalization/space/results_v1_phase8_20261231
```

All six tasks passed 10/10, for **60/60** overall. The run used one worker
with inherited budgets. Its maximum solve times were 218.7 ms for Huarong Dao,
2,256.8 ms for Pentomino, 159.5 ms for Pyraminx, 5.6 ms for Clock, 2,468.4 ms
for Cube, and 173.3 ms for Square-1. The command and periodic shared-host load
samples are preserved in `../validation_phase8_20261231/`. The samples include
other host workloads and ranged from 2.65 to 5.25 on the one-minute load
average during all final suite measurements.
