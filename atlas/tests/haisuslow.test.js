'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/haisuslow');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const site = require('../lib/site');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepStrictEqual(puzzle.generate(seed), clone({ instance, solution }));
  const generated = puzzle.verify(instance, solution);
  assert.ok(generated.ok, 'generator seed ' + seed + ' ' + generated.reason);
  const got = puzzle.solve(deepFreeze(instance));
  const solved = puzzle.verify(instance, got);
  assert.ok(solved.ok, 'site solver seed ' + seed + ' ' + solved.reason);
  const bad = clone(got);
  const r = bad.findIndex(row => row.includes('.'));
  bad[r][bad[r].indexOf('.')] = '^';
  assert.strictEqual(puzzle.verify(instance, bad).ok, false);
}

// Both endpoints lie in the same region, with a single trip to the lower
// region in between. Every clue in each region must agree.
const board = {
  rows: 3, cols: 2, edges: { h_2_0: true, h_2_1: true },
  grid: [['S', 'G'], [2, 2], [1, 1]],
};
const path = [['.', 'v'], ['^', 'v'], ['^', '<']];
assert.ok(puzzle.verify(board, path).ok);
assert.ok(puzzle.verify(board, puzzle.solve(board)).ok);
for (const bad of [null, {}, [null, ...path.slice(1)],
  [['.', '<'], ...path.slice(1)], // G leads straight to S, skipping four cells
  [['.', 'v'], ['^', '^'], ['^', '<']], // two-cell cycle through G
  [['.', 'v'], ['^', 'v'], ['^', '>']], // arrow points off the board
]) {
  assert.strictEqual(puzzle.verify(board, bad).ok, false);
}
for (const clue of [1, 0, 2.5, '2', 'S', 'G']) {
  const wrong = clone(board);
  wrong.grid[1][1] = clue;
  assert.strictEqual(puzzle.verify(wrong, path).ok, false);
}
board.grid[1][1] = 1;
assert.throws(() => puzzle.solve(board), /no solution found/);

// Timeout regression. Let the first recursive call run, then expire the
// unchanged 3.5 s budget before a solution can be recorded.
const hard = require('../generalization/puzzles/haisuslow').generate(623697194);
assert.strictEqual(puzzle.verify(hard.instance, hard.solution).ok, true, 'hard haisuslow instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveHaisuslow')(clone(hard.instance)));
assert.strictEqual(rawTimeout.timeout, true, 'site solver did not honor its timeout');
assert.strictEqual(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard.instance))), /\(timeout\)/);
// Former wide-suite timeouts exercise region crossing counts, cycle
// rejection and potential connectivity. Validate every raw returned path.
for (const seed of [623697194, 1439485129, 1587144480, 1883994159, 1300140455, 651491315, 1832035186]) {
  const generated = require('../generalization/puzzles/haisuslow').generate(seed);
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
console.log('haisuslow tests OK');
