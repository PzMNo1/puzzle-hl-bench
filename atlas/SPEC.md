# Atlas puzzle module contract

Every task lives in `atlas/puzzles/<id>.js` and is a CommonJS module exporting
one object. The harness never reads the generator's solution when judging the
solver; it only passes the generated `instance` to `solve`, then calls
`verify` on the returned solution. The verifier must check the rules from the
instance, not compare against the generator's answer.

Required fields:

- `id`: same as the filename (e.g. `akari`).
- `name`: human-readable English name (e.g. `Akari`).
- `group`: `logic` or `space`.
- `siteSolver`: name of the main-site solver function in
  `vendor/site-logic/js` (e.g. `solveAkari`), or `null` if not applicable.
- `source`: provenance string (relative path in the main site, e.g.
  `logic/js/2_Akari.js`).
- `rules`: short English description of the puzzle (1–3 sentences).
- `rulesZh`: short Chinese description for the atlas site (1–2 sentences).
- `generate(seed)`: deterministic function of `seed` (any integer). Returns
  `{ instance, solution }` where both are plain JSON-serialisable data. Use
  `require('../lib/rng').makeRng(seed)` for randomness. The returned
  `solution` must satisfy `verify(instance, solution)`.
- `solve(instance)`: solves an instance and returns a canonical solution in the
  same format the generator returns. It must not read the seed or any
  out-of-band answer. For logic puzzles it should normally call the original
  site solver through `require('../lib/site').solver('solveX')` (deep-clone the
  instance first because some site solvers mutate their input). If the site
  solver returns `{solutions, timeout}`, use the first solution; throw a clear
  `Error('no solution found ...')` if none. If the site solver is unreliable,
  you may add a better heuristic solver in `puzzles/<id>.js` or
  `solvers/<id>.js` and report this.
- `verify(instance, solution)`: independent rule check. Return
  `{ok: boolean, reason?: string}` (true/false also accepted). Must accept
  every valid solution, not only the generator's. Must reject obviously
  invalid solutions.
- Optional: `timeoutMs` (default 10000), `render(instance, solution)` for a
  future visual sample, `notes`.

Tests: `atlas/tests/<id>.test.js` is a standalone Node script using
`assert`. It should check at least:
  1. generated solutions verify for several dev seeds (not frozen seeds);
  2. the site solver (via `solve`) produces solutions accepted by `verify`;
  3. at least one deliberately invalid/tampered solution is rejected.
Run with `node tests/<id>.test.js`.

Rules: no npm dependencies, no reading frozen seeds, no modifications outside
`atlas/puzzles/`, `atlas/solvers/`, `atlas/tests/` (and results you own).
Everything must run with Node 18+ from the `atlas/` directory.
