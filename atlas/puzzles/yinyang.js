'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

// During generation zeros can still join components. On a finished board
// the same flood fill can only traverse cells of the requested color.
function connected(grid, color) {
  const n = grid.length;
  const start = grid.findIndex(row => row.includes(color));
  if (start < 0) return false;
  const stack = [[start, grid[start].indexOf(color)]];
  const seen = new Set();
  while (stack.length) {
    const [r, c] = stack.pop();
    const i = r * n + c;
    if (seen.has(i) || (grid[r][c] && grid[r][c] !== color)) continue;
    seen.add(i);
    if (r > 0) stack.push([r - 1, c]);
    if (c > 0) stack.push([r, c - 1]);
    if (r + 1 < n) stack.push([r + 1, c]);
    if (c + 1 < n) stack.push([r, c + 1]);
  }
  return grid.every((row, r) => row.every((v, c) => v !== color || seen.has(r * n + c)));
}

function generate(seed) {
  const rng = makeRng(seed);
  const size = 6;
  const solution = Array.from({ length: size }, () => Array(size).fill(0));
  // These three top-edge splits all admit connected 6x6 completions.
  const split = rng.pick([1, 3, 5]), first = rng.pick([1, 2]);
  solution[0] = solution[0].map((_, c) => c < split ? first : 3 - first);
  function fill(i) {
    if (i === size * size) return true;
    const r = Math.floor(i / size), c = i % size;
    for (const v of rng.bool() ? [1, 2] : [2, 1]) {
      // Exclude solid squares and checkerboards. At a checkerboard the
      // two diagonal pairs could never both reconnect without crossing.
      if (c && solution[r - 1][c - 1] === v && solution[r - 1][c] === solution[r][c - 1]) continue;
      solution[r][c] = v;
      // Keep paths open for both colors through the remaining rows.
      if ((c !== size - 1 || (connected(solution, 1) && connected(solution, 2))) && fill(i + 1)) return true;
      solution[r][c] = 0;
    }
    return false;
  }
  if (!fill(size)) throw new Error('could not construct a Yin Yang board');
  if (rng.bool()) solution.reverse();
  if (rng.bool()) {
    for (let r = 1; r < size; r++) for (let c = 0; c < r; c++) {
      [solution[r][c], solution[c][r]] = [solution[c][r], solution[r][c]];
    }
  }

  const grid = solution.map(row => row.map(() => 0));
  let remaining = rng.range(15, 17);
  for (const i of rng.shuffle(Array.from({ length: size * size }, (_, j) => j))) {
    const r = Math.floor(i / size), c = i % size, v = solution[r][c];
    // The site checks a 2x2 only when assigning a bottom cell. Leave at
    // least one free whenever the two bottom cells have the same color.
    if (r && (grid[r][c - 1] === v || grid[r][c + 1] === v)) continue;
    grid[r][c] = v;
    if (--remaining === 0) break;
  }
  return { instance: { size, grid }, solution };
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveYinYang')(clone(instance));
  // External instances may have adjacent fixed bottom cells.
  const result = solutions.find(grid => verify(instance, grid).ok);
  if (!result) throw new Error(timeout ? 'Yin Yang site solver timed out' : 'Yin Yang site solver found no valid solution');
  return clone(result);
}

function verify({ size, grid }, solution) {
  if (!Array.isArray(solution) || solution.length !== size) return { ok: false, reason: 'wrong row count' };
  for (let r = 0; r < size; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== size) return { ok: false, reason: `wrong length for row ${r}` };
    for (let c = 0; c < size; c++) {
      const v = solution[r][c];
      if (v !== 1 && v !== 2) return { ok: false, reason: `invalid color at ${r},${c}` };
      if (grid[r][c] !== 0 && grid[r][c] !== v) return { ok: false, reason: `changed clue at ${r},${c}` };
      if (r && c && solution[r - 1][c] === v && solution[r][c - 1] === v && solution[r - 1][c - 1] === v) {
        return { ok: false, reason: `monochrome 2x2 ending at ${r},${c}` };
      }
    }
  }
  for (const color of [1, 2]) {
    if (!connected(solution, color)) return { ok: false, reason: `color ${color} is missing or disconnected` };
  }
  return { ok: true };
}

module.exports = {
  id: 'yinyang', name: 'Yin Yang', group: 'logic',
  siteSolver: 'solveYinYang', source: 'logic/js/63_yinyang.js',
  rules: 'Fill each empty cell with black or white, preserving the given colors. Each color must form one orthogonally connected region, and no 2×2 square may be all one color.',
  rulesZh: '保留已知颜色，将空格填成黑色或白色。两种颜色各自必须上下左右连通，且不能出现同色的 2×2 方块。',
  notes: 'The grid uses 1 for white, 2 for black and 0 for blanks. The site can miss monochrome squares over two fixed cells, so generated clues avoid such pairs and returned boards are checked.',
  generate, solve, verify,
};
