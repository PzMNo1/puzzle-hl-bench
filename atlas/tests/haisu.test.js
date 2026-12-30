'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/haisu');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepStrictEqual(puzzle.generate(seed), clone({ instance, solution }));
  const generated = puzzle.verify(instance, solution);
  assert.ok(generated.ok, 'generator seed ' + seed + ' ' + generated.reason);
  const solved = puzzle.verify(instance, puzzle.solve(deepFreeze(instance)));
  assert.ok(solved.ok, 'site solver seed ' + seed + ' ' + solved.reason);
  const bad = clone(solution);
  const r = instance.grid.findIndex(row => row.includes('G'));
  bad[r][instance.grid[r].indexOf('G')] = '.';
  assert.strictEqual(puzzle.verify(instance, bad).ok, false);
}

// A partial line leaves one connected region. Both paths are valid.
const board = {
  rows: 3, cols: 3, edges: { v_0_1: true },
  grid: [['S', null, null], [1, 1, null], [null, null, 'G']],
};
const across = [['.', '<', '<'], ['>', '>', '^'], ['^', '<', '<']];
const down = [['.', 'v', '<'], ['^', 'v', '^'], ['^', '<', '^']];
assert.ok(puzzle.verify(board, across).ok);
assert.ok(puzzle.verify(board, down).ok);

// Complete the division. The first path visits each region twice, the
// second visits each just once. S and G contribute to the visit totals.
board.edges.v_1_1 = board.edges.v_2_1 = true;
assert.ok(!puzzle.verify(board, across).ok);
assert.ok(puzzle.verify(board, down).ok);
board.grid[1][0] = board.grid[1][1] = 2;
assert.ok(puzzle.verify(board, across).ok);
assert.ok(!puzzle.verify(board, down).ok);

for (const bad of [null, [], across.slice(1), [[], ...across.slice(1)]]) {
  assert.strictEqual(puzzle.verify(board, bad).ok, false);
}
for (const arrow of ['>', '^', 'x', null, ['<']]) {
  const bad = clone(across);
  bad[2][2] = arrow;
  assert.strictEqual(puzzle.verify(board, bad).ok, false);
}
console.log('haisu tests OK');
