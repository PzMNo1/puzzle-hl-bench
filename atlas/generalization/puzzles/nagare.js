'use strict';

// Generalization generator for Nagare. The frozen instance was a fixed 4x4
// perimeter loop. Here a random directed cell loop on 5x5..9x9 boards is
// built; every non-loop cell is black; random path-direction clues are placed
// on loop cells and valid "wind" clues (loop flow along a ray) are added where
// the constructed direction makes them true.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/nagare');
const H = require('../lib/helpers');

const LETTER = { u: 'U', d: 'D', l: 'L', r: 'R' };

function flowInfo(path, cols) {
  const info = new Map();
  for (let i = 0; i < path.length; i++) {
    const cur = path[i], prev = path[(i + path.length - 1) % path.length], next = path[(i + 1) % path.length];
    info.set(cur[0] * cols + cur[1], {
      out: H.directionBetween(cur, next),
      into: H.directionBetween(prev, cur),
      prev, next,
    });
  }
  return info;
}

function buildEdges(path, rows, cols) {
  const h = H.zeros(rows, cols - 1, 0);
  const v = H.zeros(rows - 1, cols, 0);
  for (let i = 0; i < path.length; i++) {
    const [r1, c1] = path[i], [r2, c2] = path[(i + 1) % path.length];
    if (r1 === r2) h[r1][Math.min(c1, c2)] = c2 > c1 ? 1 : -1;
    else v[Math.min(r1, r2)][c1] = r2 > r1 ? 1 : -1;
  }
  return { h, v };
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 100; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const area = rows * cols;
    const maxCells = Math.max(8, Math.floor(area * rng.float(0.35, 0.75)));
    let path;
    try { path = H.cellLoop(rng, rows, cols, { minCells: 8, maxCells }); } catch { continue; }
    if (rng.bool()) path.reverse();
    const loopSet = new Set(path.map(([r, c]) => r * cols + c));
    const flow = flowInfo(path, cols);
    const clues = {};
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!loopSet.has(r * cols + c)) clues[`${r},${c}`] = 'black';
    const cursor = { p: 0, windClues: new Set() };
    const pathDensity = rng.float(0.15, 0.4);
    let pathClues = 0;
    for (const [r, c] of path) {
      if (rng.bool(pathDensity)) {
        clues[`${r},${c}`] = 'path-' + LETTER[flow.get(r * cols + c).out];
        pathClues++;
      }
    }
    // Try to add wind clues at loop cells that have no path clue.
    const windDensity = rng.float(0, 0.3);
    for (const [r, c] of rng.shuffle(path)) {
      if (!rng.bool(windDensity)) continue;
      if (clues[`${r},${c}`]) continue;
      const candidates = rng.shuffle(['u', 'd', 'l', 'r']);
      for (const d of candidates) {
        const [dr, dc] = H.DIRS[d];
        let y = r + dr, x = c + dc;
        let ok = true;
        while (y >= 0 && y < rows && x >= 0 && x < cols) {
          if (clues[`${y},${x}`] === 'black') break;
          if (clues[`${y},${x}`] && clues[`${y},${x}`].startsWith('wind-')) break;
          const f = flow.get(y * cols + x);
          if (f && f.out !== d && f.into !== d) { ok = false; break; }
          y += dr; x += dc;
        }
        if (ok) {
          clues[`${r},${c}`] = 'wind-' + LETTER[d];
          cursor.windClues.add(r * cols + c);
          break;
        }
      }
    }
    if (!pathClues) {
      const [r, c] = rng.pick(path);
      clues[`${r},${c}`] = 'path-' + LETTER[flow.get(r * cols + c).out];
    }
    const solution = buildEdges(path, rows, cols);
    return { instance: { rows, cols, clues }, solution };
  }
  throw new Error('could not construct a Nagare board');
}

module.exports = { ...base, generate };
