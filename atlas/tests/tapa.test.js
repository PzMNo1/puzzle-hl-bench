'use strict';

const assert = require('node:assert/strict');
const puzzle = require('../puzzles/tapa');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepEqual(puzzle.generate(seed), { instance, solution });
  deepFreeze(instance);
  const generated = puzzle.verify(instance, solution);
  assert.ok(generated.ok, 'generator seed ' + seed + ' ' + generated.reason);
  const solved = puzzle.verify(instance, puzzle.solve(instance));
  assert.ok(solved.ok, 'solver seed ' + seed + ' ' + solved.reason);
  const bad = clone(solution);
  const [r, c] = Object.keys(instance.clues)[0].split(',').map(Number);
  bad[r][c] = 1;
  assert.equal(puzzle.verify(instance, bad).ok, false);
  assert.equal(puzzle.verify(instance, null).ok, false);
}

function check(lines, clues = {}) {
  const board = lines.map(line => Array.from(line, Number));
  return puzzle.verify({ rows: board.length, cols: board[0].length, clues }, board).ok;
}
assert.ok(check(['111', '101', '111'], { '1,1': [8] }));
assert.ok(check(['110', '100', '000'], { '1,1': [3], '2,2': [0] }));
assert.equal(check(['110', '100', '000'], { '1,1': [2, 1] }), false);
assert.ok(check(['00000', '11011', '01010', '01110', '00000'], { '0,2': [1, 1], '2,2': [7] }));
assert.ok(check(['00000', '11010', '10110', '11100'], { '1,2': [3, 1] }));
assert.ok(check(['010', '000', '000'], { '0,0': [1] }));
assert.ok(check(['000', '100', '000'], { '0,0': [1] }));
assert.equal(check(['100', '000', '000'], { '0,0': [0] }), false);
assert.equal(check(['100', '010', '000']), false);
assert.equal(check(['110', '110', '000']), false);
assert.equal(check(['102', '000', '000']), false);
console.log('tapa tests OK');
