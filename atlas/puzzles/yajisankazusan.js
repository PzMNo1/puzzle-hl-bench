'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const directions = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };

function connected(grid) {
  const cols = grid[0].length;
  const whites = grid.flat().filter(v => v === 0).length;
  if (!whites) return false;
  const r = grid.findIndex(row => row.includes(0));
  const stack = [[r, grid[r].indexOf(0)]];
  const seen = new Set();
  while (stack.length) {
    const [y, x] = stack.pop();
    const p = y * cols + x;
    if (seen.has(p)) continue;
    seen.add(p);
    for (const [dr, dc] of Object.values(directions)) {
      if (grid[y + dr]?.[x + dc] === 0) stack.push([y + dr, x + dc]);
    }
  }
  return seen.size === whites;
}

function count(grid, r, c, dir) {
  const [dr, dc] = directions[dir];
  let n = 0;
  for (let y = r + dr, x = c + dc; grid[y]?.[x] !== undefined; y += dr, x += dc) n += grid[y][x];
  return n;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(6, 7), cols = rng.range(6, 7);
  const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
  const cells = Array.from({ length: rows * cols }, (_, i) => [Math.floor(i / cols), i % cols]);
  let remaining = Math.round(cells.length * rng.float(0.2, 0.26));
  for (const [r, c] of rng.shuffle(cells)) {
    if (Object.values(directions).some(([dr, dc]) => solution[r + dr]?.[c + dc])) continue;
    solution[r][c] = 1;
    if (!connected(solution)) solution[r][c] = 0;
    else if (--remaining === 0) break;
  }

  const clues = {};
  const target = Math.round(cells.length * rng.float(0.31, 0.37));
  for (const [r, c] of rng.shuffle(cells).slice(0, target)) {
    const lengths = { u: r, d: rows - 1 - r, l: c, r: cols - 1 - c };
    const options = Object.keys(lengths).filter(dir => lengths[dir] >= 2);
    let dir = rng.pick(options);
    let val = count(solution, r, c, dir);
    // A shaded arrow can lie. The site prunes undecided arrows as if
    // white, so use a still-unvisited ray when making the number false.
    if (solution[r][c]) {
      const forward = options.filter(d => d === 'd' || d === 'r');
      if (forward.length && rng.bool(0.8)) {
        dir = rng.pick(forward);
        val = (count(solution, r, c, dir) + 1) % (Math.ceil(lengths[dir] / 2) + 1);
      }
    }
    clues[r + ',' + c] = { val, dir };
  }
  // Avoid a puzzle that can be solved by leaving the whole board white.
  if (Object.values(clues).every(clue => clue.val === 0)) {
    const [r, c] = rng.pick(cells.filter(([y, x]) => solution[y][x]));
    const from = c > 0 ? c - 1 : c + 1, dir = c > 0 ? 'r' : 'l';
    clues[r + ',' + from] = { val: count(solution, r, from, dir), dir };
  }
  return { instance: { rows, cols, clues }, solution };
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveYajisanKazusan')(clone(instance));
  if (!solutions.length) throw new Error(timeout ? 'Yajisan-Kazusan site solver timed out' : 'no solution found by solveYajisanKazusan');
  return clone(solutions[0]);
}

function verify({ rows, cols, clues }, solution) {
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'wrong row count' };
  for (let r = 0; r < rows; r++) {
    const row = solution[r];
    if (!Array.isArray(row) || row.length !== cols) return { ok: false, reason: 'wrong length for row ' + r };
    for (let c = 0; c < cols; c++) {
      const v = row[c];
      if (v !== 0 && v !== 1) return { ok: false, reason: 'expected 0 or 1 at ' + r + ',' + c };
      if (v && (row[c - 1] || solution[r - 1]?.[c])) return { ok: false, reason: 'shaded cells touch at ' + r + ',' + c };
    }
  }
  for (const [cell, clue] of Object.entries(clues)) {
    const [r, c] = cell.split(',').map(Number);
    if (solution[r]?.[c] === undefined || cell !== r + ',' + c) return { ok: false, reason: 'invalid clue position ' + cell };
    if (!Object.hasOwn(directions, clue?.dir)) return { ok: false, reason: 'invalid arrow direction at ' + cell };
    if (solution[r][c]) continue;
    if (count(solution, r, c, clue.dir) !== clue.val) return { ok: false, reason: 'wrong shaded count from ' + cell };
  }
  if (!connected(solution)) return { ok: false, reason: 'unshaded cells are empty or disconnected' };
  return { ok: true };
}

module.exports = {
  id: 'yajisankazusan', name: 'Yajisan-Kazusan', group: 'logic',
  siteSolver: 'solveYajisanKazusan', source: 'logic/js/62_yajisankazusan.js',
  rules: 'Shade cells so no two shaded cells share an edge and all unshaded cells are orthogonally connected. Each unshaded arrow counts all shaded cells in its direction up to the edge. Ignore shaded arrows.',
  rulesZh: '黑格不能共边，所有白格必须上下左右连通。白格中的箭头数字表示沿该方向直到边界的黑格总数，黑格中的提示无效。',
  notes: '1 is shaded and 0 is white. The site can discard valid branches when a yet-to-be-shaded clue points back at already assigned cells.',
  generate, solve, verify,
};
