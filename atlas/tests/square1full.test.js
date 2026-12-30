'use strict';

const assert = require('node:assert/strict');
const { DEV_SEEDS } = require('../lib/seeds');
const puzzle = require('../puzzles/square1full');

const turn = (top, bottom) => ({ type: 'turn', top, bottom });
const slash = { type: 'slash' };

function check(instance, moves) {
  const result = puzzle.verify(instance, moves);
  assert.equal(result.ok, true, result.reason);
}

function solveAndCheck(instance) {
  const copy = JSON.parse(JSON.stringify(instance));
  const moves = puzzle.solve(copy);
  assert.deepEqual(copy, instance, 'solve mutated its input');
  check(instance, moves);
  for (const m of moves) {
    if (m.type === 'slash') assert.deepEqual(m, slash);
    else {
      assert.deepEqual(m, turn(m.top, m.bottom));
      assert.ok(m.top >= -5 && m.top <= 6 && m.bottom >= -5 && m.bottom <= 6);
    }
  }
  return moves;
}

// Construct states independently, before the first call to generate().
function layer(prefix, faceColor, colors) {
  return colors.flatMap((sideColor, i) => {
    const id = prefix + (i % 2 ? 'E' : 'C') + Math.ceil((i + 1) / 2);
    const type = i % 2 ? 'edge' : 'corner';
    const size = i % 2 ? 1 : 2;
    return Array.from({ length: size }, (_, part) => ({ id, type, part, size, faceColor, sideColor, shapeAngle: 0 }));
  });
}
const first = ['#19d27f', '#ff4d5e', '#2688ff', '#ff9f2e'];
const second = ['#48d6c8', '#9f7cff', '#ff6b8a', '#40e0ff'];
const solved = {
  top: layer('U', '#f4f7fb', first.concat(second)),
  bottom: layer('D', '#ffd84a', second.concat(first)),
};
assert.deepEqual(solveAndCheck(solved), []);
check(solved, [turn(15, -18), turn(-3, 6), slash, slash]);

// A slash reverses both parts of crossing corners. Rotate the new top left
// by two so that the two parts of DC2 straddle the 11/0 seam.
const reflected = source => source.slice(0, 6).reverse().map(u => ({ ...u, shapeAngle: 180 }));
const top = reflected(solved.bottom).concat(solved.top.slice(6));
const locked = {
  top: top.slice(2).concat(top.slice(0, 2)).map(u => ({ ...u, shapeAngle: (u.shapeAngle + 300) % 360 })),
  bottom: reflected(solved.top).concat(solved.bottom.slice(6)),
};
check(locked, [turn(2, 0), slash]);
assert.equal(puzzle.verify(locked, [slash, slash, turn(2, 0), slash]).ok, false);
solveAndCheck(locked);

// Shape and face colours alone cannot distinguish this odd permutation.
const swapped = structuredClone(solved);
[swapped.top[2], swapped.top[5]] = [swapped.top[5], swapped.top[2]];
swapped.top[2].shapeAngle = 270;
swapped.top[5].shapeAngle = 90;
assert.equal(puzzle.verify(swapped, []).ok, false);
solveAndCheck(swapped);

for (const moves of [null, [null], [{ type: 'bogus' }], [turn(0.5, 0)], [turn(0, '0')]]) {
  assert.equal(puzzle.verify(solved, moves).ok, false);
}
for (const patch of [{ part: 1 }, { id: 'DC1' }, { type: 'edge' }, { faceColor: '#ffd84a' }, { sideColor: '#000000' }]) {
  const bad = structuredClone(solved);
  Object.assign(bad.top[0], patch);
  assert.equal(puzzle.verify(bad, []).ok, false);
  assert.throws(() => puzzle.solve(bad));
}

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepEqual(puzzle.generate(seed), { instance, solution });
  assert.deepEqual(Object.keys(instance).sort(), ['bottom', 'top']);
  assert.equal(solution.filter(m => m.type === 'slash').length, 10);
  check(instance, solution);
  const moves = solveAndCheck(instance);
  assert.equal(puzzle.verify(instance, moves.slice(0, -1)).ok, false);
  assert.equal(puzzle.verify(instance, []).ok, false);
  console.log('seed', seed, 'generated', solution.length, 'solver', moves.length);
}
console.log('square1full tests OK');
