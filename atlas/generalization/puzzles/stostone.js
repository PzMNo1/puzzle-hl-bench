'use strict';

// Generalization generator for Stostone. The frozen generator used 6x6
// boards, 5..9 rooms and stones of at most seven cells. Here rows are even
// 6/8/10, columns range 5..9, and the room-count/stone-size bounds are much
// wider. The same half-full column-pattern constructor is used.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/stostone');
const H = require('../lib/helpers');

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const rows = rng.pick([6, 8, 10]), cols = rng.range(5, 9);
    const patterns = [];
    const half = rows / 2;
    const choose = (start, need, cur) => {
      if (!need) { patterns.push(cur.slice()); return; }
      for (let r = start; r <= rows - need; r++) { cur.push(r); choose(r + 1, need - 1, cur); cur.pop(); }
    };
    choose(0, half, []);
    const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
    let previous = [];
    let ok = true;
    for (let c = 0; c < cols; c++) {
      const options = patterns.filter((pattern) => pattern.every((r, i) => !previous.includes(r) || previous[i] === r));
      if (!options.length) { ok = false; break; }
      const next = rng.pick(options);
      for (const r of next) solution[r][c] = 1;
      previous = next;
    }
    if (!ok) continue;
    const stones = H.components(rows, cols, (r, c) => solution[r][c] === 1);
    if (stones.length < 3 || stones.some((piece) => piece.length > 10)) continue;
    const seedsCells = stones.map((piece) => piece.map(([r, c]) => r * cols + c));
    const { owner, groups } = H.growRegions(rng, rows, cols, seedsCells);
    if (groups.some((cells) => !H.isConnected(cells.map((i) => [Math.floor(i / cols), i % cols]), rows, cols))) continue;
    const clues = {};
    const stoneSizes = stones.map((piece) => piece.length);
    groups.forEach((cells, i) => {
      const cell = rng.pick(cells);
      if (rng.bool(0.8) || stoneSizes[i] >= 4) clues[cell] = stoneSizes[i];
    });
    return { instance: { rows, cols, rooms: groups, clues }, solution };
  }
  throw new Error('could not construct a Stostone board');
}

module.exports = { ...base, generate };
