'use strict';

// Generalization generator for Battleship. The frozen generator only rotated
// one fixed 10x10 fleet layout. Here the standard fleet is placed at random
// with the no-touching rule enforced (including diagonals), and some row or
// column totals may be omitted (null). Board size remains the standard 10x10.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/battleship');

const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];

function allPlacements(length, rows, cols) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c + length <= cols) out.push(Array.from({ length }, (_, i) => [r, c + i]));
    if (r + length <= rows) out.push(Array.from({ length }, (_, i) => [r + i, c]));
  }
  return out;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 10, cols = 10;
  const byLength = new Map();
  for (const len of new Set(FLEET)) byLength.set(len, allPlacements(len, rows, cols));
  for (let attempt = 0; attempt < 40; attempt++) {
    const occupied = Array.from({ length: rows }, () => Array(cols).fill(false));
    const ships = [];
    let nodes = 0;
    function canPlace(cells) {
      for (const [r, c] of cells) {
        for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
          for (let cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) if (occupied[rr][cc]) return false;
        }
      }
      return true;
    }
    function rec(i) {
      if (++nodes > 400000) return false;
      if (i === FLEET.length) return true;
      const options = rng.shuffle(byLength.get(FLEET[i]));
      for (const cells of options) {
        if (!canPlace(cells)) continue;
        for (const [r, c] of cells) occupied[r][c] = true;
        ships.push(cells);
        if (rec(i + 1)) return true;
        ships.pop();
        for (const [r, c] of cells) occupied[r][c] = false;
      }
      return false;
    }
    if (!rec(0)) continue;
    const solution = occupied.map((row) => row.map((v) => (v ? 1 : 0)));
    const rowClues = solution.map((row) => row.reduce((a, b) => a + b, 0));
    const colClues = Array.from({ length: cols }, (_, c) => solution.reduce((sum, row) => sum + row[c], 0));
    if (rng.bool(0.5)) rowClues[rng.int(rows)] = null;
    if (rng.bool(0.5)) colClues[rng.int(cols)] = null;
    return {
      instance: {
        rows, cols, rowClues, colClues,
        gridHints: Array.from({ length: rows }, () => Array(cols).fill(null)),
      },
      solution,
    };
  }
  throw new Error('could not place a standard Battleship fleet');
}

module.exports = { ...base, generate };
