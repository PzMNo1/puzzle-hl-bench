'use strict';

// Generalization generator for Tatamibari. The frozen generator used 6x6/7x7
// boards with 8..12 rectangles. Here boards are 5x5..9x9 and the number of
// rectangles varies more widely; the same no-four-way-junction partition
// construction and one clue per rectangle are used.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/tatamibari');

function partition(rng, rows, cols, count) {
  const boxes = [{ r: 0, c: 0, h: rows, w: cols }];
  const endpoints = new Set();
  while (boxes.length < count) {
    const cuts = [];
    for (const box of boxes) {
      const { r, c, h, w } = box;
      for (let i = 1; i < h; i++) {
        const a = (r + i) + ',' + c, b = (r + i) + ',' + (c + w);
        if (!endpoints.has(a) && !endpoints.has(b)) cuts.push({ box, a, b, first: { r, c, h: i, w }, second: { r: r + i, c, h: h - i, w } });
      }
      for (let i = 1; i < w; i++) {
        const a = r + ',' + (c + i), b = (r + h) + ',' + (c + i);
        if (!endpoints.has(a) && !endpoints.has(b)) cuts.push({ box, a, b, first: { r, c, h, w: i }, second: { r, c: c + i, h, w: w - i } });
      }
    }
    if (!cuts.length) break;
    const { box, a, b, first, second } = rng.pick(cuts);
    endpoints.add(a); endpoints.add(b);
    boxes.splice(boxes.indexOf(box), 1, first, second);
  }
  return boxes;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 60; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const boxes = partition(rng, rows, cols, rng.range(5, Math.min(16, Math.floor(rows * cols / 3))));
    const solution = Array.from({ length: rows }, () => Array(cols));
    const clues = {};
    for (const [id, { r, c, h, w }] of rng.shuffle(boxes).entries()) {
      for (let i = r; i < r + h; i++) solution[i].fill(id, c, c + w);
      const cell = (r + rng.int(h)) + ',' + (c + rng.int(w));
      clues[cell] = w === h ? '+' : w > h ? '-' : '|';
    }
    return { instance: { rows, cols, clues }, solution };
  }
  throw new Error('could not construct a Tatamibari board');
}

module.exports = { ...base, generate };
