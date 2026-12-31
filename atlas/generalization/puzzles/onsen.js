'use strict';

// Generalization generator for Onsen. The frozen task used a fixed 4x4
// perimeter loop and two fixed half-board rooms. Here the board size is
// random, the loop is a random simple cell cycle, the loop length is split
// into equal arc segments, and the rooms are grown outward from those arcs so
// every room sees exactly one contiguous segment of the loop. The clue value
// is the segment length. This constructs one loop per board; the Onsen rules
// allow any number of loops, but a one-loop family still varies boards,
// loop shapes, room shapes and clue values.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/onsen');
const H = require('../lib/helpers');

const BITS = { up: 1, right: 2, down: 4, left: 8 };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

function stepDirection(a, b) {
  if (b[0] === a[0] - 1 && b[1] === a[1]) return 'up';
  if (b[0] === a[0] + 1 && b[1] === a[1]) return 'down';
  if (b[0] === a[0] && b[1] === a[1] - 1) return 'left';
  if (b[0] === a[0] && b[1] === a[1] + 1) return 'right';
  throw new Error('loop path has a non-adjacent step');
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const rows = rng.range(5, 8), cols = rng.range(5, 8);
    const path = H.cellLoop(rng, rows, cols, { minCells: 8, maxCells: rows * cols, attempts: 120 });
    const L = path.length;
    const divisors = [];
    for (let v = 2; v <= L / 2; v++) {
      if (L % v !== 0) continue;
      const roomCount = L / v;
      if (roomCount >= 2 && roomCount <= 6) divisors.push(v);
    }
    if (!divisors.length) continue;
    const v = rng.pick(divisors);
    const roomCount = L / v;
    const shift = rng.int(v);

    const seeds = [];
    for (let k = 0; k < roomCount; k++) {
      const arc = [];
      for (let t = 0; t < v; t++) {
        const [r, c] = path[(shift + k * v + t) % L];
        arc.push(r * cols + c);
      }
      seeds.push(arc);
    }
    const { groups } = H.growRegions(rng, rows, cols, seeds);
    if (groups.length !== roomCount) continue;

    const solution = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ m: 0, l: 0 })));
    for (let i = 0; i < L; i++) {
      const a = path[i], b = path[(i + 1) % L];
      const dir = stepDirection(a, b);
      solution[a[0]][a[1]].m |= BITS[dir];
      solution[a[0]][a[1]].l = 1;
      solution[b[0]][b[1]].m |= BITS[OPPOSITE[dir]];
      solution[b[0]][b[1]].l = 1;
    }
    const clueCell = path[rng.int(L)];
    const clues = { [`${clueCell[0]},${clueCell[1]}`]: v };
    return { instance: { rows, cols, clues, rooms: groups }, solution };
  }
  throw new Error('could not construct an Onsen board');
}

module.exports = { ...base, generate };
