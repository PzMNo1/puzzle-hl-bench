'use strict';

// Skyscrapers: a Latin square of heights with visibility counts on each edge.

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function visible(values) {
  let highest = 0, count = 0;
  for (const height of values) {
    if (height > highest) { highest = height; count++; }
  }
  return count;
}

function makeLatinSquare(rng, n) {
  const symbols = rng.shuffle(Array.from({ length: n }, (_, i) => i + 1));
  const rowOrder = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  const colOrder = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  return rowOrder.map((r) => colOrder.map((c) => symbols[(r + c) % n]));
}

function generate(seed) {
  const rng = makeRng(seed);
  const n = rng.range(4, 5);
  const solution = makeLatinSquare(rng, n);
  const clues = { top: [], bottom: [], left: [], right: [] };
  for (let c = 0; c < n; c++) {
    const col = solution.map((row) => row[c]);
    clues.top.push(visible(col));
    clues.bottom.push(visible(col.slice().reverse()));
  }
  for (let r = 0; r < n; r++) {
    clues.left.push(visible(solution[r]));
    clues.right.push(visible(solution[r].slice().reverse()));
  }
  const fixed = {};
  // Seed one or two fixed cells to reduce solver search while leaving the
  // visibility constraints as the main information in the puzzle.
  const fixedCount = rng.range(1, 2);
  for (const p of rng.shuffle(Array.from({ length: n * n }, (_, i) => i)).slice(0, fixedCount)) {
    const r = Math.floor(p / n), c = p % n;
    fixed[`${r},${c}`] = solution[r][c];
  }
  return { instance: { n, clues, fixed }, solution };
}

function solve(instance) {
  const raw = site.solver('solveSkyscrapers')({
    n: instance.n,
    clues: clone(instance.clues),
    fixed: clone(instance.fixed || {}),
  });
  const solutions = Array.isArray(raw) ? raw : (raw && raw.solutions) || [];
  if (!solutions.length) {
    throw new Error(raw && raw.timeout ? 'site solver timed out' : 'site solver found no solution');
  }
  return solutions[0];
}

function verify(instance, solution) {
  const n = instance && instance.n;
  if (!Number.isInteger(n) || n < 1) return { ok: false, reason: 'invalid grid size' };
  if (!Array.isArray(solution) || solution.length !== n) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < n; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== n) return { ok: false, reason: 'solution has wrong column count' };
  }
  const clues = instance.clues || {};
  for (const side of ['top', 'bottom', 'left', 'right']) {
    if (clues[side] != null && (!Array.isArray(clues[side]) || clues[side].length !== n)) {
      return { ok: false, reason: `${side} clues have wrong length` };
    }
  }
  for (let r = 0; r < n; r++) {
    const seen = new Set();
    for (let c = 0; c < n; c++) {
      const v = solution[r][c];
      if (!Number.isInteger(v) || v < 1 || v > n) return { ok: false, reason: `invalid height at ${r},${c}` };
      if (seen.has(v)) return { ok: false, reason: `row ${r} repeats a height` };
      seen.add(v);
    }
  }
  for (let c = 0; c < n; c++) {
    const seen = new Set();
    for (let r = 0; r < n; r++) {
      const v = solution[r][c];
      if (seen.has(v)) return { ok: false, reason: `column ${c} repeats a height` };
      seen.add(v);
    }
  }
  const fixed = instance.fixed || {};
  for (const [key, value] of Object.entries(fixed)) {
    const match = /^(\d+),(\d+)$/.exec(key);
    if (!match) return { ok: false, reason: `invalid fixed cell ${key}` };
    const r = Number(match[1]), c = Number(match[2]);
    if (r >= n || c >= n || !Number.isInteger(value) || solution[r][c] !== value) {
      return { ok: false, reason: `fixed cell ${key} is violated` };
    }
  }
  for (let i = 0; i < n; i++) {
    if (clues.left?.[i] != null && visible(solution[i]) !== clues.left[i]) return { ok: false, reason: `left clue ${i} is violated` };
    if (clues.right?.[i] != null && visible(solution[i].slice().reverse()) !== clues.right[i]) return { ok: false, reason: `right clue ${i} is violated` };
    const col = solution.map((row) => row[i]);
    if (clues.top?.[i] != null && visible(col) !== clues.top[i]) return { ok: false, reason: `top clue ${i} is violated` };
    if (clues.bottom?.[i] != null && visible(col.slice().reverse()) !== clues.bottom[i]) return { ok: false, reason: `bottom clue ${i} is violated` };
  }
  return { ok: true };
}

module.exports = {
  id: 'skyscrapers',
  name: 'Skyscrapers',
  group: 'logic',
  siteSolver: 'solveSkyscrapers',
  source: 'logic/js/50_skyscrapers.js',
  rules: 'Fill the grid with heights 1 through N so each row and column contains every height once. Each perimeter clue gives the number of buildings visible from that side, with taller buildings hiding shorter ones behind them.',
  rulesZh: '在 N×N 方格中填入 1 到 N，使每行每列数字各不重复。外围数字表示从该方向可见的楼房数量，较高楼房会挡住后面的较矮楼房。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
};
