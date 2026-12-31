'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/tangram');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const got = puzzle.solve(instance);
  const sv = puzzle.verify(instance, got);
  assert.strictEqual(sv.ok, true, `solver solution rejected for seed ${seed}: ${sv.reason}`);
  assert.strictEqual(puzzle.verify(instance, solution.slice(0, -1)).ok, false, 'missing piece accepted');
  const moved = solution.map((p) => ({ ...p }));
  moved[0].x += 40;
  assert.strictEqual(puzzle.verify(instance, moved).ok, false, 'moved piece accepted');
}

const { instance, solution } = puzzle.generate(DEV_SEEDS[0]);
for (const target of ['house', 'boat', 'new-target']) {
  const unsupported = { ...instance, target };
  assert.deepStrictEqual(puzzle.verify(unsupported, solution), {
    ok: false,
    reason: 'unknown tangram template',
  });
  assert.throws(() => puzzle.solve(unsupported), /unknown tangram template/);
}

for (const modified of [
  { ...instance, pieces: {} },
  { ...instance, targetPolygons: [[[0, 0], [1, 0], [0, 1]]] },
]) {
  assert.deepStrictEqual(puzzle.solve(modified), solution, 'ignored instance fields changed the solver answer');
  assert.strictEqual(puzzle.verify(modified, solution).ok, true, 'ignored instance fields changed verification');
}

// The fixed square is centred at (320, 270).
const rotated = solution.map((piece) => ({
  ...piece,
  x: 640 - piece.x,
  y: 540 - piece.y,
  rot: piece.rot + 180,
}));
assert.strictEqual(puzzle.verify(instance, rotated).ok, true, 'alternative rotated square covering rejected');

// These two site-derived pieces have identical local square polygons.
const exchanged = solution.map((piece) => ({
  ...piece,
  id: piece.id === 'square' ? 'parallelogram' : piece.id === 'parallelogram' ? 'square' : piece.id,
}));
assert.strictEqual(puzzle.verify(instance, exchanged).ok, true, 'congruent square pieces could not be exchanged');

console.log('tangram tests OK');
