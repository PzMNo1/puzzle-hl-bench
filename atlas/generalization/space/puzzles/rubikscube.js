'use strict';

// Variable-length face-turn walks, 1..200 moves, using the independent Atlas
// facelet simulator. The old 18..26-turn walks already reach a broad state
// family. This changes the walk distribution, with no uniform-state claim.
const base = require('../../../puzzles/rubikscube');
const cube = require('../../../lib/cube');
const { makeRng } = require('../../../lib/rng');
function generate(seed) {
  const rng = makeRng(seed);
  const scramble = [];
  let last = '';
  for (let i = 0, count = rng.range(1, 200); i < count; i++) {
    const face = rng.pick(cube.FACES.filter(f => f !== last));
    scramble.push(face + rng.pick(['', "'", '2']));
    last = face;
  }
  return {
    instance: { facelets: cube.applySequence(cube.solvedString(), scramble) },
    solution: cube.invertSequence(scramble).join(' '),
  };
}
module.exports = { ...base, generate };
