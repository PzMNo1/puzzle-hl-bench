# Space generator audit

Date 2026-12-31. This audit covers all seven original space modules in
`atlas/puzzles/`, their helpers and module notes, the frozen manifest's 20
seeds per task, and the separate new suite under `space/`.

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
