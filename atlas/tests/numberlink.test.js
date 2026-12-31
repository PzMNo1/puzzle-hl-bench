'use strict';

const assert = require('node:assert/strict');
const puzzle = require('../puzzles/numberlink');
const wide = require('../generalization/puzzles/numberlink');
const { DEV_SEEDS } = require('../lib/seeds');
const solve = require('../lib/site').solver(puzzle.siteSolver);

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.ok(puzzle.verify(instance, solution).ok);
  assert.ok(puzzle.verify(instance, puzzle.solve(instance)).ok);
  solution[0][0] = 'L';
  assert.equal(puzzle.verify(instance, solution).ok, false);
}

function answers(instance) {
  const raw = solve(instance);
  assert.equal(raw.timeout, false);
  assert.ok(raw.solutions.length <= 10);
  const result = new Set();
  for (const solution of raw.solutions) {
    const check = puzzle.verify(instance, solution);
    assert.ok(check.ok, check.reason);
    result.add(JSON.stringify(solution));
  }
  assert.equal(result.size, raw.solutions.length, 'duplicate solutions');
  return result;
}

// Enumerate all in-bounds direction grids and let the verifier select the
// valid ones. Include sources that occur later than their sinks in board order.
function exhaustive(instance) {
  const { rows, cols } = instance;
  const board = Array.from({ length: rows }, () => Array(cols).fill(''));
  const result = new Set();
  function visit(p) {
    if (p === rows * cols) {
      if (puzzle.verify(instance, board).ok) result.add(JSON.stringify(board));
      return;
    }
    const r = Math.floor(p / cols), c = p % cols;
    const choices = [''];
    if (r > 0) choices.push('U');
    if (r + 1 < rows) choices.push('D');
    if (c > 0) choices.push('L');
    if (c + 1 < cols) choices.push('R');
    for (const direction of choices) {
      board[r][c] = direction;
      visit(p + 1);
    }
  }
  visit(0);
  return result;
}

for (const useAll of [false, true]) {
  for (const clues of [
    { '0,2': 1, '0,0': 1 },
    { '0,2': 1, '0,0': 1, '1,2': 2, '1,0': 2 },
    { '1,2': 0, '0,2': 0, '1,0': 2, '0,0': 2 }, // either path can take the centre column
    { '0,2': 1, '0,0': 2, '1,2': 2, '1,0': 1 }, // crossed pairs
  ]) {
    const instance = { rows: 2, cols: 3, clues, useAll };
    assert.deepEqual(answers(instance), exhaustive(instance));
  }
  assert.equal(answers({ rows: 3, cols: 1, clues: { '2,0': 1, '0,0': 1 }, useAll }).size, 1);
  assert.equal(answers({ rows: 2, cols: 2, clues: { '0,1': 1 }, useAll }).size, 0);
  const many = { rows: 5, cols: 5, clues: { '4,4': 1, '0,0': 1 }, useAll };
  assert.equal(answers(many).size, 10);

  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls === 1 ? 0 : 3501);
  try {
    const raw = solve(many);
    assert.equal(raw.timeout, true);
    assert.equal(raw.solutions.length, 0);
  } finally { performance.now = originalNow; }
}

const full = { rows: 3, cols: 3, clues: { '2,2': 1, '0,0': 1 }, useAll: true };
const expected = exhaustive(full);
assert.equal(expected.size, 2);
assert.deepEqual(answers(full), expected);

// Former v1 and v2 timeouts. Check every raw answer, including any beyond
// the first solution exposed by the adapter.
for (const seed of [838701652, 1540857012, 481164899, 572574393, 2089569863]) {
  const { instance, solution } = wide.generate(seed);
  assert.ok(puzzle.verify(instance, solution).ok);
  assert.ok(answers(instance).size > 0, 'no solution for wide seed ' + seed);
}
console.log('numberlink tests OK');
