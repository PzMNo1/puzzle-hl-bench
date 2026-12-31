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

// All raw returned solutions, beyond the adapter's first result, must verify.
require('./_solver_regressions').checkWideRegressions(puzzle, 'yajilin',
  [71131530, 565139292, 2113987456, 138804903, 178735294, 213544419,
    1729044812, 2018202521]);

// Exhaustively enumerate each small board through the independent verifier
// and compare the entire solution set with the solver (below the 20 cap).
{
  const solver = require('../lib/site').solver('solveYajilin');
  for (const clues of [{}, { '0,0': { val: 0, dir: 'r' } },
    { '0,0': { val: 1, dir: 'r' } }, { '0,1': { val: 0, dir: 'd' } }]) {
    const instance = { rows: 2, cols: 3, clues }, state = Array(6).fill(0);
    const expected = new Set();
    function output() {
      return {
        shaded: Array.from({ length: 2 }, (_, r) => Array.from({ length: 3 }, (_, c) => state[r * 3 + c] === 16)),
        h: Array.from({ length: 2 }, (_, r) => Array.from({ length: 2 }, (_, c) => Boolean(state[r * 3 + c] & 2))),
        v: [Array.from({ length: 3 }, (_, c) => Boolean(state[c] & 4))],
      };
    }
    function enumerate(p) {
      if (p === 6) {
        const solution = output();
        if (puzzle.verify(instance, solution).ok) expected.add(JSON.stringify(solution));
        return;
      }
      const r = Math.floor(p / 3), c = p % 3;
      for (const m of clues[`${r},${c}`] ? [0] : [16, 3, 5, 6, 9, 10, 12]) {
        if ((m & 1) && r === 0 || (m & 2) && c === 2 || (m & 4) && r === 1 || (m & 8) && c === 0) continue;
        state[p] = m; enumerate(p + 1);
      }
    }
    enumerate(0);
    const raw = solver(instance);
    assert.ok(!raw.timeout);
    assert.ok(expected.size < 20);
    assert.deepStrictEqual(new Set(raw.solutions.map(s => JSON.stringify(s))), expected);
  }
}

// Numeric strings and malformed clues must never yield rejected answers.
for (const clue of [{ val: '0', dir: 'u' }, { val: 0.5, dir: 'u' }, { val: 0, dir: 'x' }]) {
  assert.throws(() => puzzle.solve({ rows: 3, cols: 3, clues: { '1,1': clue } }), /no solution/);
}
// The original internal wall-clock budget remains enforced during propagation.
{
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls === 1 ? 0 : 1e9);
  try {
    const instance = puzzle.generate(11).instance;
    const raw = require('../lib/site').solver('solveYajilin')(instance);
    assert.strictEqual(raw.timeout, true);
    assert.strictEqual(raw.solutions.length, 0);
  } finally { performance.now = originalNow; }
}
console.log('yajilin tests OK');
