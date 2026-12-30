'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/yajilin');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepStrictEqual(puzzle.generate(seed), { instance, solution });
  deepFreeze(instance);
  for (const candidate of [solution, puzzle.solve(instance)]) {
    const result = puzzle.verify(instance, candidate);
    assert.strictEqual(result.ok, true, `seed ${seed} rejected: ${result.reason}`);
  }
  const broken = clone(solution);
  broken.v[0][0] = !broken.v[0][0];
  assert.strictEqual(puzzle.verify(instance, broken).ok, false);
  assert.strictEqual(puzzle.verify(instance, null).ok, false);
  broken.shaded[0][0] = 0;
  assert.match(puzzle.verify(instance, broken).reason, /shading grid/);
}

const example = { rows: 3, cols: 3, clues: { '1,1': { val: 0, dir: 'u' } } };
const perimeter = puzzle.solve(example);
assert(puzzle.verify(example, perimeter).ok);
assert.match(puzzle.verify({ ...example, clues: {} }, perimeter).reason, /degree/);
assert.throws(() => puzzle.solve({ ...example, clues: { '0,0': { val: 1, dir: 'u' } } }), /no solution/);

function bits(...rows) {
  return rows.map(row => Array.from(row, bit => bit === '1'));
}

// Arrows count through other clues. Diagonal contact between shades is legal.
const board = {
  rows: 4, cols: 6,
  clues: {
    '1,2': { val: 1, dir: 'r' }, '1,4': { val: 2, dir: 'l' },
    '2,1': { val: 2, dir: 'r' }, '2,3': { val: 0, dir: 'd' },
  },
};
const loop = {
  shaded: bits('000000', '010100', '001010', '000000'),
  h: bits('11111', '00000', '00000', '11111'),
  v: bits('100001', '100001', '100001'),
};
assert(puzzle.verify(board, loop).ok);
const wrong = clone(board);
wrong.clues['1,4'].val = 1;
assert.match(puzzle.verify(wrong, loop).reason, /arrow count/);
const tampered = clone(loop);
tampered.shaded[1][2] = true;
assert.match(puzzle.verify(board, tampered).reason, /shaded clue/);
delete wrong.clues['1,2'];
assert.match(puzzle.verify(wrong, tampered).reason, /adjacent shaded/);

const separate = {
  shaded: bits('0000', '0000', '0000', '0000'),
  h: bits('101', '101', '101', '101'),
  v: bits('1111', '0000', '1111'),
};
assert.match(puzzle.verify({ rows: 4, cols: 4, clues: {} }, separate).reason, /multiple loops/);
console.log('yajilin tests OK');
