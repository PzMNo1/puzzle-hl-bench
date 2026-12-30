# rubik-solver (vendored)

Upstream npm package: `rubik-solver` 0.1.2
License: MIT (see LICENSE)
File: `rubik-solver.cjs` is the package's CommonJS build `dist/index.js`, renamed.

It provides a Kociemba two-phase 3x3 cube solver (`initSolver`, `Cube`,
`solve`, `scramble`). Only `initSolver`, `Cube.fromString` and `solve` are used
by the atlas `rubikscube` task. The state-move model used by the atlas
generator/verifier is our own `lib/cube.js` and was cross-checked against this
library's moves on solved and random states.
