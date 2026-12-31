'use strict';

// Generalization generator for Heyawake. The frozen instance was a single
// fixed 4x4 board with one room. Here boards are 5x5..9x9, rooms come from a
// random guillotine partition, black cells are a random independent set with
// connected white cells, and clues are a random subset of plain rooms.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/heyawake');
const H = require('../lib/helpers');

function lineRule(black, edges, rows, cols) {
  for (let r = 0; r < rows; r++) {
    const b = [];
    for (let c = 0; c < cols; c++) if (black[r][c]) b.push(c);
    for (let z = 1; z < b.length; z++) {
      let crossed = 0;
      for (let c = b[z - 1] + 1; c <= b[z]; c++) if (edges[`v_${r}_${c}`]) crossed++;
      if (crossed > 1) return false;
    }
  }
  for (let c = 0; c < cols; c++) {
    const b = [];
    for (let r = 0; r < rows; r++) if (black[r][c]) b.push(r);
    for (let z = 1; z < b.length; z++) {
      let crossed = 0;
      for (let r = b[z - 1] + 1; r <= b[z]; r++) if (edges[`h_${r}_${c}`]) crossed++;
      if (crossed > 1) return false;
    }
  }
  return true;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const rooms = H.splitRectangles(rng, rows, cols, rng.range(3, 8));
    const owner = H.ownerFromRects(rooms, rows, cols);
    const edges = H.edgeObjectLeft(owner, rows, cols);
    const target = Math.max(1, Math.round(rows * cols * rng.float(0.08, 0.2)));
    const { black, count } = H.independentBlack(rng, rows, cols, target);
    if (!count || !lineRule(black, edges, rows, cols)) continue;
    const clues = H.blankGrid(rows, cols);
    const byRoom = new Map();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const id = owner[r * cols + c];
      if (!byRoom.has(id)) byRoom.set(id, []);
      byRoom.get(id).push([r, c]);
    }
    let clued = 0;
    for (const cells of byRoom.values()) {
      if (!rng.bool(rng.float(0.65, 0.95))) continue;
      const whites = cells.filter(([r, c]) => !black[r][c]);
      if (!whites.length) continue;
      const [r, c] = rng.pick(whites);
      clues[r][c] = cells.reduce((n, [y, x]) => n + (black[y][x] ? 1 : 0), 0);
      clued++;
    }
    if (!clued) {
      const cells = [...byRoom.values()][0].filter(([r, c]) => !black[r][c]);
      if (!cells.length) continue;
      const [r, c] = rng.pick(cells);
      clues[r][c] = 0;
    }
    return {
      instance: { rows, cols, clues, edges },
      solution: black.map((row) => row.map((v) => (v ? 1 : 0))),
    };
  }
  throw new Error('could not construct a Heyawake board');
}

module.exports = { ...base, generate };
