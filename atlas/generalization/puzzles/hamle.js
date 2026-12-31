'use strict';

// Generalization generator for Hamle. Boards now range 5..9 in both
// dimensions, the number of black destinations is much wider than the frozen
// ~20% density, and origin choices are not restricted to the frozen small
// matching heuristic.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/hamle');
const H = require('../lib/helpers');

function nb(i, rows, cols) {
  const out = [];
  if (i >= cols) out.push(i - cols);
  if (i + cols < rows * cols) out.push(i + cols);
  if (i % cols > 0) out.push(i - 1);
  if (i % cols < cols - 1) out.push(i + 1);
  return out;
}

function whiteConnected(rows, cols, black) {
  let first = 0;
  while (black.has(first)) first++;
  if (first === rows * cols) return false;
  const seen = new Set([first]), q = [first];
  for (let i = 0; i < q.length; i++) {
    for (const next of nb(q[i], rows, cols)) {
      if (black.has(next) || seen.has(next)) continue;
      seen.add(next);
      q.push(next);
    }
  }
  return seen.size === rows * cols - black.size;
}

function placeOrigins(rng, rows, cols, black, destinations) {
  const cellOf = (i) => ({ r: Math.floor(i / cols), c: i % cols });
  const origins = new Map();
  const used = new Set();
  const order = rng.shuffle(destinations);
  for (const dest of order) {
    const d = cellOf(dest);
    const candidates = [];
    for (let i = 0; i < rows * cols; i++) {
      if (black.has(i) || used.has(i) || i === dest) continue;
      const p = cellOf(i);
      if (p.r === d.r || p.c === d.c) candidates.push(i);
    }
    if (!candidates.length) return null;
    const origin = rng.pick(candidates);
    origins.set(dest, origin);
    used.add(origin);
  }
  return origins;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 50; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const area = rows * cols;
    const target = Math.max(2, Math.round(area * rng.float(0.12, 0.35)));
    const black = new Set();
    for (const i of rng.shuffle(Array.from({ length: area }, (_, j) => j))) {
      if (black.size >= target) break;
      if (nb(i, rows, cols).some((j) => black.has(j))) continue;
      black.add(i);
      if (!whiteConnected(rows, cols, black)) black.delete(i);
    }
    if (black.size < 2) continue;
    const origins = placeOrigins(rng, rows, cols, black, [...black]);
    if (!origins) continue;
    const solution = [];
    const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
    for (const [dest, origin] of origins.entries()) {
      const from = { r: Math.floor(origin / cols), c: origin % cols };
      const to = { r: Math.floor(dest / cols), c: dest % cols };
      const val = Math.abs(from.r - to.r) + Math.abs(from.c - to.c);
      solution.push({ from, to, val });
      grid[from.r][from.c] = val;
    }
    solution.sort((a, b) => a.from.r - b.from.r || a.from.c - b.from.c);
    return { instance: { rows, cols, grid }, solution };
  }
  throw new Error('could not construct a Hamle board');
}

module.exports = { ...base, generate };
