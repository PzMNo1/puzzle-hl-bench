# Phase 6 validation records

Run date 2026-12-31 on the repository branch
`agent/atlas-generalization-codex-20261231`.

`environment.json` records Node, CPU count, starting host load and commands.
`load.log` samples host load every five seconds throughout the sequential
four-worker v1, v2 and frozen runs and the subsequent test runners.
`run_times.log` separates those phases. No other benchmark or development
solver was run alongside these full-suite measurements.

`v1.log`, `v2.log` and `frozen.log` contain the full harness output.
`tests.log` and `generator_tests.log` contain the two required test runners.
`v1_comparison.json` and `v2_comparison.json` compare trial verdicts against
Phase 5 and confirm identical generated-instance hashes on every wide seed.

`raw_solutions.json` and its log come from a separate serial run of
`node generalization/check_raw_solutions.js`, executed from `atlas/`. It
checks every raw returned answer for the six changed solvers on all applicable
frozen, v1 and v2 seeds. This validation is separate from the timed harness.
The solver budgets are unchanged. The harness continues to verify the answer
returned by each existing adapter.

The measured v1 score includes timing variation on unchanged solvers.
Nanro seed 1582565129 changed from a 3471.3 ms pass to a 3526.7 ms timeout,
while seed 969109768 moved from timeout to pass. Slitherlink seed 1241991326
changed from a 4020.4 ms pass to a 4024.7 ms timeout. These outcomes are
retained in the full run. All changed solvers passed every applicable seed.

`raw_solutions_final.json` repeats raw validation with explicit assertions for
unchanged solution caps and absence of duplicate outputs. It checks the same
1,558 solutions in 230 trials, all valid and within the original limits.
`space_generator_tests.log` records the independent space-generator runner.
`space_audit_reproduced.json` exactly reproduces the committed seven-task
old-generator audit. The required original and logic-generator runners pass
67/67 and 60/60 files, and the space runner passes 6/6 files plus manifest
checks. `load_summary.json` records per-phase host-load ranges.

`preservation.json` checks 848 tracked original puzzle modules, logic-wide
modules, historical result files and manifests against the baseline commit.
All are byte-identical. The existing generalization harness, trial runner,
shared libraries and original logic-generator test files are unchanged too.
