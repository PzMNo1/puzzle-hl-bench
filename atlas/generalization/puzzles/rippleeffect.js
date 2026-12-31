'use strict';

// Generalization generator for Ripple Effect. The frozen task used a 6x6
// board with six vertical column rooms and a cyclic Latin square. Here the
// board size is 5x5..7x7, rooms are a random connected partition (guillotine
// rectangles or multi-source growth), and a randomized MRV search fills the
// rooms with the values 1..size while enforcing the row/column distance rule.
// Clues are a random subset of the cells.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/rippleeffect');
const H = require('../lib/helpers');

function solveRooms(rng, rows, cols, rooms, budget) {
  const N = rows * cols;
  const roomOf = new Int16Array(N).fill(-1);
  const sizes = rooms.map((rm) => rm.length);
  rooms.forEach((rm, i) => rm.forEach((p) => { roomOf[p] = i; }));
  const grid = new Int16Array(N);
  const used = sizes.map((size) => new Uint8Array(size + 1));
  let nodes = 0;

  function domain(p) {
    const room = roomOf[p], size = sizes[room];
    const r = Math.floor(p / cols), c = p % cols;
    const out = [];
    for (let v = 1; v <= size; v++) {
      if (used[room][v]) continue;
      let ok = true;
      for (let cc = Math.max(0, c - v); cc <= Math.min(cols - 1, c + v); cc++) {
        if (cc !== c && grid[r * cols + cc] === v) { ok = false; break; }
      }
      if (ok) for (let rr = Math.max(0, r - v); rr <= Math.min(rows - 1, r + v); rr++) {
        if (rr !== r && grid[rr * cols + c] === v) { ok = false; break; }
      }
      if (ok) out.push(v);
    }
    return out;
  }

  function rec(left) {
    if (++nodes > budget) return 'budget';
    if (!left) return true;
    let best = -1, bestDomain = null;
    for (let p = 0; p < N; p++) {
      if (grid[p]) continue;
      const d = domain(p);
      if (!d.length) return false;
      if (!bestDomain || d.length < bestDomain.length) { best = p; bestDomain = d; }
    }
    for (const v of rng.shuffle(bestDomain)) {
      const room = roomOf[best];
      grid[best] = v;
      used[room][v] = 1;
      const result = rec(left - 1);
      if (result === true) return true;
      used[room][v] = 0;
      grid[best] = 0;
      if (result === 'budget') return 'budget';
    }
    return false;
  }

  const result = rec(N);
  if (result !== true) return null;
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => grid[r * cols + c]));
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const rows = rng.range(5, 7), cols = rng.range(5, 7);
    const target = rng.range(4, 8);
    let rooms;
    if (rng.bool(0.5)) {
      const boxes = H.splitRectangles(rng, rows, cols, target);
      const owner = H.ownerFromRects(boxes, rows, cols);
      rooms = boxes.map(() => []);
      for (let p = 0; p < rows * cols; p++) rooms[owner[p]].push(p);
    } else {
      const seeds = rng.shuffle(Array.from({ length: rows * cols }, (_, i) => i)).slice(0, target).map((p) => [p]);
      rooms = H.growRegions(rng, rows, cols, seeds).groups;
    }
    if (rooms.some((rm) => rm.length < 2)) continue;
    const solution = solveRooms(rng, rows, cols, rooms, 20000);
    if (!solution) continue;

    const clues = {};
    const clueP = rng.float(0.3, 0.55);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (rng.bool(clueP)) clues[`${r},${c}`] = solution[r][c];
    }
    return { instance: { rows, cols, rooms, clues }, solution };
  }
  throw new Error('could not construct a Ripple Effect board');
}

module.exports = { ...base, generate };
