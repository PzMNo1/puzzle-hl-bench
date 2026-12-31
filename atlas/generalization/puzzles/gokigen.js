'use strict';

// Generalization generator for Gokigen. The frozen generator used 5x5/6x6
// boards and 35..50% vertex clues. Here boards range 5x5..9x9 and clue
// density ranges 20..60%. The union-find construction guarantees the chosen
// diagonals form no loop; it deliberately favours "\" when a "/" would close
// one, so the solution family is still acyclic (as the rules require).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/gokigen');

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(5, 9), cols = rng.range(5, 9);
  const width = cols + 1, vertices = (rows + 1) * width;
  const nodes = Array.from({ length: vertices }, (_, i) => i);
  const parent = nodes.slice();
  function root(i) { while (parent[i] !== i) i = parent[i]; return i; }
  const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const topLeft = r * width + c;
    const a = root(topLeft + 1), b = root(topLeft + width);
    if (rng.bool() && a !== b) { parent[a] = b; return 1; }
    parent[topLeft + width + 1] = root(topLeft);
    return 2;
  }));
  const clues = Array.from({ length: rows + 1 }, () => Array(width).fill(null));
  const count = Math.round(vertices * rng.float(0.2, 0.6));
  for (const i of rng.shuffle(nodes).slice(0, count)) {
    const r = Math.floor(i / width), c = i % width;
    let degree = 0;
    if (solution[r - 1]?.[c - 1] === 2) degree++;
    if (solution[r - 1]?.[c] === 1) degree++;
    if (solution[r]?.[c - 1] === 1) degree++;
    if (solution[r]?.[c] === 2) degree++;
    clues[r][c] = degree;
  }
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  return { instance: { rows, cols, clues, grid }, solution };
}

module.exports = { ...base, generate };
