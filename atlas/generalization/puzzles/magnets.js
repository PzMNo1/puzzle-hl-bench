'use strict';

// Generalization generator for Magnets. The frozen module returned a fixed
// 4x4 all-magnet board. Here boards are 5x5..9x9 (even area), domino tilings
// are random, each domino may be neutral or a +- pair, poles are assigned by
// backtracking so equal poles never touch, and a random subset of edge clues
// may be omitted.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/magnets');
const H = require('../lib/helpers');

function tileDominoes(rng, rows, cols) {
  const owner = Array(rows * cols).fill(-1);
  const dominoes = [];
  function rec() {
    const first = owner.findIndex((v) => v === -1);
    if (first < 0) return true;
    const r = Math.floor(first / cols), c = first % cols;
    const options = [];
    if (c + 1 < cols && owner[first + 1] === -1) options.push([first, first + 1]);
    if (r + 1 < rows && owner[first + cols] === -1) options.push([first, first + cols]);
    for (const pair of rng.shuffle(options)) {
      const id = dominoes.length;
      dominoes.push(pair);
      owner[pair[0]] = id;
      owner[pair[1]] = id;
      if (rec()) return true;
      owner[pair[0]] = -1;
      owner[pair[1]] = -1;
      dominoes.pop();
    }
    return false;
  }
  return rec() ? { owner, dominoes } : null;
}

function assignPoles(rng, rows, cols, dominoes) {
  const grid = Array(rows * cols).fill(0);
  const states = [[3, 3], [1, 2], [2, 1]];
  function ok(index, a, b) {
    const cells = [[dominoes[index][0], a], [dominoes[index][1], b]];
    for (const [cell, pole] of cells) {
      if (pole === 3) continue;
      const r = Math.floor(cell / cols), c = cell % cols;
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
        const other = rr * cols + cc;
        if (grid[other] && grid[other] !== 3 && grid[other] === pole) return false;
      }
    }
    return true;
  }
  function rec(index) {
    if (index === dominoes.length) return true;
    const [a, b] = dominoes[index];
    for (const [pa, pb] of rng.shuffle(states)) {
      if (!ok(index, pa, pb)) continue;
      grid[a] = pa; grid[b] = pb;
      if (rec(index + 1)) return true;
      grid[a] = 0; grid[b] = 0;
    }
    return false;
  }
  return rec(0) ? grid : null;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    if ((rows * cols) % 2) continue;
    const tiling = tileDominoes(rng, rows, cols);
    if (!tiling) continue;
    const poles = assignPoles(rng, rows, cols, tiling.dominoes);
    if (!poles) continue;
    const solution = Array.from({ length: rows }, (_, r) => poles.slice(r * cols, (r + 1) * cols));
    const top = Array(cols).fill(0), bottom = Array(cols).fill(0), left = Array(rows).fill(0), right = Array(rows).fill(0);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (solution[r][c] === 1) { top[c]++; left[r]++; }
      if (solution[r][c] === 2) { bottom[c]++; right[r]++; }
    }
    for (let c = 0; c < cols; c++) {
      if (rng.bool(0.2)) top[c] = null;
      if (rng.bool(0.2)) bottom[c] = null;
    }
    for (let r = 0; r < rows; r++) {
      if (rng.bool(0.2)) left[r] = null;
      if (rng.bool(0.2)) right[r] = null;
    }
    const { hBorders, vBorders } = H.bordersBelow(tiling.owner, rows, cols);
    return {
      instance: { rows, cols, hBorders, vBorders, topClues: top, leftClues: left, bottomClues: bottom, rightClues: right },
      solution,
    };
  }
  throw new Error('could not construct a Magnets board');
}

module.exports = { ...base, generate };
