# Skewb benchmark notes

## Model and move reference

A state is an immutable 14-integer tuple. Entries 0–5 are center piece IDs. Entries 6–13 encode corners as `piece * 3 + orientation`. The solved tuple is `(0,1,2,3,4,5,0,3,6,9,12,15,18,21)`. Center orientation is omitted, as in the standard Skewb model. The standard reachable state count is 3,149,280.

For each clockwise move, the following assignments are `new[position] = old[position]`. A prime move reverses the three-cycle and negates the listed corner twist modulo 3.

| Move | Center cycle | Corner cycle | Twisted positions and increment |
|---|---|---|---|
| B | 5←3, 1←5, 3←1 | 2←1, 4←2, 1←4 | 0, 1, 2, 4 by +1 |
| L | 2←5, 1←2, 5←1 | 6←0, 5←6, 0←5 | 0, 4, 6, 5 by +2 |
| R | 4←1, 3←4, 1←3 | 3←5, 0←3, 5←0 | 0, 1, 3, 5 by +2 |
| U | 0←3, 5←0, 3←5 | 6←3, 0←6, 3←0 | 0, 2, 3, 6 by +2 |

Tests check each move and inverse, order three, and each clockwise assignment directly against the supplied reference actions.

## Python API and solvers

`tasks/skewb.py` exports `make(seed, length)`, `verify(instance, solution)`, `apply_move`, `apply_solution`, `solved`, and `solve(instance, variant, time_limit, node_limit)`. Python scrambles use `random.Random(seed)`, contain exactly the requested positive length, avoid adjacent turns on one face, and are regenerated if they happen to be solved. The solver builds its initial state from the scramble, then searches from that state without consulting the scramble sequence.

- **v0** uses iterative deepening through the standard diameter bound of 11 and prunes only an immediate inverse. It is intentionally expensive and can return a `node_limit` or `time_limit` failure.
- **v1** builds a solved-side breadth-first table through depth 5 on every call, then searches from the scrambled state through depth 6. This is a complete meet-in-the-middle search for states reached by scrambles of at most 11 moves.
- **v2** reuses a process-wide solved-side depth-5 table. The first call charges table construction to its time and node limits. Later calls reuse only generic states and paths generated from solved, with no seed-specific answers.

v1 and v2 solve all fixed benchmark cases below. They do not explicitly search total solution depth in order, so their returned solutions are not promised to be optimal. All variants return `solution: null` on search limits.

## Python benchmark

The fixed benchmark runs seeds 2400–2423 at each length. v0 uses a 2-second and 200,000-node limit per case. v1 and v2 use 10 seconds and 2,000,000 nodes. A solved count means the returned answer passed `verify`. Node counts include solved-side table construction on every v1 call and on the cold v2 call. v2 seconds also include that first table build. Timings are from one local run and will vary by machine.

| Variant | Length | Solved | Mean nodes | Mean seconds | Max solution length |
|---|---:|---:|---:|---:|---:|
| v0 | 5 | 24/24 | 14,522.7 | 0.051180 | 5 |
| v0 | 8 | 1/24 | 193,939.3 | 0.756290 | 6 |
| v0 | 11 | 0/24 | 200,000.0 | 0.739120 | — |
| v1 | 5 | 24/24 | 2,073.0 | 0.074641 | 5 |
| v1 | 8 | 24/24 | 2,096.0 | 0.071162 | 8 |
| v1 | 11 | 24/24 | 2,153.9 | 0.061893 | 9 |
| v2 | 5 | 24/24 | 86.4 | 0.001936 | 5 |
| v2 | 8 | 24/24 | 23.0 | 0.000480 | 8 |
| v2 | 11 | 24/24 | 80.9 | 0.001549 | 9 |

Run unit tests with `python3 tests/test_skewb.py`. Run the benchmark with `python3 tests/test_skewb.py --bench`.

## Demo cases

`site/assets/skewb_cases.json` contains 12 Python-generated cases with lengths 3–11, including eight cases of length 8–11. Each stores the scramble, a v2 solution, its length, and v2 nodes and elapsed seconds. The generation command was:

```sh
python3 -c 'import json; from tasks.skewb import make, solve, verify; lengths=[3,4,5,6,7,8,8,9,9,10,10,11]; cases=[]
for seed,length in zip(range(4100,4112),lengths):
    instance=make(seed,length); result=solve(instance,"v2",time_limit=10.0,node_limit=2_000_000)
    assert result["solution"] is not None and verify(instance,result["solution"])
    cases.append({"seed":seed,"length":length,"scramble":instance["scramble"],"solution":result["solution"],"solution_len":len(result["solution"]),"solver_stats":{"variant":"v2","nodes":result["nodes"],"seconds":result["seconds"]}})
open("site/assets/skewb_cases.json","w").write(json.dumps(cases,indent=2)+"\n")'
```

## JavaScript port and validation

`site/assets/skewb.js` is plain browser/Node JavaScript. It attaches `window.Skewb` in a browser and exports through `module.exports` in Node. Its API includes move application, solved checks, scramble conversion and generation, an encode/decode state string, and a v2-style cached meet-in-the-middle solver. The JavaScript scramble generator uses Mulberry32 seeded from a number or a string hash, so its sequences are deterministic but are not intended to match Python's `random.Random` output.

`node tests/test_skewb.js` passed 20 generated scrambles across lengths 5–11, all direct reference move checks, a browser-global smoke test, and all 12 Python-generated demo cases. In the recorded run, the 20 random-case JS solver timings averaged 1.843 ms and peaked at 33.226 ms. The remaining 19 warm calls averaged 0.191 ms and peaked at 1.030 ms. The first call includes construction of the solved-side table. These are local Node timings and can vary by host.

## Source-size accounting

Byte counts are UTF-8 source/file bytes from `stat`. The solver function counts use `len(inspect.getsource(function).encode("utf-8"))`. The variant function count is its entrypoint only. v1 and v2 share the listed bidirectional core and table builder.

| File or function | Bytes |
|---|---:|
| `tasks/skewb.py` | 11,031 |
| `tests/test_skewb.py` | 6,499 |
| `site/assets/skewb.js` | 7,676 |
| `tests/test_skewb.js` | 4,326 |
| `site/assets/skewb_cases.json` | 4,664 |
| `docs/skewb_notes.md` | 6,895 |
| `_solve_v0` entrypoint | 1,586 |
| `_solve_v1` entrypoint | 216 |
| `_solve_v2` entrypoint | 1,167 |
| Shared `_bidir_search` | 2,081 |
| Shared `_build_solved_table` | 843 |

Attributing the common BFS core and table builder to each bidirectional variant gives 3,140 bytes for v1 and 4,091 bytes for v2. These subtotals exclude the state, result, and limit helpers shared by all variants. The v0 subtotal is its 1,586-byte entrypoint before those shared helpers.

The six deliverables total 41,091 bytes in this snapshot.

## Limitations

Center orientation is not modeled. The Python solver cache is process-local, and the JS solver cache is page/process-local. Search limits can yield no answer, especially for v0. The benchmark and demo cases are deterministic, but measured seconds are not. No machine learning or per-seed lookup tables are used. The solver searches moves from the current state and uses only a generic solved-side table in v2.
