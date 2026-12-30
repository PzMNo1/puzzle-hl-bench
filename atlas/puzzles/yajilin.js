'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const directions = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };

function grid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

function makeLoop(rows, cols, rng) {
  const used = grid(rows, cols), path = [];
  function add(r, c) {
    path.push([r, c]);
    used[r][c] = true;
  }
  for (let c = 0; c < cols; c++) add(0, c);
  for (let r = 1; r < rows; r++) add(r, cols - 1);
  for (let c = cols - 2; c >= 0; c--) add(rows - 1, c);
  for (let r = rows - 2; r > 0; r--) add(r, 0);

  // Move a bend of the perimeter path to the opposite corner of its unit
  // square. A straight segment maps back to its already occupied middle cell.
  const n = path.length;
  for (let step = 0; step < 20 * n; step++) {
    const i = rng.int(n);
    const [r, c] = path[i];
    const [pr, pc] = path[(i + n - 1) % n], [nr, nc] = path[(i + 1) % n];
    const a = pr + nr - r, b = pc + nc - c;
    if (used[a][b]) continue;
    path[i] = [a, b];
    used[a][b] = true;
    used[r][c] = false;
  }

  const h = grid(rows, cols - 1), v = grid(rows - 1, cols);
  for (let i = 0; i < n; i++) {
    const [r, c] = path[i], [a, b] = path[(i + 1) % n];
    if (r === a) h[r][Math.min(c, b)] = true;
    else v[Math.min(r, a)][c] = true;
  }
  return { h, v, used };
}

function generate(seed) {
  const rng = makeRng(seed);
  // The site solver branches on every non-clue cell and can time out at 7x7.
  const [rows, cols] = rng.pick([[5, 5], [5, 6], [6, 5]]);
  const { h, v, used } = makeLoop(rows, cols, rng);
  const free = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!used[r][c]) free.push([r, c]);
  }
  const shaded = grid(rows, cols);
  let remaining = Math.ceil(free.length * 0.4);
  for (const [r, c] of rng.shuffle(free)) {
    if (Object.values(directions).some(([dr, dc]) => shaded[r + dr]?.[c + dc])) continue;
    shaded[r][c] = true;
    if (--remaining === 0) break;
  }

  // Every other off-loop cell must be a clue. Prefer rays with at least one
  // shaded cell and give zero clues enough space to convey information too.
  const clues = {};
  for (const [r, c] of free) {
    if (shaded[r][c]) continue;
    const options = [], short = [];
    for (const [dir, [dr, dc]] of Object.entries(directions)) {
      let val = 0, span = 0;
      for (let a = r + dr, b = c + dc; a >= 0 && a < rows && b >= 0 && b < cols; a += dr, b += dc) {
        if (shaded[a][b]) val++;
        if (used[a][b] || shaded[a][b]) span++;
      }
      if (span >= 2) options.push({ val, dir });
      else if (span === 1) short.push({ val, dir });
    }
    if (!options.length) options.push(...short);
    const positive = options.filter(option => option.val > 0);
    clues[`${r},${c}`] = rng.pick(positive.length && rng.bool(0.65) ? positive : options);
  }
  return { instance: { rows, cols, clues }, solution: { shaded, h, v } };
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveYajilin')(clone(instance));
  if (!solutions.length) throw new Error(timeout ? 'no solution found for Yajilin before timeout' : 'no solution found for Yajilin');
  return clone(solutions[0]);
}

function booleanGrid(matrix, rows, cols) {
  if (!Array.isArray(matrix) || matrix.length !== rows) return false;
  for (const row of matrix) {
    if (!Array.isArray(row) || row.length !== cols) return false;
    for (const cell of row) if (typeof cell !== 'boolean') return false;
  }
  return true;
}

function verify({ rows, cols, clues }, solution) {
  const { shaded, h, v } = solution || {};
  if (!booleanGrid(shaded, rows, cols)) return { ok: false, reason: 'invalid shading grid' };
  if (!booleanGrid(h, rows, cols - 1)) return { ok: false, reason: 'invalid horizontal edge grid' };
  if (!booleanGrid(v, rows - 1, cols)) return { ok: false, reason: 'invalid vertical edge grid' };

  const graph = Array.from({ length: rows * cols }, () => []);
  let total = 0, start;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const key = `${r},${c}`, i = r * cols + c;
    const neighbors = graph[i];
    if (h[r][c - 1]) neighbors.push(i - 1);
    if (h[r][c]) neighbors.push(i + 1);
    if (v[r - 1]?.[c]) neighbors.push(i - cols);
    if (v[r]?.[c]) neighbors.push(i + cols);
    if (Object.hasOwn(clues, key)) {
      if (shaded[r][c]) return { ok: false, reason: `shaded clue ${key}` };
      if (neighbors.length) return { ok: false, reason: `loop visits clue ${key}` };
    } else if (shaded[r][c]) {
      if (neighbors.length) return { ok: false, reason: `loop visits shaded cell ${key}` };
      if (shaded[r - 1]?.[c] || shaded[r][c - 1]) return { ok: false, reason: `adjacent shaded cells at ${key}` };
    } else {
      if (neighbors.length !== 2) return { ok: false, reason: `degree must be two at ${key}` };
      start = i;
      total++;
    }
  }
  if (!total) return { ok: false, reason: 'missing loop' };
  const seen = new Set([start]);
  for (const i of seen) for (const j of graph[i]) seen.add(j);
  if (seen.size !== total) return { ok: false, reason: 'multiple loops' };

  for (const [key, clue] of Object.entries(clues)) {
    const [r, c] = key.split(',').map(Number);
    if (shaded[r]?.[c] === undefined || key !== `${r},${c}`) return { ok: false, reason: `invalid clue position ${key}` };
    if (!Object.hasOwn(directions, clue?.dir)) return { ok: false, reason: `invalid direction at ${key}` };
    const [dr, dc] = directions[clue.dir];
    let count = 0;
    for (let a = r + dr, b = c + dc; shaded[a]?.[b] !== undefined; a += dr, b += dc) {
      if (shaded[a][b]) count++;
    }
    if (count !== clue.val) return { ok: false, reason: `wrong arrow count at ${key}` };
  }
  return { ok: true };
}

module.exports = {
  id: 'yajilin',
  name: 'Yajilin',
  group: 'logic',
  siteSolver: 'solveYajilin',
  source: 'logic/js/61_yajilin.js',
  rules: 'Shade non-clue cells so no two shaded cells share a side. Each arrow counts all shaded cells in its direction up to the border. Draw one noncrossing orthogonal loop through every remaining non-clue cell exactly once.',
  rulesZh: '将部分非提示格涂黑，黑格不能共边，箭头数字表示沿该方向到边界的黑格总数。用横竖线将所有未涂黑的非提示格连成一条不相交的闭合回路。',
  generate,
  solve,
  verify,
};
