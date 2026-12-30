'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const TETROMINOES = [
  [[0,0],[0,1],[0,2],[0,3]], [[0,0],[0,1],[1,0],[1,1]], [[0,0],[0,1],[0,2],[1,1]],
  [[0,0],[1,0],[2,0],[2,1]], [[0,0],[0,1],[1,1],[1,2]],
];
const PENTOMINOES = [
  [[1,0],[1,1],[0,1],[0,2],[2,1]], [[0,0],[0,1],[0,2],[0,3],[0,4]], [[0,0],[1,0],[2,0],[3,0],[3,1]],
  [[0,0],[0,1],[1,0],[1,1],[0,2]], [[0,0],[0,1],[1,1],[1,2],[1,3]], [[0,0],[0,1],[0,2],[1,1],[2,1]],
  [[0,0],[0,2],[1,0],[1,1],[1,2]], [[0,0],[1,0],[2,0],[2,1],[2,2]], [[0,0],[1,0],[1,1],[2,1],[2,2]],
  [[1,0],[0,1],[1,1],[2,1],[1,2]], [[0,0],[1,0],[2,0],[3,0],[1,1]], [[0,0],[0,1],[1,1],[2,1],[2,2]],
];

function normalize(points) {
  const mr = Math.min(...points.map(p => p[0])), mc = Math.min(...points.map(p => p[1]));
  return points.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
function variants(points) {
  const out = new Set(); let cur = points;
  for (let i = 0; i < 4; i++) {
    for (const p of [cur, cur.map(([r, c]) => [r, -c])]) out.add(JSON.stringify(normalize(p)));
    cur = cur.map(([r, c]) => [c, -r]);
  }
  return out;
}

function generate(seed) {
  const rng = makeRng(seed), rows = 8, cols = 8, shapeSet = 'Tetrominoes';
  const solution = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const placements = [
    [[0,0],[0,1],[0,2],[0,3]],
    [[2,0],[2,1],[3,0],[3,1]],
    [[0,5],[0,6],[0,7],[1,6]],
    [[5,0],[6,0],[7,0],[7,1]],
    [[5,5],[5,6],[6,6],[6,7]],
  ];
  placements.forEach((cells, id) => cells.forEach(([r, c]) => { solution[r][c] = id; }));
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (solution[r][c] >= 0) grid[r][c] = 1;
  const empty = rng.shuffle(Array.from({ length: rows * cols }, (_, p) => p).filter(p => solution[Math.floor(p / cols)][p % cols] < 0));
  for (const p of empty.slice(0, 7)) grid[Math.floor(p / cols)][p % cols] = 2;
  return { instance: { rows, cols, grid, shapeSet }, solution };
}

function solve(instance) {
  const raw = site.solver('solveStatuePark')(clone(instance));
  const solutions = raw && Array.isArray(raw.solutions) ? raw.solutions : [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'statuepark site solver timed out' : 'statuepark site solver found no solution');
  return solutions[0];
}

function verify(instance, solution) {
  const { rows, cols, grid, shapeSet } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!Array.isArray(grid) || grid.length !== rows || grid.some(row => !Array.isArray(row) || row.length !== cols)) return { ok: false, reason: 'clue grid has the wrong dimensions' };
  if (!Array.isArray(solution) || solution.length !== rows || solution.some(row => !Array.isArray(row) || row.length !== cols)) return { ok: false, reason: 'solution dimensions do not match the board' };
  const bases = shapeSet === 'Tetrominoes' ? TETROMINOES : shapeSet === 'Pentominoes' ? PENTOMINOES : null;
  if (!bases) return { ok: false, reason: 'unknown shape set' };
  const size = bases[0].length, pieceCells = bases.map(() => []), empty = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const clue = grid[r][c], id = solution[r][c];
    if (clue !== 0 && clue !== 1 && clue !== 2) return { ok: false, reason: `invalid clue at ${r},${c}` };
    if (!Number.isInteger(id) || id < -1 || id >= bases.length) return { ok: false, reason: `invalid piece label at ${r},${c}` };
    if (clue === 1 && id < 0) return { ok: false, reason: `black clue at ${r},${c} is uncovered` };
    if (clue === 2 && id >= 0) return { ok: false, reason: `white clue at ${r},${c} is covered` };
    if (id < 0) empty.push(r * cols + c); else pieceCells[id].push([r, c]);
  }
  for (let id = 0; id < bases.length; id++) {
    const cells = pieceCells[id];
    if (cells.length !== size) return { ok: false, reason: `piece ${id} has ${cells.length} cells, expected ${size}` };
    const normalized = JSON.stringify(normalize(cells));
    if (!variants(bases[id]).has(normalized)) return { ok: false, reason: `piece ${id} does not match its shape` };
  }
  const occupied = new Map();
  for (let id = 0; id < pieceCells.length; id++) for (const [r, c] of pieceCells[id]) occupied.set(r * cols + c, id);
  for (let p = 0; p < rows * cols; p++) {
    const id = occupied.get(p);
    if (id === undefined) continue;
    const r = Math.floor(p / cols), c = p % cols;
    for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const other = occupied.get(nr * cols + nc);
      if (other !== undefined && other !== id) return { ok: false, reason: `pieces ${id} and ${other} touch orthogonally` };
    }
  }
  if (empty.length) {
    const emptySet = new Set(empty), seen = new Set([empty[0]]), stack = [empty[0]];
    while (stack.length) {
      const p = stack.pop(), r = Math.floor(p / cols), c = p % cols;
      for (const q of [r ? p - cols : -1, r + 1 < rows ? p + cols : -1, c ? p - 1 : -1, c + 1 < cols ? p + 1 : -1]) if (emptySet.has(q) && !seen.has(q)) { seen.add(q); stack.push(q); }
    }
    if (seen.size !== empty.length) return { ok: false, reason: 'unoccupied cells are disconnected' };
  }
  return { ok: true };
}

module.exports = {
  id: 'statuepark', name: 'Statue Park', group: 'logic', siteSolver: 'solveStatuePark', source: 'logic/js/54_statuepark.js',
  rules: 'Place every piece from the selected shape set once. Pieces may not overlap or touch orthogonally, all black clues must be covered, white clues must remain empty, and the remaining empty cells form one connected area.',
  rulesZh: '所选形状集中的每块拼片各放置一次。拼片不能重叠或边相邻，黑色提示格必须覆盖，白色提示格必须留空，剩余空格须连通。',
  generate, solve, verify,
};
