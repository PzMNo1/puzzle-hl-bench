'use strict';

// Generalization generator for Tapa-Like Loop. The frozen generator used
// 5x5/6x6 boards and a tight clue count (size..size+2). Here boards range
// 5x5..9x9, loop lengths and clue counts vary; loops are still grown from a
// rectangle by single-edge detours (a restricted but valid loop family).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/tll');

const ring = [[-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1]];

function runs(used, r, c) {
  const bits = ring.map(([dr, dc]) => used[r + dr]?.[c + dc] === true);
  const gap = bits.indexOf(false);
  if (gap === -1) return [8];
  const lengths = [];
  let count = 0;
  for (let i = 1; i <= 8; i++) {
    if (bits[(gap + i) % 8]) count++;
    else if (count) { lengths.push(count); count = 0; }
  }
  return lengths.sort((a, b) => a - b);
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const size = rng.range(5, 9);
    const grid = (rows, cols) => Array.from({ length: rows }, () => Array(cols).fill(false));
    const h = grid(size, size - 1), v = grid(size - 1, size), used = grid(size, size);
    const squares = [];
    for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) squares.push([r, c]);
    const height = rng.range(3, size), width = rng.range(3, size);
    const top = rng.range(0, size - height), left = rng.range(0, size - width);
    const bottom = top + height - 1, right = left + width - 1;
    for (let c = left; c <= right; c++) {
      used[top][c] = used[bottom][c] = true;
      if (c < right) h[top][c] = h[bottom][c] = true;
    }
    for (let r = top; r <= bottom; r++) {
      used[r][left] = used[r][right] = true;
      if (r < bottom) v[r][left] = v[r][right] = true;
    }
    const target = 2 * rng.range(Math.floor(size * 1.1), Math.floor(size * 2.0));
    for (let length = 2 * (height + width - 2); length < target; length += 2) {
      const choices = squares.filter(([r, c]) => {
        const vertices = used[r][c] + used[r + 1][c] + used[r][c + 1] + used[r + 1][c + 1];
        return vertices === 2 && (h[r][c] || h[r + 1][c] || v[r][c] || v[r][c + 1]);
      });
      if (!choices.length) break;
      const [r, c] = rng.pick(choices);
      h[r][c] = !h[r][c];
      h[r + 1][c] = !h[r + 1][c];
      v[r][c] = !v[r][c];
      v[r][c + 1] = !v[r][c + 1];
      used[r][c] = used[r + 1][c] = used[r][c + 1] = used[r + 1][c + 1] = true;
    }
    const candidates = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      if (used[r][c]) continue;
      const values = runs(used, r, c);
      if (values.length) candidates.push([`${r},${c}`, values]);
    }
    if (!candidates.length) continue;
    const count = Math.min(candidates.length, rng.range(size, Math.max(size, Math.floor(size * 1.8))));
    const ordered = rng.shuffle(candidates).sort((a, b) => b[1].length - a[1].length);
    const clues = Object.fromEntries(ordered.slice(0, count));
    return { instance: { size, clues }, solution: { h, v } };
  }
  throw new Error('could not construct a TLL board');
}

module.exports = { ...base, generate };
