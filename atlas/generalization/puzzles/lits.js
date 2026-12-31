'use strict';

// Generalization generator for LITS. The frozen instance was a constant 4x6
// board with one L tetromino. Here 6x6..9x9 boards are built around a random
// connected cluster of L/I/T/S tetrominoes; rooms are then grown from the
// tetrominoes so each room contains exactly one of them.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/lits');
const H = require('../lib/helpers');

const BASE_SHAPES = [
  [[0, 0], [0, 1], [0, 2], [1, 0]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 1], [0, 2], [1, 0], [1, 1]],
];

function normalize(cells) {
  const mr = Math.min(...cells.map(([r]) => r)), mc = Math.min(...cells.map(([, c]) => c));
  return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function variants() {
  const out = new Map();
  for (const shape of BASE_SHAPES) {
    let cur = shape;
    for (let rot = 0; rot < 4; rot++) {
      for (const flip of [false, true]) {
        const cells = normalize(cur.map(([r, c]) => [r, flip ? -c : c]));
        out.set(JSON.stringify(cells), cells);
      }
      cur = cur.map(([r, c]) => [c, -r]);
    }
  }
  return [...out.values()];
}

const SHAPES = variants();

function placements(rows, cols) {
  const out = [];
  for (const shape of SHAPES) {
    const h = Math.max(...shape.map(([r]) => r)) + 1, w = Math.max(...shape.map(([, c]) => c)) + 1;
    for (let r = 0; r + h <= rows; r++) for (let c = 0; c + w <= cols; c++) {
      out.push(shape.map(([y, x]) => (r + y) * cols + (c + x)));
    }
  }
  return out;
}

function makes2x2(cells, rows, cols) {
  const set = new Set(cells);
  for (const cell of cells) {
    const r = Math.floor(cell / cols), c = cell % cols;
    if (r + 1 < rows && c + 1 < cols) {
      if (set.has(cell) && set.has(cell + 1) && set.has(cell + cols) && set.has(cell + cols + 1)) return true;
    }
  }
  return false;
}

function buildCluster(rng, rows, cols, target) {
  const all = placements(rows, cols);
  for (let attempt = 0; attempt < 200; attempt++) {
    const chosen = [];
    const used = new Set();
    const first = rng.pick(all);
    chosen.push(first);
    for (const cell of first) used.add(cell);
    while (chosen.length < target) {
      const options = [];
      for (const place of all) {
        if (place.some((cell) => used.has(cell))) continue;
        const next = [...used, ...place];
        if (makes2x2(next, rows, cols)) continue;
        // Must touch the existing cluster orthogonally.
        let touch = false;
        for (const cell of place) {
          const r = Math.floor(cell / cols), c = cell % cols;
          for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
            if (used.has(rr * cols + cc)) { touch = true; break; }
          }
          if (touch) break;
        }
        if (touch) options.push(place);
      }
      if (!options.length) break;
      const place = rng.pick(options);
      chosen.push(place);
      for (const cell of place) used.add(cell);
    }
    if (chosen.length === target) return { chosen, used };
  }
  return null;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(6, 9), cols = rng.range(6, 9);
    const target = rng.range(3, Math.min(8, Math.max(3, Math.floor(rows * cols / 8))));
    const cluster = buildCluster(rng, rows, cols, target);
    if (!cluster) continue;
    const seeds = cluster.chosen.map((place) => place.slice());
    const { owner, groups } = H.growRegions(rng, rows, cols, seeds);
    if (groups.some((cells) => !H.isConnected(cells.map((i) => [Math.floor(i / cols), i % cols]), rows, cols))) continue;
    const { hBorders, vBorders } = H.bordersBelow(owner, rows, cols);
    const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
    for (const cell of cluster.used) solution[Math.floor(cell / cols)][cell % cols] = 1;
    return { instance: { rows, cols, hBorders, vBorders }, solution };
  }
  throw new Error('could not construct a LITS board');
}

module.exports = { ...base, generate };
