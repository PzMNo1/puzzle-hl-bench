'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/haisu');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const site = require('../lib/site');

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

// Timeout regression. Let the first recursive call run, then expire the
// unchanged 3.5 s budget before a solution can be recorded.
const hard = require('../generalization/puzzles/haisu').generate(729268721);
assert.strictEqual(puzzle.verify(hard.instance, hard.solution).ok, true, 'hard haisu instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveHaisu')(clone(hard.instance)));
assert.strictEqual(rawTimeout.timeout, true, 'site solver did not honor its timeout');
assert.strictEqual(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard.instance))), /\(timeout\)/);
// Former wide-suite timeouts exercise region crossing counts, cycle
// rejection and potential connectivity. Validate every raw returned path.
for (const seed of [729268721, 1252628996, 47516856, 1245990181, 1439220697, 762208220, 1461783283]) {
  const generated = require('../generalization/puzzles/haisu').generate(seed);
  assert.ok(puzzle.verify(generated.instance, generated.solution).ok);
  const raw = site.solver(puzzle.siteSolver)(clone(generated.instance));
  assert.strictEqual(raw.timeout, false, 'performance regression seed ' + seed);
  assert.ok(raw.solutions.length > 0, 'no path for seed ' + seed);
  assert.ok(raw.solutions.length <= 5, 'solution limit changed');
  for (const solution of raw.solutions) {
    const verdict = puzzle.verify(generated.instance, solution);
    assert.ok(verdict.ok, 'invalid raw path for seed ' + seed + ' ' + verdict.reason);
  }
}

// Exhaustive 2x3 path fixtures cover endpoints in the same room, endpoints
// in different rooms, impossible room counts and single-cell rooms. The
// reference paths are enumerated directly from orthogonal cell adjacency.
const rows = 2, cols = 3, total = rows * cols;
const adjacent = Array.from({ length: total }, (_, cell) => {
  const r = Math.floor(cell / cols), c = cell % cols;
  return [r ? cell - cols : -1, r + 1 < rows ? cell + cols : -1,
    c ? cell - 1 : -1, c + 1 < cols ? cell + 1 : -1].filter(next => next >= 0);
});
for (let start = 0; start < total; start++) for (let goal = start + 1; goal < total; goal++) {
  const references = [];
  function enumerate(path, used) {
    const cell = path[path.length - 1];
    if (cell === goal) {
      if (path.length !== total) return;
      const answer = Array.from({ length: rows }, () => Array(cols).fill(null));
      answer[Math.floor(start / cols)][start % cols] = '.';
      for (let i = 1; i < path.length; i++) {
        const next = path[i], delta = path[i - 1] - next;
        answer[Math.floor(next / cols)][next % cols] = delta === -cols ? '^' : delta === cols ? 'v' : delta === -1 ? '<' : '>';
      }
      references.push(answer);
      return;
    }
    for (const next of adjacent[cell]) if (!(used & (1 << next))) {
      enumerate([...path, next], used | (1 << next));
    }
  }
  enumerate([start], 1 << start);
  for (const walls of [{}, { v_0_1: true, v_1_1: true },
    { h_1_0: true, h_1_1: true, h_1_2: true, v_0_1: true }]) {
    for (let clue = 1; clue <= 3; clue++) {
      const fixture = { rows, cols, grid: Array.from({ length: rows }, () => Array(cols).fill(null)), edges: walls };
      fixture.grid[Math.floor(start / cols)][start % cols] = 'S';
      fixture.grid[Math.floor(goal / cols)][goal % cols] = 'G';
      const clueCell = Array.from({ length: total }, (_, cell) => cell).find(cell => cell !== start && cell !== goal);
      fixture.grid[Math.floor(clueCell / cols)][clueCell % cols] = clue;
      const valid = references.filter(answer => puzzle.verify(fixture, answer).ok);
      const raw = site.solver(puzzle.siteSolver)(clone(fixture));
      assert.strictEqual(raw.timeout, false);
      assert.strictEqual(raw.solutions.length, Math.min(5, valid.length),
        'incomplete 2x3 path search for ' + JSON.stringify(fixture));
      const keys = new Set(valid.map(answer => JSON.stringify(answer)));
      const returned = new Set();
      for (const answer of raw.solutions) {
        assert.ok(puzzle.verify(fixture, answer).ok);
        const key = JSON.stringify(answer);
        assert.ok(keys.has(key));
        assert.ok(!returned.has(key), 'duplicate solution');
        returned.add(key);
      }
    }
  }
}
console.log('haisu tests OK');
