# Third-party notices

- **Skewb move model.** `tasks/skewb.py` and `site/assets/skewb.js` use the
  Skewb face/corner move cycles and orientation increments documented in
  [unixpickle/skewb](https://github.com/unixpickle/skewb) (`skewb.go`,
  `move.go`). Only the factual move definitions were reused; the Python/JS
  solvers, verifier, harness and site are newly written here.
- **Skewb facts.** State count 3,149,280 and God's number 11 are standard
  results (see Jaap Scherphuis, "Skewb", jaapsch.net/puzzles/skewb.htm).
- **Heuristic Learning framing.** Inspired by Jiayi Weng's "Beating Neural
  Nets with Code" / 365B-style community experiments. No code from those
  projects is included here.
- **rubik-solver (Atlas Rubik's Cube task).** `atlas/vendor/rubik-solver/`
  contains the MIT-licensed npm package `rubik-solver` 0.1.2 (CJS build
  `dist/index.js`, renamed `rubik-solver.cjs`), which implements Kociemba's
  two-phase 3x3 solver. The license and upstream README are kept next to the
  bundle; only `initSolver`, `Cube.fromString` and `solve` are used. The Atlas
  facelet move model in `atlas/lib/cube.js` and the task module were written
  here and cross-checked against the library's moves.
- **PzMCiphertool logic solvers.** `atlas/vendor/site-logic/js/` is a verbatim
  copy of the 61 logic puzzle solver files from the owner's PzMCiphertool
  frontend (`logic/js/*.js`), included so the Atlas benchmark runs the original
  algorithms headlessly. They are first-party code, not third-party code.
