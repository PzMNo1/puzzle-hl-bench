'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/doppelblock');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const site = require('../lib/site');
const wide = require('../generalization/puzzles/doppelblock');

function verifyRawSolutions(instance, label) {
  const before = clone(instance);
  const raw = site.solver(puzzle.siteSolver)(deepFreeze(instance));
  assert.ok(raw.length > 0, `${label} has no raw solutions`);
  assert.ok(raw.length <= 10, `${label} exceeds the existing solution limit`);
  assert.strictEqual(new Set(raw.map(s => JSON.stringify(s))).size, raw.length, `${label} has duplicate solutions`);
  for (const solution of raw) {
    const verdict = puzzle.verify(instance, solution);
    assert.strictEqual(verdict.ok, true, `${label} returned an invalid raw solution with ${verdict.reason}`);
  }
  assert.deepStrictEqual(instance, before, `${label} mutated the input`);
  return raw;
}

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert(instance.grid.flat().every(cell => cell.type === 'number' || cell.type === 'empty'));
  assert.deepStrictEqual(puzzle.generate(seed), clone({ instance, solution }));
  const generated = puzzle.verify(instance, solution);
  assert.strictEqual(generated.ok, true, `seed ${seed} generator failed with ${generated.reason}`);
  verifyRawSolutions(instance, `development seed ${seed}`);
  const answer = puzzle.solve(deepFreeze(instance));
  assert.deepStrictEqual(answer, clone(answer));
  const solved = puzzle.verify(instance, answer);
  assert.strictEqual(solved.ok, true, `seed ${seed} solver failed with ${solved.reason}`);
  const bad = clone(solution);
  bad[0][0] = bad[0][0] === 0 ? 1 : 0;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false);
  assert.strictEqual(puzzle.verify(instance, solution.slice(1)).ok, false);
  assert.strictEqual(puzzle.verify(instance, null).ok, false);
}

const board = [[0, 0, 1, 2], [0, 1, 2, 0], [1, 2, 0, 0], [2, 0, 0, 1]];
const grid = board.map(row => row.map(() => ({ type: 'empty', value: null })));
const clues = { left: [], right: [], top: [], bottom: [] };
for (const side of Object.keys(clues)) clues[side] = Array(4).fill(null);
const instance = { size: 4, grid, clues };
assert(puzzle.verify(instance, board).ok);
assert(puzzle.verify(instance, board.slice().reverse()).ok);
const repeatedRow = clone(board);
repeatedRow[1] = board[0];
assert.match(puzzle.verify(instance, repeatedRow).reason, /column/);
const duplicate = clone(board);
duplicate[0][2] = 2;
assert.match(puzzle.verify(instance, duplicate).reason, /repeats/);
const badValue = clone(board);
badValue[0][0] = '0';
assert.match(puzzle.verify(instance, badValue).reason, /integer/);

// Adjacent blocks give a real zero clue. Both ends refer to the same sum.
for (const side of Object.keys(clues)) {
  clues[side] = [0, 3, 0, 0];
  assert(puzzle.verify(instance, board).ok);
  clues[side][1] = 0;
  assert.match(puzzle.verify(instance, board).reason, new RegExp(side));
  clues[side][1] = 3;
}
grid[0][0] = { type: 'black', value: null };
grid[0][2] = { type: 'number', value: 1 };
assert(puzzle.verify(instance, board).ok);
grid[0][2] = { type: 'black', value: null };
assert.match(puzzle.verify(instance, board).reason, /given/);
grid[0][2] = { type: 'number', value: 2 };
assert.match(puzzle.verify(instance, board).reason, /given/);
clues.right[1] = 0;
assert.throws(() => puzzle.solve(instance), /no solution/);

// A prefilled black cell can sit after the cell where the second black is
// placed; the sum is not known until every cell between the two blacks is set.
const fullClues = { left: [0, 3, 0, 0], right: [0, 3, 0, 0], top: [0, 3, 0, 0], bottom: [0, 3, 0, 0] };
for (const [r, c] of [[1, 3], [3, 1]]) {
  const prefilledGrid = board.map(row => row.map(() => ({ type: 'empty', value: null })));
  prefilledGrid[r][c] = { type: 'black', value: null };
  const prefilled = { size: 4, grid: prefilledGrid, clues: clone(fullClues) };
  assert.ok(puzzle.verify(prefilled, board).ok);
  verifyRawSolutions(prefilled, `prefilled black at ${r},${c}`);
  assert.ok(puzzle.verify(prefilled, puzzle.solve(prefilled)).ok);
}

// All former clean-host timeouts from both wide manifests, including 9x9
// cases, mixed numeric/black givens, omitted clues and bilateral clues.
for (const seed of [1375672952, 1570112540, 136764391, 988335407,
  1032225748, 1587323404, 2032177413, 2110217136]) {
  const generated = wide.generate(seed);
  assert.ok(puzzle.verify(generated.instance, generated.solution).ok);
  verifyRawSolutions(generated.instance, `wide regression seed ${seed}`);
}

// On the smallest board, every solution can be enumerated below the cap.
// The positions of the three 1s are exactly the six permutation matrices.
const small = {
  size: 3,
  grid: Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => ({ type: 'empty', value: null }))),
  clues: Object.fromEntries(['left', 'right', 'top', 'bottom'].map(side => [side, Array(3).fill(null)])),
};
const allSmall = verifyRawSolutions(small, 'unclued 3x3');
assert.strictEqual(allSmall.length, 6);
// Compare complete solution sets under different clue/given subsets.
for (let mask = 0; mask < 16; mask++) {
  const constrained = clone(small);
  if (mask & 1) constrained.grid[0][0] = { type: 'number', value: 1 };
  if (mask & 2) constrained.grid[0][1] = { type: 'black', value: null };
  if (mask & 4) constrained.clues.left[0] = 0;
  if (mask & 8) constrained.clues.top[1] = 1;
  const expected = allSmall.filter(s => puzzle.verify(constrained, s).ok).map(s => JSON.stringify(s)).sort();
  const actual = verifyRawSolutions(constrained, `small constraint subset ${mask}`).map(s => JSON.stringify(s)).sort();
  assert.deepStrictEqual(Array.from(actual), Array.from(expected));
}
const complete = clone(small);
complete.grid = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(row => row.map(value =>
  value ? { type: 'number', value } : { type: 'black', value: null }));
assert.strictEqual(verifyRawSolutions(complete, 'complete 3x3').length, 1);
const impossible = clone(complete);
impossible.clues.left[0] = 1;
assert.strictEqual(site.solver(puzzle.siteSolver)(impossible).length, 0);

console.log('doppelblock tests OK');
