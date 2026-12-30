'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

// Start with a snake and repeatedly join an endpoint to another neighbor.
// Reversing the intervening prefix keeps a single path through every cell.
function makePath(rng, adjacent, cols) {
  let path = [];
  for (let r = 0; r < adjacent.length / cols; r++) {
    const row = Array.from({ length: cols }, (_, c) => r * cols + c);
    path.push(...(r % 2 ? row.reverse() : row));
  }
  for (let i = 0; i < path.length * 5; i++) {
    if (rng.bool()) path.reverse();
    const next = rng.pick(adjacent[path[0]].filter(cell => cell !== path[1]));
    const pivot = path.indexOf(next);
    path = path.slice(0, pivot).reverse().concat(path.slice(pivot));
  }
  return path;
}

// Merge small neighboring groups to obtain connected regions of varied shapes.
function makeRegions(rng, adjacent) {
  const regions = adjacent.map((_, i) => [i]);
  const target = rng.range(Math.floor(adjacent.length / 6), Math.floor(adjacent.length / 4));
  function smallest(groups) {
    const size = Math.min(...groups.map(group => group.length));
    return rng.pick(groups.filter(group => group.length === size));
  }
  while (regions.length > target) {
    const group = smallest(regions);
    regions.splice(regions.indexOf(group), 1);
    const neighbors = new Set(group.flatMap(cell => adjacent[cell]));
    const touching = regions.filter(other => other.some(cell => neighbors.has(cell)));
    smallest(touching).push(...group);
  }
  return regions;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(5, 6);
  const cols = rng.range(5, 6);
  const adjacent = Array.from({ length: rows * cols }, (_, i) => {
    const cells = [];
    if (i >= cols) cells.push(i - cols);
    if (i + cols < rows * cols) cells.push(i + cols);
    if (i % cols > 0) cells.push(i - 1);
    if (i % cols < cols - 1) cells.push(i + 1);
    return cells;
  });
  const path = makePath(rng, adjacent, cols);
  const regions = makeRegions(rng, adjacent);
  const regionOf = [];
  regions.forEach((cells, id) => cells.forEach(cell => { regionOf[cell] = id; }));

  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  const solution = grid.map(row => row.slice());
  const visits = regions.map(() => 0);
  // The site stores each arrow pointing back to the preceding cell.
  const arrows = { [-cols]: '^', [cols]: 'v', [-1]: '<', 1: '>' };
  for (const [i, cell] of path.entries()) {
    const r = Math.floor(cell / cols), c = cell % cols;
    if (i === 0) grid[r][c] = 'S';
    if (i === path.length - 1) grid[r][c] = 'G';
    const prev = path[i - 1];
    if (i === 0 || regionOf[cell] !== regionOf[prev]) visits[regionOf[cell]]++;
    solution[r][c] = i === 0 ? '.' : arrows[prev - cell];
  }
  for (const [id, cells] of regions.entries()) {
    const free = cells.filter(cell => cell !== path[0] && cell !== path.at(-1));
    if (!free.length) continue;
    const cell = rng.pick(free);
    grid[Math.floor(cell / cols)][cell % cols] = visits[id];
  }
  const edges = {};
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (r && regionOf[i] !== regionOf[i - cols]) edges[`h_${r}_${c}`] = true;
    if (c && regionOf[i] !== regionOf[i - 1]) edges[`v_${r}_${c}`] = true;
  }
  return { instance: { rows, cols, grid, edges }, solution };
}

function solve(instance) {
  const raw = site.solver('solveHaisu')(clone(instance));
  if (!raw.solutions?.length) {
    throw new Error('no solution found by solveHaisu' + (raw.timeout ? ' (timeout)' : ''));
  }
  return clone(raw.solutions[0]);
}

function verify(instance, solution) {
  const { rows, cols, grid, edges = {} } = instance || {};
  if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(cols) || cols < 1 ||
      !edges || typeof edges !== 'object' || Array.isArray(edges)) {
    return { ok: false, reason: 'invalid dimensions or edges' };
  }
  for (const board of [grid, solution]) {
    if (!Array.isArray(board) || board.length !== rows) return { ok: false, reason: 'wrong row count' };
    for (const row of board) {
      if (!Array.isArray(row) || row.length !== cols) return { ok: false, reason: 'wrong column count' };
    }
  }
  let starts = 0, goals = 0, r, c;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const clue = grid[y][x];
    if (clue === 'S') starts++;
    else if (clue === 'G') { goals++; r = y; c = x; }
    else if (clue !== null && (!Number.isInteger(clue) || clue < 1)) {
      return { ok: false, reason: 'invalid clue' };
    }
  }
  if (starts !== 1 || goals !== 1) return { ok: false, reason: 'expected one S and one G' };

  // Follow the arrows backwards. A full trace from G to S rules out cycles,
  // branches, extra endpoints and omitted cells.
  const order = Array.from({ length: rows }, () => Array(cols).fill(0));
  let step = rows * cols;
  for (;;) {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return { ok: false, reason: 'arrow off the board' };
    if (order[r][c]) return { ok: false, reason: 'cycle in path' };
    order[r][c] = step--;
    if (grid[r][c] === 'S') {
      if (solution[r][c] !== '.' || step !== 0) return { ok: false, reason: 'invalid start or incomplete path' };
      break;
    }
    switch (solution[r][c]) {
      case '^': r--; break;
      case 'v': r++; break;
      case '<': c--; break;
      case '>': c++; break;
      default: return { ok: false, reason: 'expected an arrow' };
    }
  }

  // Flood each region across unmarked edges. Each consecutive run of path
  // positions in that region contributes one visit, including the start.
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (seen[y][x]) continue;
    const cells = [[y, x]];
    seen[y][x] = true;
    const positions = new Set();
    function add(a, b, wall) {
      if (!wall && !seen[a][b]) { seen[a][b] = true; cells.push([a, b]); }
    }
    for (const [i, j] of cells) {
      positions.add(order[i][j]);
      if (i > 0) add(i - 1, j, edges[`h_${i}_${j}`]);
      if (i + 1 < rows) add(i + 1, j, edges[`h_${i + 1}_${j}`]);
      if (j > 0) add(i, j - 1, edges[`v_${i}_${j}`]);
      if (j + 1 < cols) add(i, j + 1, edges[`v_${i}_${j + 1}`]);
    }
    let count = 0;
    for (const pos of positions) if (!positions.has(pos - 1)) count++;
    for (const [i, j] of cells) {
      if (typeof grid[i][j] === 'number' && grid[i][j] !== count) {
        return { ok: false, reason: `region at ${i},${j} visited ${count} times instead of ${grid[i][j]}` };
      }
    }
  }
  return { ok: true };
}

module.exports = {
  id: 'haisu',
  name: 'Haisu',
  group: 'logic',
  siteSolver: 'solveHaisu',
  source: 'logic/js/20_haisu.js',
  notes: 'The start is a dot. Each other cell has an arrow pointing to the preceding cell on the path from S to G.',
  rules: 'Draw an orthogonal path from S to G that visits every cell exactly once. Each number gives the total visits to its region, counting each entry and the initial visit if S is inside.',
  rulesZh: '从 S 到 G 画一条沿上下左右移动的路径，每格恰好经过一次。数字表示路径进入所在区域的总次数，起点所在区域从一次算起。',
  generate,
  solve,
  verify,
};
