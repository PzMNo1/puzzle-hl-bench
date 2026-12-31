'use strict';

// Generalization generator for Binairo. The frozen generator only used 6x6
// and 8x8 boards. Here even sizes up to 14x14 and a wider clue density are
// used. Random balanced, cyclic-three-free sequences generate the grid as a
// circulant matrix (rows/columns are cyclic shifts, so both are balanced and
// have no three equal consecutive bits); the solution family is therefore
// circulant, a construction restriction rather than a solver condition.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/binairo');

function bitsOf(mask, n) {
  return Array.from({ length: n }, (_, i) => (mask >> i) & 1);
}

function noThreeCyclic(bits) {
  const n = bits.length;
  for (let i = 0; i < n; i++) {
    if (bits[i] === bits[(i + 1) % n] && bits[i] === bits[(i + 2) % n]) return false;
  }
  return true;
}

function aperiodic(bits) {
  const n = bits.length;
  for (let p = 1; p < n; p++) {
    if (n % p) continue;
    let same = true;
    for (let i = 0; i < n && same; i++) if (bits[i] !== bits[i % p]) same = false;
    if (same) return false;
  }
  return true;
}

function sequences(n) {
  const half = n / 2, out = [];
  for (let mask = 0; mask < (1 << n); mask++) {
    let ones = 0;
    for (let i = 0; i < n; i++) ones += (mask >> i) & 1;
    if (ones !== half) continue;
    const bits = bitsOf(mask, n);
    if (noThreeCyclic(bits) && aperiodic(bits)) out.push(bits);
  }
  return out;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 40; attempt++) {
    const n = rng.pick([6, 8, 10, 12, 14]);
    const seqs = sequences(n);
    if (!seqs.length) continue;
    const bits = rng.pick(seqs);
    const sign = rng.bool() ? 1 : -1;
    const rowShift = rng.int(n), colShift = rng.int(n);
    const flip = rng.bool();
    const solution = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => {
      let v = bits[(sign * (r + c) + rowShift + colShift + n * 2) % n];
      return flip ? 1 - v : v;
    }));
    const p = rng.float(0.35, 0.65);
    const clues = Array.from({ length: n }, () => Array(n).fill(null));
    let count = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (rng.next() < p) { clues[r][c] = solution[r][c]; count++; }
    }
    if (count < n) continue;
    return { instance: { rows: n, cols: n, grid: clues }, solution };
  }
  throw new Error('could not construct a Binairo board');
}

module.exports = { ...base, generate };
