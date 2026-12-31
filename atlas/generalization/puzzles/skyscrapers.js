'use strict';

// Generalization generator for Skyscrapers. The frozen generator used n=4/5
// with all perimeter clues and one or two fixed cells. Here n ranges 4..9,
// clues may be omitted independently on any side, and the number of fixed
// cells varies (including none).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/skyscrapers');

function visible(values) {
  let highest = 0, count = 0;
  for (const v of values) if (v > highest) { highest = v; count++; }
  return count;
}

function makeLatinSquare(rng, n) {
  const symbols = rng.shuffle(Array.from({ length: n }, (_, i) => i + 1));
  const rowOrder = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  const colOrder = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  return rowOrder.map((r) => colOrder.map((c) => symbols[(r + c) % n]));
}

function generate(seed) {
  const rng = makeRng(seed);
  const n = rng.range(4, 9);
  const solution = makeLatinSquare(rng, n);
  const top = [], bottom = [], left = [], right = [];
  for (let c = 0; c < n; c++) {
    const col = solution.map((row) => row[c]);
    top.push(rng.bool(0.85) ? visible(col) : null);
    bottom.push(rng.bool(0.85) ? visible(col.slice().reverse()) : null);
  }
  for (let r = 0; r < n; r++) {
    left.push(rng.bool(0.85) ? visible(solution[r]) : null);
    right.push(rng.bool(0.85) ? visible(solution[r].slice().reverse()) : null);
  }
  const fixed = {};
  const fixedCount = rng.range(0, Math.min(4, n));
  for (const p of rng.shuffle(Array.from({ length: n * n }, (_, i) => i)).slice(0, fixedCount)) {
    fixed[`${Math.floor(p / n)},${p % n}`] = solution[Math.floor(p / n)][p % n];
  }
  return { instance: { n, clues: { top, bottom, left, right }, fixed }, solution };
}

module.exports = { ...base, generate };
