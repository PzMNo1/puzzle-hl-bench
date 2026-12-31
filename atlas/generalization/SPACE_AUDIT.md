# Space generator audit

Date 2026-12-31. This audit covers all seven original space modules in
`atlas/puzzles/`, their helpers and module notes, the frozen manifest's 20
seeds per task, and the separate new suite under `space/`.

> **Phase 8 validation.** The final-state suites pass v1 510/510, v2 600/600,
> frozen 1,340/1,340, and space 60/60. The space suite and Tangram contract
> evidence below remain unchanged. Final space records are in
> `space/results_v1_phase8_20261231/`.

## Original generator findings

All seven original modules produce 20 distinct serialized instances from
their 20 frozen seeds. None has a duplicate named function definition, and
none has a shadowed second `generate` definition. Serialized variation can
include data that does not change the solving task. Tangram has one target
and one reference arrangement despite twenty starting scatters. Pentomino
has four full tilings despite twenty fixed-piece clue instances.

`space/frozen_generator_audit.json` records the measured counts and source
hashes. Regenerate it with `node atlas/generalization/space/audit_old_generators.js`.
The original frozen manifest remains SHA-256
`6c48cae491476f28f7bd6839cb846d83fa38f06dd8b20c172eb02e1c238b5bf6`.

| Task | Distinct instances / 20 | Distinct reference answers / 20 | Original distribution and restrictions |
|---|---:|---:|---|
| Huarong Dao | 20 | 20 | Only 3×3 and 4×4, with exactly 42 or 72 non-backtracking legal moves. The site also offers 5×5. The solver uses weighted A* with a 500,000-node and 7-second internal limit. The old notes do not explicitly state why 5×5 was omitted. |
| Pentomino | 20 | 4 | A deterministic call to the module's own exact-cover routine constructs one full tiling. Reflections and a half-turn produce four stored tilings. Only 2–5 fixed pieces vary beyond that. This shares a construction routine with the tested solver. The verifier restricts the task to 6×10. |
| Pyraminx | 20 | 20 | Exactly 15 turns, with no repeated face, using the site's four fixed-tip move cycles. The solver's 5+5 BFS covers the 933,120-state, diameter-10 reachable group documented by the old module. The fixed tips are a site-model restriction. |
| Rubik's Clock | 20 | 20 | A sequence of 6–18 random moves with nonzero turn amounts. All 18 front/back move types are available. The additive site model is fixed. The solver uses exact linear algebra and the old generator has no solver-success filter. |
| Rubik's Cube | 20 | 20 | A face-turn walk of 18–26 moves with consecutive equal faces excluded. Reachable facelet states are generated with the independent Atlas model. A solved result recurses to the next seed. No solver-success filtering is present. |
| Square-1 | 20 | 20 | Exactly ten turn/slash rounds. Each turn makes both cuts legal before the slash, so every returned state has clear cuts. The solver also accepts states that need an initial alignment. No solver-success filtering is present. |
| Tangram | 20 | 1 | Only the square target and one stored solution. All seed variation is starting scatter, which the solver and verifier ignore when evaluating final placements. The old notes report overlapping/gapped house and boat templates. The geometric verifier hard-codes the square target set. |

The old space modules do not exhibit the logic suite's constant-instance or
duplicate-generator pattern. Their limits are task-specific. Pentomino's four
tilings and Tangram's one target are construction limits. Huarong Dao omits
a supported board size while using a bounded search. Cube, Clock, and
Pyraminx already sample broad reachable state families within their fixed
models. Increasing scramble length alone does not establish a larger state
space or a higher minimum solving distance.

## New independent suite

`space/seeds.json` is a separate six-task, ten-seed manifest with version
`atlas-space-generalization-v1` and SHA-256
`6488815cc4a1ad4a186592dddfe83ba6249a1db7022c5dfb270d184db5d1b48d`.
The historical manifests and all historical results are preserved.

The new modules import the original solver and verifier without changes.
Their `generate` functions are separately written. No generator calls a
benchmark solver, calls an old generator, or filters by solver success,
solution quality, timeout, node count reached by the tested solver, or any
other tested-solver outcome. Pentomino's randomized packing constructor
searches for a complete tiling independently before clues are selected.
Its retry bounds are deterministic construction bounds.

| Task | Widening or changed distribution | Fixed-seed construction evidence |
|---|---|---|
| Huarong Dao | 3×3, 4×4 and 5×5, 80–400 non-backtracking legal moves | One 3×3, five 4×4 and four 5×5 instances. All inverse-move references verify. |
| Pentomino | Independently randomized full tilings and 0–10 fixed-piece clues | Ten distinct full reference tilings. Fixed clue counts are 1, 2, 4, 5, 8, 9 and 10. |
| Pyraminx | Independent site-cycle replay, 1–200 turns | Ten distinct states. This changes the walk distribution within the same fixed-tip group. |
| Rubik's Clock | All 18 coefficients independently uniform mod 12 | Ten distinct reachable states. Uniform coefficients under a finite-group homomorphism give equal-sized preimages for every reachable state, so the image distribution is uniform. |
| Rubik's Cube | 1–200-turn walks, using the independent facelet move model | Ten distinct states. This changes the walk distribution and includes shorter and longer walks. It does not claim uniform legal-state sampling. |
| Square-1 | 1–80 slash rounds, then arbitrary layer rotation | Ten distinct states. Eight have at least one final cut crossing a corner, a case absent from the old generator. |

Tangram remains outside this manifest. A scatter-only second suite would
repeat the same target and answer. A broader target family cannot pass the
unchanged hard-coded target contract, so meaningful Tangram widening requires
separate solver and verifier design. This exclusion is recorded in the
manifest and does not change any old result.

## Tangram contract follow-up

The 2026-12-31 follow-up checks whether a new generator can introduce
different Tangram silhouettes while retaining the original square-only
contract. It cannot. This is a target-representation blocker. The original
10,000 ms budget does not affect it.

`space/audit_tangram_contract.js` reproduces the findings and asserts each
observed behavior before printing the record in
`space/tangram_contract_audit.json`. Its source hash for
`atlas/puzzles/tangram.js` is
`9ca6366cc358c12bbdb8e0185c20e4ae6d9724d8105c5ec8272562125f1e842d`.
The original module, all four existing manifests and all historical results
remain unchanged by this follow-up.

| Contract component | Source evidence in `atlas/puzzles/tangram.js` | Reproduced behavior |
|---|---|---|
| Target representation | `TEMPLATES`, lines 38–40, contains only `square` | The 20 frozen instances have one target, one reference arrangement and one solver arrangement. Their starting scatters account for the 20 distinct serialized instances. |
| Solver input | `solve()`, lines 123–125, selects the stored template using only `instance.target` | Missing, empty and null `pieces` fields all yield the same square answer. |
| Target validation | `verify()`, lines 128–129, checks the target table before checking the answer | `house`, `boat`, `rectangle` and `audit-new-silhouette` all return `unknown tangram template`. `solve()` throws for the same keys. |
| Target geometry | `templatePolygons()`, lines 68–72, and its call at line 147, derive polygons exclusively from the stored table | Adding `targetPolygons` containing an unrelated triangle leaves the square answer accepted and the solver answer unchanged. |
| Alternative answers | Geometric comparison at lines 74–98 checks the supplied placements | A global 180-degree rotation around the square centre is accepted. Exchanging the two congruent quadrilateral piece identifiers is also accepted by the regression tests. Both still solve the same fixed silhouette. |

The audit also measures the private piece coordinates independently with
the shoelace formula and squared edge lengths. The `square` and
`parallelogram` polygons at lines 17–18 are identical after translation.
Each has area 20,000 and four squared edge lengths of 20,000. Their
centred vertices are `[-100, 0]`, `[0, -100]`, `[0, 100]`, `[100, 0]`.
Consequently this retained site-derived model contains two congruent
squares. Importing a standard seven-piece Tangram dissection would require
checking compatibility with these coordinates. Changing the piece called
`parallelogram` would change the legacy square geometry.

More scatter seeds and more alternative square answers cannot add distinct
target-solving problems under this contract. New target keys, interpreted
polygon fields, or different piece shapes require an extended target
contract and a verifier that understands it, together with solver support
for the added targets. A separately versioned module could retain legacy
square behavior while adding that contract. The current suite preserves
the original target semantics and verifier, so it keeps Tangram explicitly
excluded and makes no seven-task generalization claim.

The new regressions in `atlas/tests/tangram.test.js` cover rejected target
keys, scatter invariance, ignored extra geometry, an alternative rotated
square answer, and exchanging the congruent quadrilaterals. These improve
contract coverage. They do not add benchmark trials or increase the space
suite's six-task coverage. The inherited verifier still uses unit-spaced
point sampling. This follow-up makes no exact polygon-equivalence claim and
does not remeasure the live site's historical house/boat layouts.

Reproduce the evidence from the repository root.

```bash
node atlas/generalization/space/audit_tangram_contract.js > /tmp/tangram_contract_audit.json
cmp /tmp/tangram_contract_audit.json atlas/generalization/space/tangram_contract_audit.json
node atlas/tests/tangram.test.js
```

## Construction limits

- Legal random walks are reachable by construction. They are generally
  nonuniform, and long walks may revisit states or yield short-distance
  positions. Inverse references prove reachability without solver calls.
- Huarong Dao uses the site's 3×3–5×5 sizes. The unchanged verifier also
  accepts 2×2 and 6×6, which are outside this suite's site-size scope.
- Pentomino still uses the original standard twelve-piece 6×10 contract.
  Random candidate order and first-empty-cell backtracking bias the tiling
  distribution. Empty connected components must have area divisible by five.
  Construction tries at most 32 deterministic searches of one million nodes
  each. No fixed-seed construction exhausts that bound.
- Pyraminx tips remain fixed. Cube centres remain fixed. Clock uses the
  site's existing eighteen move vectors. These model limits are unchanged.
- Square-1 retains the original unit, colour, and rendering-angle contract.
  The independent verifier checks piece identities and colours in the solved
  arrangement. Its solved predicate does not compare rendering angles.
- Tangram's geometric verifier uses point sampling, and it accepts only its
  square target key. This audit does not extend or strengthen that verifier.

## Verification and results

The six generator test files pass for ten fixed plus five development seeds
each. All 90 generated references verify, all 90 instances are distinct within
their task, and repeated generation is byte-equivalent. Tests assert identity
of the original solver and verifier functions, inherit the same timeouts,
and replace the original generator and solver entry points with throwing
functions during construction. The manifest test verifies seed derivation,
SHA-256, task coverage, inherited budgets, and separation from all three
historical manifests. The space harness records all 60 fixed-seed trials in
`space/results_v1/`.

The 2026-12-31 two-worker run passed **60/60**. All six tasks passed 10/10,
with zero generation failures, zero solver timeouts and zero other failures.
The unchanged 5×5 Huarong Dao solver passed all four new size-5 boards.
The maximum solve times were 221.5 ms for Huarong Dao, 2,059.2 ms for
Pentomino, 156.3 ms for Pyraminx, 6.5 ms for Clock, 2,329.8 ms for Cube, and
190.2 ms for Square-1. These are a two-worker development measurement. The
full logic suites are measured separately under their existing four-worker
protocol. No space solver change was needed for this sample.

## Final Phase 8 validation

After the final solver and generator edits, the independent space suite was
rerun serially with its inherited solver budgets. It passed 60/60 across all
six tasks, with zero generation failures, zero timeouts, and zero other
failures. The manifest hash remained
`6488815cc4a1ad4a186592dddfe83ba6249a1db7022c5dfb270d184db5d1b48d`.
Raw records are in `space/results_v1_phase8_20261231/` and the command and
periodic host-load samples are recorded in
`validation_phase8_20261231/commands.txt` and `load.txt`. The run used one
worker. Sampled one-minute load averages during final suite runs ranged from
2.65 to 5.25.

The final Tangram audit was regenerated and byte-compared with the committed
`space/tangram_contract_audit.json`, then `node atlas/tests/tangram.test.js`
passed. The original target remains square-only, so Tangram is still excluded
from the six-task space manifest. The limitation is contract-backed and
reproducible. It does not represent an unverified implementation attempt.
