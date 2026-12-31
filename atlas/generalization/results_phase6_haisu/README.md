# Phase 6 targeted Haisu validation

The vendored Haisu and Haisu Slow solvers use the same rules and now solve by
edge constraints. Each ordinary cell has degree two, and S and G have degree
one. A region with clue k has exactly 2k minus its number of global endpoints
selected boundary edges. Exact-count propagation, rejection of selected
cycles, potential connectivity and minimum-remaining-values branching enforce
these constraints. A complete connected acyclic assignment gives a single
Hamiltonian path, from which the original arrow format is reconstructed.

The 3,500 ms internal timeout and five-solution limit are unchanged. The
independent verifiers, generators, manifests and historical results were left
unchanged.

Serial targeted harness runs on 2026-12-31 passed all trials.

| Suite | Haisu | Haisu Slow |
|---|---|---|
| v1 wide | 10/10 | 10/10 |
| v2 wide | 10/10 | 10/10 |
| Frozen | 20/20 | 20/20 |

The harness records in `v1/`, `v2/` and `frozen/` verify the first returned
solution. `raw_validation.json` separately records verification of every raw
returned solution for all 80 trials, 353 solutions in total. All verified,
none timed out, and no duplicate solution appeared within a trial.

Both task test files pass. They include former timeout seeds, fake-clock
timeout checks, and exhaustive 2x3 Hamiltonian-path fixtures with several
region layouts and every feasible endpoint pair. The small fixtures compare
solver solution counts against direct path enumeration filtered only through
the unchanged verifier.
