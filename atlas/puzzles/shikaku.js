'use strict';

// Shikaku: partition the board into rectangles. Each rectangle contains one
// numbered cell, and its area equals that number.

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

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
    for (let h = 1; r + h <= rows; h++) {
      for (let w = 1; c + w <= cols; w++) {
        let clear = true;
        for (let rr = r; rr < r + h && clear; rr++) {
          for (let cc = c; cc < c + w; cc++) {
            if (board[rr][cc] !== -1) { clear = false; break; }
          }
        }
        if (clear) choices.push({ r, c, h, w });
      }
    }
    // Randomize both placement shape and direction while keeping the result
    // deterministic for a given seed.
    for (const rect of rng.shuffle(choices)) {
      const id = rectangles.length;
      for (let rr = rect.r; rr < rect.r + rect.h; rr++) {
        for (let cc = rect.c; cc < rect.c + rect.w; cc++) board[rr][cc] = id;
      }
      rectangles.push(rect);
      if (search(left - rect.h * rect.w)) return true;
      rectangles.pop();
      for (let rr = rect.r; rr < rect.r + rect.h; rr++) {
        for (let cc = rect.c; cc < rect.c + rect.w; cc++) board[rr][cc] = -1;
      }
    }
    return false;
  }

  if (!search(rows * cols)) return null;
  return { board, rectangles };
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(4, 6);
  const cols = rng.range(4, 6);
  const tiled = tileBoard(rng, rows, cols);
  if (!tiled) throw new Error('shikaku generator could not tile the board');
  const clues = {};
  for (let id = 0; id < tiled.rectangles.length; id++) {
    const rect = tiled.rectangles[id];
    const r = rng.range(rect.r, rect.r + rect.h - 1);
    const c = rng.range(rect.c, rect.c + rect.w - 1);
    clues[`${r},${c}`] = rect.h * rect.w;
  }
  return {
    instance: { rows, cols, clues },
    solution: tiled.board,
  };
}

function solve(instance) {
  const raw = site.solver('solveShikaku')({
    rows: instance.rows,
    cols: instance.cols,
    clues: clone(instance.clues),
  });
  const solutions = Array.isArray(raw) ? raw : (raw && raw.solutions) || [];
  if (!solutions.length) {
    throw new Error(raw && raw.timeout ? 'site solver timed out' : 'site solver found no solution');
  }
  return solutions[0];
}

function verify(instance, solution) {
  const rows = instance && instance.rows, cols = instance && instance.cols;
  if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(cols) || cols < 1) {
    return { ok: false, reason: 'invalid board dimensions' };
  }
  if (!Array.isArray(solution) || solution.length !== rows) {
    return { ok: false, reason: 'solution has wrong row count' };
  }
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) {
      return { ok: false, reason: 'solution has wrong column count' };
    }
    for (let c = 0; c < cols; c++) {
      const id = solution[r][c];
      if (!((typeof id === 'number' && Number.isFinite(id)) || typeof id === 'string')) {
        return { ok: false, reason: `invalid region id at ${r},${c}` };
      }
    }
  }

  const clues = instance.clues || {};
  const clueByRegion = new Map();
  for (const [key, area] of Object.entries(clues)) {
    const match = /^(\d+),(\d+)$/.exec(key);
    if (!match || !Number.isInteger(area) || area < 1) {
      return { ok: false, reason: `invalid clue ${key}` };
    }
    const r = Number(match[1]), c = Number(match[2]);
    if (r >= rows || c >= cols) return { ok: false, reason: `clue ${key} is outside the board` };
    const id = solution[r][c];
    if (clueByRegion.has(id)) return { ok: false, reason: `region ${String(id)} contains multiple clues` };
    clueByRegion.set(id, area);
  }
  if (!clueByRegion.size) return { ok: false, reason: 'board has no clues' };

  const regions = new Map();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const id = solution[r][c];
    if (!regions.has(id)) regions.set(id, []);
    regions.get(id).push([r, c]);
  }
  if (regions.size !== clueByRegion.size) return { ok: false, reason: 'each region must contain exactly one clue' };
  for (const [id, cells] of regions) {
    if (!clueByRegion.has(id)) return { ok: false, reason: `region ${String(id)} has no clue` };
    const rs = cells.map(([r]) => r), cs = cells.map(([, c]) => c);
    const height = Math.max(...rs) - Math.min(...rs) + 1;
    const width = Math.max(...cs) - Math.min(...cs) + 1;
    if (height * width !== cells.length) return { ok: false, reason: `region ${String(id)} is not a rectangle` };
    if (clueByRegion.get(id) !== cells.length) return { ok: false, reason: `region ${String(id)} has wrong area` };
  }
  return { ok: true };
}

module.exports = {
  id: 'shikaku',
  name: 'Shikaku',
  group: 'logic',
  siteSolver: 'solveShikaku',
  source: 'logic/js/48_shikaku.js',
  rules: 'Divide the grid into rectangles so each rectangle contains exactly one clue. The rectangle area must equal its clue.',
  rulesZh: '将方格划分为矩形区域，每个区域恰好包含一个数字，且区域面积等于该数字。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
};
