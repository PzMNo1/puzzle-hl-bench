'use strict';

// Generalization generator for Star Battle. The frozen instance was a fixed
// 5x5 board with one-cell regions (so the region constraint vanished). Here
// boards are 5x5..10x10, stars=1, and regions are grown randomly around the
// stars so every region contains exactly one star and is connected.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/starbattle');
const H = require('../lib/helpers');

function placeStars(rng, n) {
  const cols = Array(n).fill(-1), used = Array(n).fill(false);
  function rec(r) {
    if (r === n) return true;
    for (const c of rng.shuffle(Array.from({ length: n }, (_, i) => i))) {
      if (used[c]) continue;
      if (r > 0 && Math.abs(cols[r - 1] - c) <= 1) continue;
      cols[r] = c;
      used[c] = true;
      if (rec(r + 1)) return true;
      used[c] = false;
      cols[r] = -1;
    }
    return false;
  }
  return rec(0) ? cols : null;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const n = rng.range(5, 10);
    const stars = 1;
    const colOfRow = placeStars(rng, n);
    if (!colOfRow) continue;
    const seeds = colOfRow.map((c, r) => [r * n + c]);
    const { groups } = H.growRegions(rng, n, n, seeds);
    const solution = H.zeros(n, n, 0);
    for (let r = 0; r < n; r++) solution[r][colOfRow[r]] = 1;
    return {
      instance: { rows: n, cols: n, stars, regions: groups },
      solution,
    };
  }
  throw new Error('could not construct a Star Battle board');
}

module.exports = { ...base, generate };
