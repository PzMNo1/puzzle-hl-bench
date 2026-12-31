'use strict';

const assert = require('node:assert/strict');
const puzzle = require('../puzzles/yajisankazusan');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = deepFreeze(puzzle.generate(seed));
  assert.deepEqual(puzzle.generate(seed), { instance, solution });
  const generated = puzzle.verify(instance, solution);
  assert.ok(generated.ok, 'generator seed ' + seed + ' ' + generated.reason);
  const solved = puzzle.verify(instance, puzzle.solve(instance));
  assert.ok(solved.ok, 'solver seed ' + seed + ' ' + solved.reason);
  const bad = clone(solution);
  bad[0][0] = bad[0][1] = 1;
  assert.equal(puzzle.verify(instance, bad).ok, false, 'adjacent shades at seed ' + seed);
}

function check(lines, clues = {}) {
  const grid = lines.map(line => Array.from(line, Number));
  return puzzle.verify({ rows: grid.length, cols: grid[0].length, clues }, grid).ok;
}
const arrow = (val, dir) => ({ val, dir });
const across = { '0,0': arrow(1, 'r') };
assert.ok(check(['001', '000', '000'], across));
assert.ok(check(['010', '000', '000'], across));
assert.ok(check(['100', '000', '000'], across)); // False clue is shaded.
assert.ok(check(['000', '000', '001'], { '2,2': arrow(1, 'l') }));
assert.equal(check(['000', '010', '000'], across), false);
assert.ok(check(['01010', '00000', '10001'], {
  '0,0': arrow(2, 'r'), '0,1': arrow(0, 'r'), '0,2': arrow(0, 'd'),
  '0,4': arrow(1, 'd'), '2,1': arrow(1, 'u'), '2,3': arrow(1, 'l'),
}));
assert.ok(check(['100', '010', '000'], { '0,2': arrow(0, 'r') })); // Diagonals allowed.
assert.equal(check(['010', '100', '000']), false); // Isolated white corner.
assert.equal(check(['010', '010', '000']), false);
assert.equal(check(['000', '002', '000']), false);
assert.equal(check(['000', '000', '000'], { '0,2': arrow(1, 'r') }), false);
assert.equal(puzzle.verify({ rows: 3, cols: 3, clues: {} }, []).ok, false);
require('./_solver_regressions').checkWideRegressions(puzzle, 'yajisankazusan', [13802378]);
console.log('yajisankazusan tests OK');
