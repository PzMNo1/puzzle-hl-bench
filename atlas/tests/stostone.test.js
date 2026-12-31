'use strict';

const assert = require('node:assert/strict');
const puzzle = require('../puzzles/stostone');
const widePuzzle = require('../generalization/puzzles/stostone');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepEqual(puzzle.generate(seed), { instance, solution });
  deepFreeze(instance);
  const { rooms, rows, cols } = instance;
  assert.deepEqual(rooms.flat().sort((a, b) => a - b), Array.from({ length: rows * cols }, (_, i) => i));
  for (const room of rooms) {
    const seen = new Set([room[0]]);
    for (const p of seen) for (const q of room) {
      const distance = Math.abs(p % cols - q % cols) + Math.abs(Math.floor(p / cols) - Math.floor(q / cols));
      if (distance === 1) seen.add(q);
    }
    assert.equal(seen.size, room.length, 'disconnected room');
  }
  const generated = puzzle.verify(instance, solution);
  assert.ok(generated.ok, 'generator seed ' + seed + ' ' + generated.reason);
  const solved = puzzle.verify(instance, puzzle.solve(instance));
  assert.ok(solved.ok, 'solver seed ' + seed + ' ' + solved.reason);
  const bad = clone(solution);
  bad[0][0] ^= 1;
  assert.equal(puzzle.verify(instance, bad).ok, false);
  assert.equal(puzzle.verify(instance, solution.slice(1)).ok, false);
}

// These wide-suite seeds exceeded the site's internal search limit before
// the column-pattern CSP replaced cell-by-cell row-major enumeration.
for (const seed of [851686869, 1085759208, 1320653003, 1818014589]) {
  const { instance } = widePuzzle.generate(seed);
  const solved = puzzle.solve(instance);
  const verdict = puzzle.verify(instance, solved);
  assert.ok(verdict.ok, `wide timeout regression seed ${seed}: ${verdict.reason}`);
}

const all = Array.from({ length: 16 }, (_, i) => i);
const whole = [all], halves = [all.slice(0, 8), all.slice(8)];
function check(lines, rooms, clues = {}) {
  const board = lines.map(line => Array.from(line, Number));
  return puzzle.verify({ rows: 4, cols: 4, rooms, clues }, board).ok;
}
const separated = ['1111', '0000', '0000', '1111'];
assert.ok(check(separated, halves, { 6: 4, 9: 4 }));
assert.ok(check(['0000', '1111', '0000', '1111'], halves, { 6: 4, 9: 4 }));
assert.equal(check(separated, halves, { 6: 3 }), false); // wrong room clue
assert.equal(check(separated, whole), false); // disconnected stone
assert.equal(check(['0000', '1111', '1111', '0000'], halves), false); // across border
assert.equal(check(['1111', '1111', '0000', '0000'], halves), false); // empty room
assert.equal(check(['1111', '0000', '0000', '0000'], whole), false); // column counts
assert.equal(check(['1111', '1111', '0000', '0002'], whole), false); // nonbinary
// The two halves meet at different heights in the packed grid. A single
// rigid stone cannot settle this way even though each column has two cells.
assert.equal(check(['1100', '1111', '0011', '0000'], whole, { 0: 8 }), false);
console.log('stostone tests OK');
