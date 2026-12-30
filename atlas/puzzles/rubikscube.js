'use strict';

// Standard 3x3 Rubik's Cube. Instance: a 54-character facelet string in
// U R F D L B order, each face row-major from outside. Solution: a standard
// Singmaster move sequence (U D L R F B with optional 2 or ').
// The facelet simulator in lib/cube.js is ours; the general solver is the
// vendored MIT package rubik-solver (Kociemba two-phase).

const { makeRng } = require('../lib/rng');
const cube = require('../lib/cube');
const rubik = require('../vendor/rubik-solver/rubik-solver.cjs');

let solverReady = false;
function ensureSolver() {
  if (!solverReady) {
    rubik.initSolver();
    solverReady = true;
  }
}

function randomScramble(rng, length) {
  const tokens = [];
  let lastFace = '';
  for (let i = 0; i < length; i++) {
    let face;
    do { face = rng.pick(cube.FACES); } while (face === lastFace);
    lastFace = face;
    tokens.push(face + rng.pick(['', "'", '2']));
  }
  return tokens;
}

function generate(seed) {
  const rng = makeRng(seed);
  const scramble = randomScramble(rng, rng.range(18, 26));
  const facelets = cube.applySequence(cube.solvedString(), scramble);
  if (facelets === cube.solvedString()) return generate(seed + 1);
  return {
    instance: { facelets },
    solution: cube.invertSequence(scramble).join(' '),
  };
}

function solve(instance) {
  ensureSolver();
  if (!cube.isValidCubeString(instance.facelets)) throw new Error('invalid cube facelet string');
  const solution = rubik.solve(rubik.Cube.fromString(instance.facelets));
  if (!solution) throw new Error('cube solver returned no solution within its depth limit');
  return solution;
}

function verify(instance, solution) {
  if (!cube.isValidCubeString(instance.facelets)) return { ok: false, reason: 'invalid cube facelet string' };
  if (typeof solution !== 'string') return { ok: false, reason: 'solution must be a move string' };
  let after;
  try {
    after = cube.applySequence(instance.facelets, solution);
  } catch (e) {
    return { ok: false, reason: `invalid move: ${e.message}` };
  }
  if (after !== cube.solvedString()) return { ok: false, reason: 'cube is not solved after the move sequence' };
  return { ok: true };
}

module.exports = {
  id: 'rubikscube',
  name: "Rubik's Cube (3x3)",
  group: 'space',
  siteSolver: null,
  source: 'spacepuzzle/rubikscube/nubikscube.js',
  rules: 'A standard 3x3 Rubik\'s Cube is given as a 54-character facelet string (faces U R F D L B). Return a move sequence in U/D/L/R/F/B notation that restores every face to one color.',
  rulesZh: '3×3 魔方：给定 54 个贴纸组成的朝向状态（面顺序 U R F D L B），返回一串 U/D/L/R/F/B 转动公式，把所有面还原为单色。',
  generate,
  solve,
  verify,
  timeoutMs: 20000,
  notes: 'The site solver only inverts its in-session move history. This module solves arbitrary facelet states with the vendored MIT rubik-solver Kociemba two-phase solver; the generator and verifier use our own independent facelet move model (lib/cube.js), cross-checked move-for-move against the library on solved and random states.',
};
