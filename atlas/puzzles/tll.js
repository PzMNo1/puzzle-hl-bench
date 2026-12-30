'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const ring = [[-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1]];

// A run is defined by occupied cells in circular order, regardless of which
// edges connect them. Off-board positions break a run just like empty cells.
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
  const size = rng.pick([5, 6]);
  const grid = (rows, cols) => Array.from({ length: rows }, () => Array(cols).fill(false));
  const h = grid(size, size - 1), v = grid(size - 1, size), used = grid(size, size);
  const squares = [];
  for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) squares.push([r, c]);

  // A rectangle with an interior leaves room for clues with separate runs.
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

  // Flipping a square that shares just one edge and no other vertices with
  // the loop replaces that edge with a three-edge detour.
  const target = size === 5 ? rng.range(7, 8) * 2 : rng.range(9, 11) * 2;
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
  const count = rng.range(size, size + 2);
  const ordered = rng.shuffle(candidates).sort((a, b) => b[1].length - a[1].length);
  const clues = Object.fromEntries(ordered.slice(0, count));
  return { instance: { size, clues }, solution: { h, v } };
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveTLL')(clone(instance));
  if (!solutions.length) throw new Error(timeout ? 'no solution found for TLL before timeout' : 'no solution found for TLL');
  return clone(solutions[0]);
}

function booleanGrid(grid, rows, cols) {
  if (!Array.isArray(grid) || grid.length !== rows) return false;
  for (const row of grid) {
    if (!Array.isArray(row) || row.length !== cols) return false;
    for (const cell of row) if (typeof cell !== 'boolean') return false;
  }
  return true;
}

function verify({ size, clues }, solution) {
  const { h, v } = solution || {};
  if (!booleanGrid(h, size, size - 1)) return { ok: false, reason: 'invalid horizontal edge grid' };
  if (!booleanGrid(v, size - 1, size)) return { ok: false, reason: 'invalid vertical edge grid' };
  const graph = Array.from({ length: size * size }, () => []);
  function link(a, b) {
    graph[a].push(b);
    graph[b].push(a);
  }
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const i = r * size + c;
    if (h[r][c]) link(i, i + 1);
    if (v[r]?.[c]) link(i, i + size);
  }
  const used = Array.from({ length: size }, () => Array(size).fill(false));
  let total = 0, start;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const i = r * size + c;
    if (!graph[i].length) continue;
    if (graph[i].length !== 2) return { ok: false, reason: `degree must be two at ${r},${c}` };
    used[r][c] = true;
    start = i;
    total++;
  }
  if (!total) return { ok: false, reason: 'missing loop' };
  const seen = new Set([start]);
  for (const i of seen) for (const j of graph[i]) seen.add(j);
  if (seen.size !== total) return { ok: false, reason: 'multiple loops' };

  for (const [key, values] of Object.entries(clues)) {
    const [r, c] = key.split(',').map(Number);
    if (used[r]?.[c] === undefined || key !== `${r},${c}`) return { ok: false, reason: `invalid clue position ${key}` };
    if (used[r][c]) return { ok: false, reason: `loop visits clue ${key}` };
    const actual = runs(used, r, c);
    if (!Array.isArray(values) || values.length !== actual.length ||
        values.slice().sort((a, b) => a - b).some((v, i) => v !== actual[i])) {
      return { ok: false, reason: `wrong run lengths at ${key}` };
    }
  }
  return { ok: true };
}

module.exports = {
  id: 'tll',
  name: 'Tapa Like Loop',
  group: 'logic',
  siteSolver: 'solveTLL',
  source: 'logic/js/59_tll.js',
  rules: 'Draw one noncrossing loop through the centers of some non-clue cells using horizontal and vertical edges. Each clue lists, in any order, the lengths of consecutive runs of loop cells around its eight neighbors in circular order.',
  rulesZh: '用横竖线连接部分非提示格的中心，形成一条不相交的闭合回路。每组提示数字表示环绕该格的八个相邻位置中，回路所占各连续段的长度，顺序不限。',
  generate,
  solve,
  verify,
};
