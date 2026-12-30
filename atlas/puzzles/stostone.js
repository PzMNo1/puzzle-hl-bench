'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function neighbors(p, rows, cols) {
  const cells = [];
  if (p >= cols) cells.push(p - cols);
  if (p + cols < rows * cols) cells.push(p + cols);
  if (p % cols > 0) cells.push(p - 1);
  if (p % cols < cols - 1) cells.push(p + 1);
  return cells;
}

function components(board, rows, cols) {
  const seen = new Set();
  const pieces = [];
  for (let start = 0; start < board.length; start++) {
    if (!board[start] || seen.has(start)) continue;
    const piece = [start];
    seen.add(start);
    for (const p of piece) {
      for (const q of neighbors(p, rows, cols)) {
        if (!board[q] || seen.has(q)) continue;
        seen.add(q);
        piece.push(q);
      }
    }
    pieces.push(piece);
  }
  return pieces;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 6, cols = 6;
  // List the occupied row numbers of a half-full column, from top to bottom.
  const patterns = [];
  for (let a = 0; a < rows; a++) for (let b = a + 1; b < rows; b++) {
    for (let c = b + 1; c < rows; c++) patterns.push([a, b, c]);
  }
  for (let attempt = 0; attempt < 100; attempt++) {
    const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
    let previous = [];
    for (let c = 0; c < cols; c++) {
      // Where two columns touch, their cells must occupy the same final row.
      const next = rng.pick(patterns.filter(pattern =>
        pattern.every((r, i) => !previous.includes(r) || previous[i] === r)));
      for (const r of next) solution[r][c] = 1;
      previous = next;
    }
    const rooms = components(solution.flat(), rows, cols);
    if (rooms.length < 5 || rooms.length > 9 || rooms.some(piece => piece.length > 7)) continue;
    const sizes = rooms.map(piece => piece.length);
    // Grow rooms simultaneously from the stones. Sort each room before
    // exporting so its cell order reveals nothing about the starting cells.
    const owner = Array(rows * cols).fill(-1);
    rooms.forEach((room, i) => room.forEach(p => { owner[p] = i; }));
    const queue = rng.shuffle(rooms.flat());
    for (const p of queue) {
      for (const q of neighbors(p, rows, cols)) {
        if (owner[q] !== -1) continue;
        owner[q] = owner[p];
        rooms[owner[p]].push(q);
        queue.push(q);
      }
    }
    const clues = {};
    rooms.forEach((room, i) => {
      room.sort((a, b) => a - b);
      if (rng.bool(0.85) || sizes[i] >= 4) clues[room[0]] = sizes[i];
    });
    rooms.sort((a, b) => a[0] - b[0]);
    return { instance: { rows, cols, rooms, clues }, solution };
  }
  throw new Error('could not construct a Stostone board');
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveStostone')(clone(instance));
  if (!solutions.length) throw new Error(timeout ? 'solveStostone timed out' : 'no solution found by solveStostone');
  return clone(solutions[0]);
}

function verify({ rows, cols, rooms, clues }, solution) {
  if (rows % 2 || !Array.isArray(solution) || solution.length !== rows) {
    return { ok: false, reason: 'expected an even number of rows matching the puzzle' };
  }
  for (const row of solution) {
    if (!Array.isArray(row) || row.length !== cols) return { ok: false, reason: 'wrong row length' };
    for (const cell of row) if (cell !== 0 && cell !== 1) return { ok: false, reason: 'expected 0 or 1' };
  }
  const board = solution.flat();
  const owner = Array(board.length).fill(-1);
  rooms.forEach((room, i) => room.forEach(p => { owner[p] = i; }));
  const sizes = new Map();
  for (const piece of components(board, rows, cols)) {
    const room = owner[piece[0]];
    if (piece.some(p => owner[p] !== room)) return { ok: false, reason: 'stones touch across a room border' };
    if (sizes.has(room)) return { ok: false, reason: 'disconnected stone within a room' };
    sizes.set(room, piece.length);
  }
  if (sizes.size !== rooms.length) return { ok: false, reason: 'empty room' };
  for (const [cell, clue] of Object.entries(clues)) {
    if (sizes.get(owner[cell]) !== clue) return { ok: false, reason: 'wrong stone size for clue at ' + cell };
  }

  // With the bottom half packed and vertical order preserved, a cell must
  // move down by exactly the number of empty cells below it. All cells of
  // the same rigid stone must therefore have identical fall distances.
  const fall = new Map();
  for (let c = 0; c < cols; c++) {
    let gaps = 0;
    for (let r = rows - 1; r >= 0; r--) {
      const p = r * cols + c;
      if (!board[p]) { gaps++; continue; }
      const room = owner[p];
      if (fall.has(room) && fall.get(room) !== gaps) return { ok: false, reason: 'stone cannot fall rigidly' };
      fall.set(room, gaps);
    }
    if (gaps !== rows / 2) return { ok: false, reason: 'column is not half full' };
  }
  return { ok: true };
}

module.exports = {
  id: 'stostone', name: 'Stostone', group: 'logic',
  siteSolver: 'solveStostone', source: 'logic/js/55_stostone.js',
  rules: 'Shade one orthogonally connected stone in each room, matching its size clue if given. Stones in different rooms may not share an edge. When dropped straight down without changing shape, the stones must fill exactly the bottom half of the grid.',
  rulesZh: '每个房间内涂黑一块共边连通的石头，数字表示石头的格数，不同房间的石头不能共边。所有石头保持形状竖直下落后，必须恰好填满网格的下半部。',
  generate, solve, verify,
};
