'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

// A cut ending at a previous cut's endpoint would make a four-way junction.
function partition(rng, rows, cols, count) {
  const boxes = [{ r: 0, c: 0, h: rows, w: cols }];
  const endpoints = new Set();
  while (boxes.length < count) {
    const cuts = [];
    for (const box of boxes) {
      const { r, c, h, w } = box;
      for (let i = 1; i < h; i++) {
        const a = (r + i) + ',' + c, b = (r + i) + ',' + (c + w);
        if (!endpoints.has(a) && !endpoints.has(b)) {
          cuts.push({ box, a, b, first: { r, c, h: i, w }, second: { r: r + i, c, h: h - i, w } });
        }
      }
      for (let i = 1; i < w; i++) {
        const a = r + ',' + (c + i), b = (r + h) + ',' + (c + i);
        if (!endpoints.has(a) && !endpoints.has(b)) {
          cuts.push({ box, a, b, first: { r, c, h, w: i }, second: { r, c: c + i, h, w: w - i } });
        }
      }
    }
    if (!cuts.length) break;
    const { box, a, b, first, second } = rng.pick(cuts);
    endpoints.add(a);
    endpoints.add(b);
    boxes.splice(boxes.indexOf(box), 1, first, second);
  }
  return boxes;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(6, 7), cols = rng.range(6, 7);
  const boxes = partition(rng, rows, cols, rng.range(8, 12));
  const solution = Array.from({ length: rows }, () => Array(cols));
  const clues = {};
  for (const [id, { r, c, h, w }] of rng.shuffle(boxes).entries()) {
    for (let i = r; i < r + h; i++) solution[i].fill(id, c, c + w);
    const cell = (r + rng.int(h)) + ',' + (c + rng.int(w));
    clues[cell] = w === h ? '+' : w > h ? '-' : '|';
  }
  return { instance: { rows, cols, clues }, solution };
}

function solve(instance) {
  const result = site.solver('solveTatamibari')(clone(instance));
  if (!result?.solutions?.length) {
    throw new Error(result?.timeout ? 'Tatamibari site solver timed out' : 'no solution found for Tatamibari');
  }
  return clone(result.solutions[0]);
}

function verify(instance, solution) {
  const { rows, cols, clues } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!clues || typeof clues !== 'object' || Array.isArray(clues)) return { ok: false, reason: 'invalid clue map' };
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'wrong row count' };

  // Region IDs are arbitrary. A region fills its bounding box iff its cell
  // count equals the area, which rules out holes and disconnected pieces.
  const regions = new Map();
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: 'wrong column count' };
    for (let c = 0; c < cols; c++) {
      const id = solution[r][c];
      if (!Number.isSafeInteger(id) || id < 0) return { ok: false, reason: 'invalid region ID' };
      if (!regions.has(id)) regions.set(id, { top: r, bottom: r, left: c, right: c, size: 0 });
      const region = regions.get(id);
      region.bottom = r;
      region.left = Math.min(region.left, c);
      region.right = Math.max(region.right, c);
      region.size++;
      if (r && c && new Set([id, solution[r - 1][c], solution[r][c - 1], solution[r - 1][c - 1]]).size === 4) {
        return { ok: false, reason: 'four regions meet at ' + r + ',' + c };
      }
    }
  }
  for (const [key, symbol] of Object.entries(clues)) {
    const [r, c] = key.split(',').map(Number);
    if (!Number.isInteger(r) || !Number.isInteger(c) || key !== r + ',' + c || r < 0 || r >= rows || c < 0 || c >= cols) {
      return { ok: false, reason: 'invalid clue position ' + key };
    }
    if (!['+', '-', '|'].includes(symbol)) return { ok: false, reason: 'invalid clue at ' + key };
    const region = regions.get(solution[r][c]);
    if (region.symbol !== undefined) return { ok: false, reason: 'multiple clues in one region' };
    region.symbol = symbol;
  }
  for (const [id, region] of regions) {
    const h = region.bottom - region.top + 1, w = region.right - region.left + 1;
    if (region.size !== h * w) return { ok: false, reason: 'nonrectangular region ' + id };
    const expected = h === w ? '+' : h > w ? '|' : '-';
    if (region.symbol !== expected) return { ok: false, reason: 'missing or incorrect symbol for region ' + id };
  }
  return { ok: true };
}

module.exports = {
  id: 'tatamibari',
  name: 'Tatamibari',
  group: 'logic',
  siteSolver: 'solveTatamibari',
  source: 'logic/js/57_tatamibari.js',
  rules: 'Divide the grid into rectangles with exactly one symbol each. A + requires a square, a - a wider rectangle, and a | a taller rectangle. Four rectangles may never meet at a point.',
  rulesZh: '将整个网格划分为矩形，每个矩形恰含一个符号，+ 表示正方形，- 表示宽大于高，| 表示高大于宽。四个矩形不能交于同一点。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
};
