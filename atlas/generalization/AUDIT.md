# Logic-generator audit (60 tasks)

Date: 2026-12-31. Scope: the 60 logic modules in `atlas/puzzles/` on the
pre-generalization branch state (commit `8f683a8`). The audit was done by
reading every generator and helper, the module `notes`, and by measuring the
number of distinct instances produced by the 20 frozen seeds in `seeds.json`.

> **Phase 3 note.** The v1 wide suite covers 51 tasks. Phase 3 added the
> remaining nine wide generators in the separate v2 manifest, so all 60 logic
> tasks now have wide modules. Statements in the historical Phase 1/Phase 2
> sections about the nine tasks without a generator describe that earlier
> state. The new modules, solver changes, v2 results and remaining blockers
> are recorded in the Phase 3 sections.
>
> **Phase 5 note (historical).** Phase 4 fixed the Ncells completeness bug
> described in the Phase 3 section; Ncells is 10/10 in both wide suites and v2
> has zero correctness failures. Phase 5 changed no code and re-measured both
> suites without unrelated host load: v1 481/510 (29 timeouts) and v2 544/600
> (56 timeouts), zero other failures. Phase 4's load-contended totals
> (465/510, 530/600) are historical. See the Phase 4 solver audit and Phase 5
> clean-rerun section at the end.

> **Phase 8 is current.** The full final-state runs pass v1 510/510, v2
> 600/600, frozen 1,340/1,340, and space 60/60, all with zero timeouts and
> other failures. Five additional solver searches improved within unchanged
> limits. Nanro and Fillomino construction families were independently
> widened without solver filtering. Phase 6 details below are historical.

## Headline findings

1. **19 of the 60 generators produce one seed-invariant instance.** Their
   frozen "20/20" result means the solver is run 20 times on the same board.
   The seed only advances the RNG; none of the returned instance data changes.
   These tasks are marked `CONSTANT` below (unique instances / 20 frozen
   seeds).
2. **Four files define `generated()` twice.** The second definition wins:
   `nanro`, `ncells`, `norinori`, `numberlink`. In all four cases the winning
   definition is a trivial constant board, not the more ambitious first
   definition.
3. Several other generators vary only because clues are sampled, while the
   solution geometry is fixed or drawn from 2-4 templates: `akari` (fixed
   checkerboard), `aqre` (8 symmetries of one 8x8 pattern), `aquapelago`
   (4 checkerboard shifts), `battleship` (4 rotations of one fleet),
   `castlewall` (4 rectangles), `cave` (9 squares), `chocobanana` (13 block
   positions), `heteromino` (2 tilings), `onsen` (clue cell only),
   `shakashaka` (2 observed transforms), `shimaguni` (room counts only),
   `slitherlink` (2 outer borders), `spiralgalaxies` (2 splits),
   `statuepark` (fixed piece placements; only white clues vary).
4. The verifiers accept **any** valid solution; the benchmark does not require
   uniqueness and the generator's reference solution is never passed to the
   solver. Therefore an old `passed` verdict means "some valid solution was
   found", not "the intended or unique solution was found". The old suite's
   100% result is a regression result for the narrow distributions below.
5. The new generalization suite keeps the same verifier contract but uses
   independently written wide generators. It does not call a solver while
   generating and does not discard candidates because a solver fails them.
   The v1 manifest covers 51 tasks; Phase 3 added the other nine in a separate
   v2 manifest, so all 60 logic tasks now have wide generators. The original
   frozen results for the nine remain narrow-distribution results.

Tags used below: **S** = a restriction stated or strongly implied to be for
site-solver reliability/speed; **C** = a construction/stub limitation (fixed
template or absent constructor), not necessarily solver-driven; **U** = unique
instances among the 20 frozen seeds.

## All 60 logic generators

| Task | U | Frozen generator and restriction | Wide? |
|---|---:|---|---|
| akari | 20 | **S/C** fixed 8x8 alternating floor/wall checkerboard; bulbs only on one parity; only wall cells are clues, 38% of walls numbered. Arbitrary wall patterns and bulb layouts are never produced. | yes |
| aqre | 20 | **S/C** one fixed 8x8 solution pattern under its 8 dihedral transforms; only one total-black clue plus up to four prefilled black cells; no regional partition (`edgeIds: {}`). Notes: the solver treats regional counts as upper bounds, so the generator adds a total-black clue and the verifier checks exact counts. | no |
| aquapelago | 4 | **C** 8x8 checkerboard islands on one parity, every clue is 1; no larger/varied islands. | no |
| aquarium | 20 | **S/C** fixed 6x6 layout of six regions (three height-2 bands split at column 2), all row/column clues always given. | yes |
| balanceloop | 4 | **S** 5x5 board, only a 3x3 rectangular loop (four placements), clue on every loop cell. Notes: brute-force site search. | yes |
| battleship | 4 | **C** one fixed 10x10 fleet placement rotated four ways; no random fleet placement. | yes |
| binairo | 20 | **S** only n=6 or 8; clue density 42-62%. | yes |
| castlewall | 4 | **S** 6x6 board with only a 3x3 rectangular loop (four placements); every non-loop cell carries a colour clue; no numbered/directional clues. Notes: speed. | yes |
| cave | 9 | **S** 4x4 board, only 2x2/3x3 square caves, every cave cell is clued. Notes: the site timeout check is at `idx % 256`, so 7x7 searches can hang. | yes |
| chocobanana | 13 | **S** 4x4/5x5, exactly one 2x2 chocolate block plus one chocolate and one banana clue. Notes: the site solver misses checkerboard-like instances. | yes |
| chocona | 20 | **S** 7x7, rooms from 2-3-row bands with shuffled 2/3/4-wide columns; shaded cells are non-touching bars (no solid 2x2). Notes: the site search was treated as prematurely rejecting solid 2x2 blocks. | yes |
| countryroad | 20 | **S/C** 6x6 only, loop length 18/20, rooms are consecutive loop visits of length 2-4 (or a short remainder), every room clued. | yes |
| doppelblock | 20 | **S** n=5/6, cyclic Latin solution; at most one side clue per row/column; one row and possibly one column wholly unclued; prefilled numbers only. Notes: site solver checks a sum too early with prefilled black cells. | yes |
| easyas | 20 | **S** n=5/6, K=3/4 letters; only edge clues plus blank markers; no prefilled letters. Notes: prefilled letters trigger missing `checkIncrementalValidity`. | yes |
| fillomino | 20 | **S** 4x4/5x5, regions ≤7 cells, 45% of cells hidden. Notes: site solver handled sizes above nine only up to the largest given. | yes |
| gokigen | 20 | **S** 5x5/6x6, vertex clue density 35-50%; solution built in row order by union-find; `/` is used only when it cannot close a loop, otherwise `\`. The solution family is deliberately acyclic. | yes |
| haisu | 20 | **S** 5x5/6x6, room count area/6..area/4, every room (except S/G-only) clued. | yes |
| haisuslow | 20 | **S** shares the Haisu generator; the two tasks differ only in which site solver is called. | yes |
| hamle | 20 | **S** 5-7 square, black destinations 18-23% of cells. | yes |
| hashi | 20 | **S** 6-8 square, n+1..n+2 islands, double bridges with probability 40%. | yes |
| heteromino | 2 | **C** exactly two fixed 3x4 tilings. | no |
| heyawake | 1 | **C** fixed 4x4 board, no internal room borders (one room), fixed shading, one clue. | yes |
| hitori | 1 | **C** fixed 4x4 clue grid and fixed shading. | yes |
| hotaru | 1 | **C** fixed 4x4 perimeter loop with four dots. | yes |
| kakuro | 1 | **C** fixed 3x3 board. | yes |
| kuromasu | 1 | **C** fixed 3x3 board. | yes |
| kurotto | 1 | **C** fixed 3x3 board. | yes |
| lits | 1 | **C** fixed 4x6 board, no room borders (one room), one L tetromino. | yes |
| magnets | 1 | **C** fixed 4x4 horizontal-domino tiling, full checkerboard of +/-, no neutral dominoes, all clues computed. | yes |
| masyu | 1 | **C** fixed 4x4 loop and fixed circles. | yes |
| minesweeper | 20 | **S** fixed 5x5, exactly four mines, three hidden safe cells; site solver is a DFS. | yes |
| moonsun | 1 | **C** fixed 4x4 perimeter loop, one horizontal room split, two fixed symbols. | yes |
| nagare | 1 | **C** fixed 4x4 perimeter loop with four black cells. | yes |
| nanro | 1 | **C** duplicate `generated()` shadows the first; final board is 3x3 with one shaded cell. | yes |
| ncells | 1 | **C** duplicate `generated()`; final board is 3x3 with `regionSize: 9`, i.e. one region, making the region constraint vacuous. | yes |
| norinori | 1 | **C** duplicate `generated()`; final board is 3x3 with one region carrying one domino. | yes |
| numberlink | 1 | **C** duplicate `generated()`; final board is 3x3 with two clues and `useAll:false`. | yes |
| nuribou | 1 | **C** fixed 4x4, one white island (clue 12), black bottom row. | yes |
| nurikabe | 1 | **C** fixed 4x4. | yes |
| nurimisaki | 1 | **C** fixed 3x3. | yes |
| onsen | 11 | **C** fixed 4x4, two vertical rooms, perimeter loop; only the single clue cell varies. | no |
| rippleeffect | 20 | **C** fixed 6x6 with six vertical-column rooms and a cyclic Latin solution; 15 fixed-number clues. | no |
| shakashaka | 2 | **C** fixed 4x4 base solution with rotations/reflections; no variable board geometry. | no |
| shikaku | 20 | **S** 4x4..6x6 random rectangle tiling, exactly one clue per rectangle. | yes |
| shimaguni | 13 | **C** fixed 8x8, four 4x4 rooms, shading only in 2x2 corners, shaded counts a permutation of 1..4. | no |
| skyscrapers | 20 | **S** n=4/5, all perimeter clues always given, 1-2 fixed cells, cyclic Latin solution. | yes |
| slitherlink | 2 | **S** 3x3/4x4, the only loop is the outer border, clues only at corners and two midpoints. | yes |
| spiralgalaxies | 2 | **C** fixed 4x4 with two 2x4 galaxies, split vertically or horizontally only. | no |
| starbattle | 1 | **C** constant instance: 5x5, stars=1, all regions are single cells, so the region rule is vacuous. Only the stored solution varies. | yes |
| statuepark | 20 | **C** fixed 8x8 placement of the five tetrominoes; every piece cell is a black clue and only seven white clues vary. | no |
| stostone | 20 | **S** 6x6 only, 5-9 rooms, stones ≤7 cells. | yes |
| sudoku | 20 | **S** 9x9, 31-38 clues, solutions drawn from one band/stack-permuted pattern, diagonal mode 30%. | yes |
| tapa | 20 | **S** 5x5..7x7, shaded fraction 40-55%, clues on 26-34% of cells. | yes |
| tatamibari | 20 | **S** 6x6/7x7, 8-12 rectangles. | yes |
| tents | 20 | **S** 8x8/9x9, 10-13 tents, all row/column clues given. | yes |
| tll | 20 | **S** 5x5/6x6, loops grown from rectangles by detours, clues only size..size+2. | yes |
| tren | 20 | **S** 4x4..5x4, every vehicle clued, at least two distinct clue values, both orientations present. Notes: the site enumerates full boards before checking movement. | yes |
| yajilin | 20 | **S** 5x5/5x6/6x5, near-perimeter loops; arrow directions filtered to ray span ≥2 and preferentially positive; about 40% of off-loop cells shaded. Notes: the site branches on every non-clue cell. | yes |
| yajisankazusan | 20 | **S** 6x6/7x7, 20-26% shaded, 31-37% clues; clues on shaded cells are strongly biased toward forward rays/particular values (a fallback can still use other directions). Notes: the site can discard branches when an undecided arrow points back. | yes |
| yinyang | 20 | **S** 6x6 only; top-row split from {1,3,5}; clue placement skips pairs that create the site's missed monochrome-square pattern; returned site solutions are re-filtered by the verifier in the adapter. | yes |

## What the wide generators do differently

The wide generators are new files under `generalization/puzzles/`; the old
`puzzles/*.js` are untouched and the old frozen manifest is unchanged. The
first 51 modules were written in Phases 1/2; Phase 3 added the remaining nine
modules for the v2 manifest (see the table under “Tasks added in v2” below).
The bullets in this section describe the original 51 modules.

- **No solver filtering.** A generation attempt is accepted based on the
  constructor and the task's independent verifier, never on whether the site
  solver solves it or times out. Constructors do retry when a random
  construction fails (for example, a loop family cannot reach the target size
  or a bounded search runs out of budget); none of those retries inspects a
  solver result.
- Previously avoided patterns are explicitly included: prefilled letters
  (Easy as ABC), prefilled black cells (Doppelblock), solid 2x2 shaded blocks
  (Chocona), clue pairs with fixed bottom colours (Yin Yang), larger-than-7
  Fillomino regions and unclued >9 regions, non-rectangular loops (Balance
  Loop/Castle Wall/Yajilin), arbitrary shaded arrows (Yajisan-Kazusan), etc.
- New instance sizes, clue densities and clue omissions are listed in each
  generator header and in the table above.
- For the 19 constant tasks, the wide modules are real constructors rather
  than fixed boards (random Hitori Latin squares with forced duplicates,
  random Heyawake rooms/shading, random Hotaru cycles, random Kakuro/Kuromasu/
  Kurotto boards, random LITS tetromino clusters and rooms, random Magnets
  domino tilings/poles, random Masyu loops/circles, random MoonSun room/loop
  symbols, random Nagare directed loops and clues, random Nanro rooms and
  shade searches, random Ncells equal-size regions, random Norinori domino
  seeds/rooms, random Numberlink path covers, random Nuribou straight-black
  segment boards, random Nurikabe black growth and islands, random
  Nurimisaki white regions from a no-monochrome two-colouring, random Star
  Battle star sets and regions).

## Adapter / solution-format note (Hotaru)

The site Hotaru solver labels corner path tiles by their two grid-edge
directions (for example `dl`), while the frozen verifier's `nextDirs()`
expects travel directions (incoming/outgoing). The old frozen 4x4 loop had no
intermediate corner, so this was latent. The wide Hotaru adapter re-labels
those corner marks before verification (the path is unchanged, the solver is
unchanged, and the unchanged independent verifier still checks the rules).
Without that normalization the wide Hotaru run would show 10/10
`solver solution rejected: invalid path mark`; with it Hotaru passes 10/10.
The old frozen Hotaru result is untouched. No other wide task needed an
output-format normalization.

## Construction limitations of the wide generators

These are generator-distribution limits, not solver-driven filtering. They
should be read when interpreting the new pass rate. The nine Phase 3 modules
have their own construction limits in the “Tasks added in v2” table below.

- **Balanceloop, Castlewall, Yajilin, Masyu, MoonSun, Nagare, Hotaru:
  arbitrary cell loops** are grown from a 2x2 square by 2-cell detours. This
  produces a broad but not uniform family of simple loops. For Hotaru the
  dot paths form a single cycle (the site solver requires one connected
  network); for Nagare all non-loop cells are black; for MoonSun rooms are
  grown from loop-cell seeds.
- **Binairo, Doppelblock, Easy as ABC, Sudoku, Skyscrapers, Hitori:**
  solutions come from a cyclic/Latin-square (or circulant binary) construction
  with row/column/symbol permutations. This is a restricted solution family,
  not a solver condition. Binairo moved from row-permutation backtracking to
  a fast circulant constructor because the 14x14 backtracking construction
  could take minutes for some fixed seeds; the manifest was not changed.
- **Chocona, Choco Banana:** reference solutions use non-touching rectangles
  (Chocona) or a packing of separated chocolate rectangles with banana
  components checked to be non-rectangular. Touching/merged shaded rectangles
  are valid in Chocona but not produced.
- **Fillomino:** the original frozen constructor grew regions only up to 13
  cells. The separate wide constructor now permits board-area regions. Its
  growth order still limits the region-shape family.
- **Ncells:** equal-size regions are contiguous segments of a random
  Hamiltonian path, so region shapes are path-shaped.
- **Nanro:** the original frozen constructor uses guillotine rectangles. The
  separate wide constructor now grows connected irregular rooms. Counts are
  a proper colouring of the room-adjacency graph, and shading is found by a
  bounded connected growth search.
- **Norinori, LITS:** rooms are grown around non-touching dominoes or
  tetrominoes, so every room has exactly one such seed object by
  construction.
- **Nuribou:** black components are placed as straight segments; white
  islands are the components of the complement (one clue each).
- **Nurimisaki:** the white region is taken from a Yin-Yang-style two-colouring
  (both colours connected, no monochrome 2x2); every white leaf is clued.
- **Slitherlink:** loops are boundaries of random simply connected
  polyominoes; this is a valid but restricted loop family.

## Tasks added in v2 (9)

These nine tasks were outside the v1 51-task suite and the Phase 2 wide
results. Phase 3 added the wide modules below; they are part of the v2
manifest and the v2 result. The v1 manifest and its results remain historical
and do not include them.

| Task | Previous blocker | V2 construction | V2 result |
|---|---|---|---|
| aqre | random connected black solution avoiding 4-runs plus a random region partition; frozen code has one fixed 8x8 pattern and one total clue | connected black growth hitting every 4-window; random guillotine regions; one exact clue per region; optional prefilled black cells | 9/10, 1 timeout |
| aquapelago | random diagonal islands with water constraints; frozen code only shifts a checkerboard | mandatory parity lattice plus random diagonal connectors, with water connectivity checked; one clue per island | 10/10 |
| heteromino | random tromino tiling with adjacent-shape differences; frozen code has two fixed tilings | random black cells plus exact-cover search over the six oriented straight/L trominoes; adjacency check | 10/10 |
| onsen | several disjoint loops that each visit every room; frozen code fixes one perimeter loop and two rooms | **one** random loop; rooms grown from equal-length loop arcs; one clue | 3/10, 7 timeouts |
| rippleeffect | a room partition whose value set is exactly 1..roomSize with distance constraints; frozen code fixes column rooms and a cyclic Latin square | random rooms (guillotine or grown), boards 5x5..7x7; MRV value search; random clue subset | 10/10 |
| shakashaka | random triangle/rectangle solutions; frozen code uses one 4x4 pattern | local-rule backtracking over 4x4..9x9 boards; requires a black clue and a triangle; many black clues | 10/10 |
| shimaguni | a joint room/shading search with per-room connectivity and adjacent-count constraints; frozen code fixes four rooms | random rooms, adjacency colouring for counts, connected shading candidates per room solved by CSP; clue subset | 10/10 |
| spiralgalaxies | a symmetric region partition around arbitrary dots; frozen code has two 2x4 rectangles | random guillotine rectangle partition; **galaxies are rectangular only** | 10/10 |
| statuepark | random placement of every shape-set piece with non-touching and connected-empty constraints; frozen code fixes all five placements and marks every piece cell | randomized min-domain packing, no touching, connected empty cells checked; tetrominoes 6x7..8x9, pentominoes 13x13..14x14; random clue subsets | 8/10, 2 timeouts |

All original 51 logic tasks have a wide module named
`generalization/puzzles/<id>.js` and appear in `generalization/seeds.json`;
all 60 appear in `generalization/seeds_v2.json`. The v2 generator test registry
has 60 files.

## Reproducing the audit numbers

The "U" column was produced with:

```bash
cd atlas
node - <<'NODE'
const fs = require('fs');
const { loadPuzzle } = require('./lib/contract');
const m = JSON.parse(fs.readFileSync('seeds.json', 'utf8'));
for (const [id, e] of Object.entries(m.tasks)) {
  const p = loadPuzzle(id);
  if (p.group !== 'logic') continue;
  console.log(id, new Set(e.seeds.map((s) => JSON.stringify(p.generate(s).instance))).size + '/20');
}
NODE
```

The old frozen results and the old manifest were not modified.

## Phase 2 solver audit (2026-12-31)

After the Phase 1 audit and wide run, the vendored site solvers (the source copy
under `atlas/vendor/site-logic/js/`) were fixed. The task verifiers were **not**
modified. The wide generators and the v1 seed manifest were also unchanged.

### Correctness defects fixed in the solvers

- **LITS**: the incremental 2x2 check only caught a block when the newly placed
  tetromino supplied the final cell. It now checks every 2x2 containing the
  newly placed cells after the whole tetromino is placed.
- **Nuribou**: equal-size black components were compared only for adjacent
  directions around a white cell. The solver now compares all pairs.
- **Castlewall**: directional/colour hint triggers were skipped at clue cells;
  a final all-hints check was added.
- **Heyawake**: the old white-run prune counted borders from the board edge and
  missed the second black cell's border. It was replaced by the exact
  black-pair rule used by the independent verifier.
- **Yajisan-Kazusan**: undecided cells shared the 0 (unshaded) value, so clues
  were forced before shade status was known. The solver now uses an explicit
  undecided state and only forces known-white arrows.
- **Nurimisaki**: the clue lower bound counted known white cells beyond
  undecided cells. The lower bound now stops at the first undecided cell.
- **Country Road**: the isolated-empty branch restored `regionRemaining`
  twice; the Int16 counter overflowed after many backtracks and caused false
  pruning. The duplicate restore was removed.
- **Yin Yang**: the known fixed-cell monochrome-square defect was already fixed
  in commit `0dbc097`; the Phase 2 wide run produced no invalid Yin Yang
  output. No additional correctness change was needed.

### Performance changes kept

- **Cave**: clue lower/upper feasibility and potential cave/wall connectivity
  pruning.
- **Haisu / Haisu Slow**: Warnsdorff ordering, early goal-entry skip, and
  region leave/complete feasibility pruning.
- **Yin Yang**: potential-connectivity pruning for both colours.
- Forward-checking for Skyscrapers and symbol-feasibility pruning for Moonsun
  were tried and reverted (no improvement). No internal solver timeout or
  manifest timeout was raised.

### Results and remaining limitations

- Wide suite (51 tasks x 10): **364/510 (71.4%) pre-fix → 433/510 (84.9%)
  post-fix**. Pre-fix had 41 correctness failures (15 invalid, 26 false
  no-solution); post-fix has **0** correctness failures and 77 timeouts.
- Frozen suite (67 tasks x 20): **1,340/1,340** both before and after.
- 29 of the 51 wide tasks pass 10/10 after the fixes. The remaining 0/10 task
  is Moonsun.
- The largest remaining timeout groups after Phase 2 are Moonsun (10),
  Masyu (8), Balance Loop (7), Nagare (7), Tren (7), Skyscrapers (5), and
  Haisu Slow (4). These need algorithmic redesign rather than a budget change.
- As of Phase 2, the 9 logic tasks listed above had no natural wide
  generator: aqre, aquapelago, heteromino, onsen, rippleeffect, shakashaka,
  shimaguni, spiralgalaxies, statuepark. Phase 3 added them in v2; the v1
  result still excludes them.
- The pre-fix wide results remain at `generalization/results/`; post-fix
  results are at `generalization/results_postfix/`. Pre-fix frozen results
  remain at `atlas/results/frozen/`; post-fix results are at
  `atlas/results/frozen_postfix/`.

## Phase 3 solver audit (historical, 2026-12-31)

Phase 3 added the nine wide modules above and reduced the remaining v1
timeouts. The v1 manifest (`seeds.json`) and its results were not modified.
The independent verifiers were **not** modified, and no task or internal
solver timeout budget was raised.

### Solver changes

- **Moonsun**: replaced raw edge enumeration with branch-and-propagate. Regions
  choose one symbol type; all symbols of that type are forced onto the loop
  and the other type is forced off. Local degree propagation, MRV cell
  completion, early rejection of closed cycles that cannot be the single loop,
  and a final independent check keep the search small. v1 wide: 0/10 -> 10/10;
  frozen: 20/20.
- **Masyu**: replaced the edge search with local-pair propagation and MRV
  cell branching. Circle configurations now enforce straight/turn shapes and
  the white/black neighbour-turn rules during the search, not only at the
  leaf. v1 wide: 2/10 -> 10/10; frozen: 20/20.
- **Balance Loop**: added incremental clue pruning. For every already-assigned
  clue, the two arms have a current run length and a maximum possible run
  length; colour and sum constraints are checked against those intervals. v1
  wide: 3/10 -> 9/10 (one timeout remains); frozen: 20/20.
- **Nagare**: replaced directed-edge enumeration with per-cell flow
  configurations. Black cells are unused, path clues fix the outgoing
  direction, and wind-ray requirements are precomputed per cell and enforced
  as flow-direction constraints. v1 wide: 3/10 -> 10/10; frozen: 20/20.
- **Tren**: added a sound empty-space interval for every placed vehicle that
  carries a clue: cells already assigned before/above the vehicle are fixed,
  later cells can still become empty or vehicles. A clue outside the interval,
  or two disagreeing clues on one vehicle, prunes the branch. v1 wide:
  3/10 -> 10/10; frozen: 20/20.

Regression checks for previously failing wide seeds were added to the task
tests. Old tests: 67/67; generalization generator tests: 60/60.

### Results

- **v1 wide (51 tasks x 10, same seeds):** 433/510 (84.9%) in Phase 2 ->
  **471/510 (92.4%)** in Phase 3, with timeouts **77 -> 39** and still zero
  correctness failures. 33 of 51 tasks pass 10/10.
- **v2 wide (all 60 tasks x 10, new seed namespace):** **534/600 (89.0%)**
  passed, 64 timeouts, 2 non-timeout failures (both Ncells false no-solution),
  0 invalid solutions; 38 of 60 tasks pass 10/10. The nine new modules
  contribute 80/90 (10 timeouts, 0 other failures).
- **Frozen (67 tasks x 20):** **1,340/1,340** before and after Phase 3. The
  current record is `atlas/results/frozen_phase3/`; `frozen/` and
  `frozen_postfix/` remain historical records.
- Historical v1 records: `generalization/results/` (Phase 1 pre-fix) and
  `generalization/results_postfix/` (Phase 2). Current records:
  `generalization/results_v1_phase3/` (v1) and `generalization/results_v2/`
  (v2).

### Remaining findings and blockers

- **Ncells solver completeness (new in v2):** the site solver's row-major
  region search only attaches a cell to an already adjacent region. The wide
  generator's Hamiltonian-path regions can be U-shaped, so two v2 seeds
  (920146654 and 1622457773) have valid reference partitions that the solver
  cannot represent and it reports “no solution” despite the reference solution
  verifying. This is a solver completeness bug, not a generator failure.
  Fixing it requires allowing cells to join a region before its eventual
  connectivity is established (or a redesign); it was not changed in this
  pass. **Phase 4 fixed this with an exact-cover solver; see the Phase 4
  solver audit.**
- **Timeouts greater than 1 in v1:** Haisu 3, Haisu Slow 4, Skyscrapers 5,
  Nanro 4, Nurikabe 3, Yajilin 3, plus 2 each for Battleship, Doppelblock,
  Ncells, Numberlink, Slitherlink, and single timeouts elsewhere (39 total on
  18 tasks). In v2 the largest groups are Onsen 7, Doppelblock 6, Haisu 6,
  Haisu Slow 5, Stostone 5, Yajilin 5, Skyscrapers 4, Nuribou 4, and smaller
  groups (64 total on 22 tasks).
- **New generator limits:** the v2 additions are valid constructors but still
  restricted families; see the “Tasks added in v2” table above (one-loop
  Onsen, rectangular Spiral Galaxies, parity-lattice Aquapelago, etc.).
  None is solver-filtered.
- The frozen suite remains 1,340/1,340; the v1 and v2 wide suites now have
  separate manifests, seeds and raw result records.

## Phase 4 solver audit (2026-12-31)

Phase 4 changes only the vendored Ncells solver and its tests. The v1/v2
manifests, independent verifiers, all other solver files and all historical
results were unchanged. No rule was weakened and no manifest or internal
solver timeout/solution limit was raised.

### Ncells completeness fix

The old solver filled cells in row-major order and only allowed a cell to join
an already adjacent existing region. Valid partitions with a region cell that
has no earlier (above/left) same-region neighbour — e.g. U-shaped regions from
the wide generator's Hamiltonian-path family — were not representable. It
returned false “no solution” for v2 seeds 920146654 and 1622457773 despite
valid reference partitions.

The new solver uses exact cover over connected region candidates:

- For a clue cell `p` inside candidate `C`, the number of neighbours in a
  DIFFERENT region is exactly `degree(p) - |neighbors(p) ∩ C|`, because every
  neighbour outside `C` is necessarily in another region. Candidate validity is
  therefore local.
- It generates all connected `regionSize`-cell candidates level by level,
  prunes them with the local clue condition, and exact-covers the board with
  dynamic-MRV backtracking. This is complete for arbitrary connected region
  shapes.
- The 3,500 ms timeout and 20-solution limit are unchanged.

Regression tests in `tests/ncells.test.js` cover the two exact v2 seeds
(920146654, 1622457773), the additional v2 U-shape seeds 1232550134 (previous
v2 timeout) and 1713233677 (previous near-timeout pass), and the v1 U-shape
seed 313024353. Each test asserts that the reference partition really has a
non-monotone region, that the solver does not time out, and that every returned
solution passes the independent verifier. All 67 original task tests and all 60
generalization generator tests pass.

### Results

| Ncells task | Phase 3 | Phase 4 |
|---|---:|---:|
| v1 wide (10 seeds) | 8/10, 2 timeouts | 10/10, 0 timeouts |
| v2 wide (10 seeds) | 7/10, 1 timeout, 2 false no-solutions | 10/10, 0 timeouts |
| Frozen (20 seeds) | 20/20 | 20/20 |

The two exact v2 seeds now solve in about 104 ms and 73 ms; the previous v2
timeout seed 1232550134 solves in about 99 ms. All generated reference
solutions still verify (0 generation failures).

The full-suite reruns were made while unrelated jobs loaded the shared 4-core
host (load average roughly 7-14). Frozen was unaffected (1,340/1,340). Seven
unchanged tasks in each wide suite lost borderline timeout seeds that had
passed near the internal limit in Phase 3:

- v1: balanceloop, battleship, heyawake, kurotto, lits (two seeds),
  skyscrapers, yajilin (eight seeds total).
- v2: battleship, haisuslow, heyawake, lits, nanro, skyscrapers, yajilin.

No solver code for those tasks changed. The measured totals are:

| Suite | Phase 3 | Phase 4 (measured) |
|---|---:|---:|
| v1 wide (51 × 10) | 471/510, 39 timeouts, 0 other | 465/510, 45 timeouts, 0 other |
| v2 wide (60 × 10) | 534/600, 64 timeouts, 2 other | 530/600, 70 timeouts, 0 other |
| Frozen (67 × 20) | 1,340/1,340 | 1,340/1,340 |

The Ncells-specific improvement is unambiguous, but the full-suite totals are
not a clean performance comparison with Phase 3 because of the external load.
They should be re-measured on a quiet host before being used as a performance
baseline.

### Remaining limitations

- No additional timeout solver work was attempted in Phase 4. On the clean
  Phase 3 baseline the largest remaining v2 timeout groups were Onsen 7,
  Doppelblock 6, Haisu 6, Haisu Slow 5, Stostone 5, Yajilin 5, Skyscrapers 4,
  Nuribou 4 and smaller groups.
- The Ncells solver enumerates connected candidates; candidate counts can grow
  quickly for very large `regionSize`/boards. It completes quickly on the
  frozen and wide instances (region sizes 3-9) within the unchanged limit.
- The Phase 4 full-suite totals are load-contended as described above; the
  Ncells correctness fix and zero-correctness-failure v2 state are not.

## Phase 5 clean-host rerun (2026-12-31)

No solver, verifier, manifest or harness changed after Phase 4. The v1 and v2
wide suites were re-run without unrelated host load (load average 0.93 before
starting; the run's own four Node workers took it to about 4-4.9). The frozen
suite was unchanged and not re-run.

| Suite | Phase 4 (load-contended) | Phase 5 (clean) | Timeouts | Other failures |
|---|---:|---:|---:|---:|
| v1 wide (51 x 10) | 465/510, 45 timeouts | **481/510 (94.3%)** | 29 | 0 |
| v2 wide (60 x 10) | 530/600, 70 timeouts | **544/600 (90.7%)** | 56 | 0 |
| Frozen (67 x 20) | 1,340/1,340 | 1,340/1,340 (not re-run) | 0 | 0 |

Ncells is 10/10 in both wide suites. No invalid solution or false no-solution
appeared in either current run (generation failures 0). The remaining v2
timeouts are Onsen 7, Doppelblock 6, Haisu 6, Haisu Slow 5, Yajilin 5,
Skyscrapers 4, Stostone 4, Numberlink 3, Nuribou 3 and smaller groups; the
remaining v1 timeouts are Skyscrapers 5, Nanro 3, Nurikabe 3, Yajilin 3 and
smaller groups. Raw results: `results_v1_clean/` and `results_v2_clean/`.


## Phase 8 final solver and generator audit

Date 2026-12-31. This is an Atlas-repository-only update. Five vendored site
solvers changed. The original puzzle modules, independent verifiers, rule
contracts, manifests, timeout limits, and solution caps did not change. No
live-site file was edited and no solver-outcome generator filter was added.

### Solver changes and correctness evidence

- **Choco Banana:** connected clue regions use the reachable undecided-cell
  capacity as an upper bound. Timer polling counts visited nodes, and clue
  adjacent-to-clue ordering exposes contradictions sooner. Existing 4,000 ms
  and solution limits remain unchanged.
- **Fillomino:** staged passes add values from the clue domain through the
  complete board-area domain. Residual-area subset sums skip impossible
  domains, while clues whose duplicate regions would exceed board area are
  required to remain connected through cells still available to that value.
  Existing 5,000 ms and five-answer limits remain unchanged.
- **Gokigen:** every vertex clue checks its current diagonal count and the
  maximum still available from adjacent unset cells. Existing limits remain
  unchanged.
- **Magnets:** domino states are domains, touching dominoes propagate only
  mutually supported states, and line clues use exact correlated plus/minus
  sum support before MRV branching. Existing 3,500 ms and 100-answer limits
  remain unchanged.
- **Kurotto:** zero clues force adjacent white cells. Connected-component
  capacity and closure bounds reject impossible clues, exact clue regions
  force white or black cells, and clue participation orders branches. Existing
  3,500 ms and 100-answer limits remain unchanged.

The prior wide timeout seeds in the affected task groups pass as part of the
full final runs. Kurotto also had one load-contended v1 kill during an
intermediate run and a v2 timeout in a focused check. Both seeds are included
in the Kurotto regression test and pass within the unchanged budget. Every
answer returned on the frozen and
both wide manifests was independently checked. The raw audit covers 15,676
answers in 900 trials with no invalid answers, duplicate answers within a
trial, cap violations, or timeouts.

### Generator widening

Nanro rooms are now grown as connected regions from distinct board seeds.
Reconstruction from the unchanged border-array instance contract finds 105
non-rectangular rooms among 134 rooms across the 20 fixed v1/v2 seeds. This
expands the old guillotine-rectangle family while keeping adjacency coloring,
connected shading construction, and independent reference verification.

Fillomino's wide generator now chooses a maximum region size up to total board
area instead of 13. Its unchanged verifier accepts the same region-size rule.
The fixed v1/v2 references contain 14 regions larger than 13 cells, and the
largest is 36 cells. Tests verify these references and guard construction
against solver calls. Neither constructor checks solver outcome. The manifests
and their SHA-256 values are unchanged.

### Final measurements

| Suite | Phase 6 before | Phase 8 after | Timeout change | Other failures |
|---|---:|---:|---:|---:|
| v1 wide | 493/510, 17 timeouts | **510/510, 0 timeouts** | -17 | 0 |
| v2 wide | 577/600, 23 timeouts | **600/600, 0 timeouts** | -23 | 0 |
| Frozen | 1,340/1,340 | **1,340/1,340** | 0 | 0 |
| Space | 60/60 | **60/60** | 0 | 0 |

New raw records are `results_v1_phase8_20261231/`,
`results_v2_phase8_20261231/`, `atlas/results/frozen_phase8_20261231/`, and
`space/results_v1_phase8_20261231/`. The v1 and v2 final runs used one worker
each. Frozen used two workers, and space used one. `validation_phase8_20261231/`
contains environment details, exact commands, periodic load samples, suite
logs, all-test-runner logs, and the raw-solution record. Across final suite
measurements, sampled one-minute host load ranged from 2.65 to 5.25. The host
had other active workloads during the measurements, so timings are reported
with their recorded load context.

All three test runners pass after the final edits: 67 original puzzle files,
60 logic generator files, and 6 space generator files. The Tangram contract
audit reproduces its committed JSON and its original task test passes.

The generalization limit remains sample-based. Nanro's growing-region process
and Fillomino's randomized growth do not uniformly sample valid instances.
The solver searches still have worst-case exponential behavior, and these
fixed seed results do not prove arbitrary-instance completeness. Other
constructors were left unchanged where the audit did not establish a concrete
fixable blind spot.

## Phase 6 solver and space audit (historical)

Date 2026-12-31. Changes remain in this repository on the existing branch.
No live-site file, original generator, independent verifier, historical
manifest, timeout budget or solution cap was changed. The frozen and wide
historical records remain preserved.

### Retained solver improvements

- Doppelblock uses complete line permutations with two indistinguishable
  black cells and every number once. Candidates enforce givens and the sum
  between the black cells. Row and column domains propagate supported values
  at every crossing, then branch on a minimum-size domain. This also removes
  premature sum checks with prefilled black cells.
- Skyscrapers uses a shared permutation table grouped by both visibility
  counts, clue and given filtering, crossing-support propagation and
  minimum-domain branching. Fully fixed boards now still enforce visibility
  clues. The previous search could return an invalid fully fixed board.
- Haisu and Haisu Slow use edge variables. Ordinary cells have degree two,
  while S and G have degree one. A room visited k times has exactly 2k minus
  its number of global endpoints selected boundary edges. Exact-count
  propagation, selected-cycle rejection and potential connectivity reduce
  search before reconstructing the original arrow output.
- Onsen uses unused or labeled degree-two cell configurations. Reciprocal
  edges agree on loop labels. Every loop occupies its clue number of cells
  in every room. In a multi-room board, each contiguous loop segment has
  exactly two room-boundary crossings. Count bounds, potential connectivity
  within rooms and across the board, and minimum-domain branching replace
  row-major enumeration. Explicit tests cover multiple loops and one room.
- Yajilin uses shaded or degree-two loop cell configurations. Propagation
  enforces reciprocal edges, nonadjacent shading, exact arrow counts and
  potential single-loop connectivity. Minimum-domain branching replaces
  row-major enumeration. Strict clue validation prevents numeric-string
  coercion from yielding an independently rejected output.

The original internal limits remain 3,500 ms for Haisu, Haisu Slow, Onsen,
Skyscrapers and Yajilin. Doppelblock retains its existing harness limit and
has no added internal timeout. Solution caps remain 10 for Doppelblock,
5 for each Haisu solver and 20 for the other three.

### Correctness evidence

All changed task tests include raw-output verification and former timeout
cases. Small-board exhaustive comparisons cover both Haisu tasks, Onsen,
Yajilin, Doppelblock and Skyscrapers. Impossible givens and clue combinations
are covered. Timeout tests retain enforcement of the existing internal
limits.

`check_raw_solutions.js` separately validates every returned raw answer on
all applicable fixed frozen, v1 and v2 seeds for the six changed solvers.
The record in `validation_phase6_20261231/raw_solutions.json` checks
1,558 answers across 230 trials with zero invalid answers and zero timeouts.
Normal full harness trials independently verify the existing adapters'
returned solutions. All wide generated-instance hashes match Phase 5.

### Before and after

| Changed task | v1 Phase 5 | v1 Phase 6 | v2 Phase 5 | v2 Phase 6 |
|---|---:|---:|---:|---:|
| Doppelblock | 8/10 | 10/10 | 4/10 | 10/10 |
| Haisu | 9/10 | 10/10 | 4/10 | 10/10 |
| Haisu Slow | 8/10 | 10/10 | 5/10 | 10/10 |
| Onsen | outside v1 | outside v1 | 3/10 | 10/10 |
| Skyscrapers | 5/10 | 10/10 | 6/10 | 10/10 |
| Yajilin | 7/10 | 10/10 | 5/10 | 10/10 |

| Full suite | Phase 5 | Phase 6 | Timeout delta | Other failures |
|---|---:|---:|---:|---:|
| v1 wide | 481/510, 29 timeouts | 493/510, 17 timeouts | -12 | 0 |
| v2 wide | 544/600, 56 timeouts | 577/600, 23 timeouts | -33 | 0 |
| Frozen | 1,340/1,340 | 1,340/1,340 | 0 | 0 |

The required original and logic-generator runners pass 67/67 and 60/60
test files. The separate space runner passes 6/6 files and manifest checks.
The full frozen rerun also passes all 1,340 trials.

The full runs used four workers sequentially on the four-core host, starting
at load average 0.64. `validation_phase6_20261231/` preserves environment,
five-second load samples, run times, test logs and seed-level comparisons.
One-minute load ranged 0.64–3.90 during v1 and 3.75–4.99 during v2.
No development benchmark ran alongside the full measurements.

Every changed solver's wide task passes all applicable seeds. V1 includes
borderline timing variation on unchanged solvers. Nanro exchanged one pass
and one timeout, leaving its total unchanged. Slitherlink lost one prior
pass, which moved from 4020.4 to 4024.7 ms. The measured v1 total therefore
increases by 12 while the five changed v1 tasks gain 13. The full result
retains this timing loss. V2 changes exactly the six improved task groups.

### Space audit and suite

`SPACE_AUDIT.md` audits all seven old generators. All seven vary serialized
instances over the twenty frozen seeds, and none has duplicate generator
function definitions. Pentomino has only four transformed full tilings and
shares its old constructor with its solver. Tangram varies only starting
scatter around one square target and one stored answer.

The independent `space/` suite covers Huarong Dao, Pentomino, Pyraminx,
Rubik's Clock, Rubik's Cube and Square-1 with ten fixed new seeds each.
Manifest SHA-256 is
`6488815cc4a1ad4a186592dddfe83ba6249a1db7022c5dfb270d184db5d1b48d`.
Its two-worker run passes 60/60 with no generation failures, timeouts or other
failures. Generators never call or filter by the tested solver. Original
space solvers, verifiers and budgets are reused unchanged.

Tangram is explicitly excluded because the unchanged target contract accepts
only its square silhouette. Construction limits, reachable-state sampling
biases and the fixed-tip Pyraminx model are documented in the space audit
and `space/README.md`. Cube and Pyraminx change sampling distributions within
models already broadly exercised by their old generators.

### Remaining timeout groups and limits

- V1 has 17 timeouts across 11 tasks. Nanro 3, Nurikabe 3, Numberlink 2,
  Slitherlink 2, and one each in Balance Loop, Battleship, Choco Banana,
  Fillomino, Gokigen, Magnets and Yin Yang.
- V2 has 23 timeouts across 12 tasks. Stostone 4, Numberlink 3, Nuribou 3,
  Balance Loop 2, Magnets 2, Slitherlink 2, Statue Park 2, and one each in
  Fillomino, LITS, Nanro, Nurikabe and Tren.
- Doppelblock and Skyscrapers enumerate full line permutations, whose table
  size grows factorially. Validation covers the existing board sizes through
  9x9. This design has memory and construction costs on substantially larger
  boards.
- Onsen and Yajilin still have exponential search in the worst case.
  Propagation and small exhaustive checks establish sound local deductions,
  while the declared samples provide the measured coverage.
- No wide constructor claims exhaustive or uniform coverage of arbitrary
  puzzles. The old logic limitations and new space limits remain documented.

These are the historical Phase 6 records. Current full wide records are
`results_v1_phase8_20261231/` and `results_v2_phase8_20261231/`. The current
frozen record is `atlas/results/frozen_phase8_20261231/`. Phase 6 and Phase 5
records remain preserved.
