'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/tll');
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
  broken.h[0][0] = !broken.h[0][0];
  assert.strictEqual(puzzle.verify(instance, broken).ok, false);
  assert.strictEqual(puzzle.verify(instance, null).ok, false);
  broken.h[0][0] = 1;
  assert.match(puzzle.verify(instance, broken).reason, /horizontal/);
}

const example = { size: 5, clues: { '2,2': [8] } };
assert(puzzle.verify(example, puzzle.solve(example)).ok);
assert.throws(() => puzzle.solve({ size: 3, clues: { '0,0': [8] } }), /no solution/);

function bits(...rows) {
  return rows.map(row => Array.from(row, bit => bit === '1'));
}

// The top two cells and the bottom three form distinct runs around (2,2).
const bent = {
  h: bits('1101', '0010', '0000', '1101', '0010'),
  v: bits('10111', '10001', '10001', '00110'),
};
const check = clues => puzzle.verify({ size: 5, clues }, bent);
assert(check({ '2,2': [3, 2], '2,1': [5, 1], '4,4': [3] }).ok);
assert.match(check({ '2,2': [5] }).reason, /run lengths/);
assert.match(check({ '0,0': [2] }).reason, /visits clue/);

const open = { size: 4, clues: {} };
const separate = {
  h: bits('100', '100', '001', '001'),
  v: bits('1100', '0000', '0011'),
};
assert.match(puzzle.verify(open, separate).reason, /multiple loops/);
const empty = { h: bits('000', '000', '000', '000'), v: bits('0000', '0000', '0000') };
assert.match(puzzle.verify(open, empty).reason, /missing loop/);
console.log('tll tests OK');
