'use strict';

// Generalization generator for Shikaku. The frozen generator tiled
// 4x4..6x6 boards; here the same random rectangle tiling is used on
// 4x4..9x9 boards with one clue per rectangle at a random cell.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/shikaku');

function tileBoard(rng, rows, cols) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const rectangles = [];
  function search(left) {
    if (left === 0) return true;
    let pos = 0;
    while (pos < rows * cols && board[Math.floor(pos / cols)][pos % cols] !== -1) pos++;
    if (pos === rows * cols) return true;
    const r = Math.floor(pos / cols), c = pos % cols;
    const choices = [];
    for (let h = 1; r + h <= rows; h++) for (let w = 1; c + w <= cols; w++) {
      let clear = true;
      for (let rr = r; rr < r + h && clear; rr++) for (let cc = c; cc < c + w; cc++) if (board[rr][cc] !== -1) { clear = false; break; }
      if (clear) choices.push({ r, c, h, w });
    }
    for (const rect of rng.shuffle(choices)) {
      const id = rectangles.length;
      for (let rr = rect.r; rr < rect.r + rect.h; rr++) for (let cc = rect.c; cc < rect.c + rect.w; cc++) board[rr][cc] = id;
      rectangles.push(rect);
      if (search(left - rect.h * rect.w)) return true;
      rectangles.pop();
      for (let rr = rect.r; rr < rect.r + rect.h; rr++) for (let cc = rect.c; cc < rect.c + rect.w; cc++) board[rr][cc] = -1;
    }
    return false;
  }
  return search(rows * cols) ? { board, rectangles } : null;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 60; attempt++) {
    const rows = rng.range(4, 9), cols = rng.range(4, 9);
    const tiled = tileBoard(rng, rows, cols);
    if (!tiled) continue;
    const clues = {};
    for (const rect of tiled.rectangles) {
      const r = rng.range(rect.r, rect.r + rect.h - 1);
      const c = rng.range(rect.c, rect.c + rect.w - 1);
      clues[`${r},${c}`] = rect.h * rect.w;
    }
    return { instance: { rows, cols, clues }, solution: tiled.board };
  }
  throw new Error('could not tile a Shikaku board');
}

module.exports = { ...base, generate };
