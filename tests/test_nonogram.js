'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ng = require('../site/assets/nonogram.js');

assert.deepStrictEqual(ng.runs([1, 1, 0, 1]), [2, 1]);

const cases = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site', 'assets', 'nonogram_cases.json'), 'utf8'));
let totalMs = 0;
for (const c of cases) {
  const instance = { size: c.size, row_clues: c.row_clues, col_clues: c.col_clues };
  const res = ng.solve(instance, { maxMs: 5000 });
  assert.ok(res.grid, `solve failed seed=${c.seed} reason=${res.reason}`);
  assert.ok(ng.verify(instance, res.grid), `verify failed seed=${c.seed}`);
  assert.deepStrictEqual(res.grid, c.solution, `solution differs seed=${c.seed}`);
  totalMs += res.ms;
}
// Clue-only acceptance: a wrong grid must be rejected.
const first = cases[0];
const bad = first.solution.map(row => row.slice());
bad[0][0] = 1 - bad[0][0];
assert.strictEqual(ng.verify({ size: first.size, row_clues: first.row_clues, col_clues: first.col_clues }, bad), false);
console.log(`nonogram.js: ${cases.length} cases solved and verified, total ${totalMs.toFixed(1)} ms`);
