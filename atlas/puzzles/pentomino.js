'use strict';

// Pentomino tiling: cover the site's 6x10 board with the twelve standard
// pentominoes (F I L P N T U V W X Y Z), allowing rotations and reflections.
// An instance may come with some pieces already placed (fixed); the solution
// must complete the tiling.

const { makeRng } = require('../lib/rng');

const ROWS = 6;
const COLS = 10;
const CELL_COUNT = ROWS * COLS;
const PIECE_ORDER = ['F', 'I', 'L', 'P', 'N', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
const BASE_SHAPES = {
  F: [[1, 0], [0, 1], [1, 1], [1, 2], [2, 2]],
  I: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
  L: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
  P: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  N: [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3]],
  T: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]],
  U: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
  V: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
  W: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]],
  X: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
  Y: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 1]],
  Z: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
};

function normalizeShape(shape) {
  const minX = Math.min(...shape.map((p) => p[0]));
  const minY = Math.min(...shape.map((p) => p[1]));
  return shape.map((p) => [p[0] - minX, p[1] - minY]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
function shapeKey(shape) {
  return normalizeShape(shape).map((p) => `${p[0]},${p[1]}`).join('|');
}
function rotateShape(shape) { return normalizeShape(shape.map((p) => [p[1], -p[0]])); }
function flipShape(shape) { return normalizeShape(shape.map((p) => [-p[0], p[1]])); }
function buildVariants(base) {
  const out = [];
  const seen = new Set();
  [base, flipShape(base)].forEach((seed) => {
    let cur = normalizeShape(seed);
    for (let i = 0; i < 4; i++) {
      const key = shapeKey(cur);
      if (!seen.has(key)) { seen.add(key); out.push(normalizeShape(cur)); }
      cur = rotateShape(cur);
    }
  });
  return out;
}
const VARIANTS = Object.fromEntries(PIECE_ORDER.map((id) => [id, buildVariants(BASE_SHAPES[id])]));
const ALL_PLACEMENTS = {};
for (const id of PIECE_ORDER) {
  const list = [];
  VARIANTS[id].forEach((shape, variant) => {
    const w = Math.max(...shape.map((p) => p[0])) + 1;
    const h = Math.max(...shape.map((p) => p[1])) + 1;
    for (let row = 0; row <= ROWS - h; row++) {
      for (let col = 0; col <= COLS - w; col++) {
        const cells = shape.map((p) => (row + p[1]) * COLS + (col + p[0]));
        list.push({ pieceId: id, variant, row, col, cells });
      }
    }
  });
  ALL_PLACEMENTS[id] = list;
}

// Flat index for fast exact-cover search. Each placement gets a 60-bit mask.
const ALL_PLACEMENTS_FLAT = [];
const PLACEMENTS_BY_CELL = Array.from({ length: CELL_COUNT }, () => []);
for (const id of PIECE_ORDER) {
  for (const pl of ALL_PLACEMENTS[id]) {
    let mask = 0n;
    for (const c of pl.cells) mask |= 1n << BigInt(c);
    pl.mask = mask;
    ALL_PLACEMENTS_FLAT.push(pl);
    for (const c of pl.cells) PLACEMENTS_BY_CELL[c].push(pl);
  }
}

function cellsFor(id, variant, row, col) {
  const shape = VARIANTS[id] && VARIANTS[id][variant];
  if (!shape) return null;
  if (row < 0 || col < 0) return null;
  const cells = [];
  for (const p of shape) {
    const r = row + p[1], c = col + p[0];
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
    cells.push(r * COLS + c);
  }
  return cells;
}

function placementOk(pl) {
  if (!pl || !PIECE_ORDER.includes(pl.pieceId)) return null;
  const cells = cellsFor(pl.pieceId, pl.variant, pl.row, pl.col);
  if (!cells) return null;
  if (!Array.isArray(pl.cells) || pl.cells.length !== 5) return null;
  if (cells.slice().sort((a, b) => a - b).join(',') !== pl.cells.slice().sort((a, b) => a - b).join(',')) return null;
  return cells;
}

// Exact-cover search: always branch on the first empty cell. This is much
// faster on a 6x10 board than recomputing a global MRV over both cells and
// pieces at every node. The candidate order (piece then variant then position)
// is deterministic; a solution is a complete set of twelve placements with no
// overlap and no uncovered cell.
function exactCover(fixedPlacements, deadlineMs = 7000) {
  const board = new Array(CELL_COUNT).fill('');
  const remaining = new Set(PIECE_ORDER);
  let occupied = 0n;
  for (const pl of fixedPlacements) {
    const cells = placementOk(pl);
    if (!cells || !remaining.has(pl.pieceId)) return null;
    for (const c of cells) {
      if (board[c]) return null;
      board[c] = pl.pieceId;
      occupied |= 1n << BigInt(c);
    }
    remaining.delete(pl.pieceId);
  }
  const chosen = [];
  const deadline = Date.now() + deadlineMs;
  const FULL = (1n << BigInt(CELL_COUNT)) - 1n;
  let nodes = 0;

  function dfs(rem, occ) {
    nodes++;
    if ((nodes & 1023) === 0 && Date.now() > deadline) return false;
    if (rem.size === 0) return occ === FULL;
    let cell = 0;
    while (cell < CELL_COUNT && (occ & (1n << BigInt(cell)))) cell++;
    if (cell >= CELL_COUNT) return false;
    const list = PLACEMENTS_BY_CELL[cell];
    for (let k = 0; k < list.length; k++) {
      const pl = list[k];
      if (!rem.has(pl.pieceId)) continue;
      if ((pl.mask & occ) !== 0n) continue;
      rem.delete(pl.pieceId);
      chosen.push(pl);
      if (dfs(rem, occ | pl.mask)) return true;
      chosen.pop();
      rem.add(pl.pieceId);
    }
    return false;
  }

  if (!dfs(remaining, occupied)) return null;
  return fixedPlacements.concat(chosen);
}

// Build a handful of full 6x10 tilings once, then derive variation from board
// symmetries and from the subset of pieces exposed as fixed clues. The first
// deterministic exact-cover search is the base; horizontal mirror, vertical
// mirror and 180-degree rotation give three more legal tilings.
const PLACEMENT_BY_CELLS = {};
for (const id of PIECE_ORDER) {
  const map = new Map();
  for (const pl of ALL_PLACEMENTS[id]) {
    map.set(pl.cells.slice().sort((a, b) => a - b).join(','), pl);
  }
  PLACEMENT_BY_CELLS[id] = map;
}
let TEMPLATE_TILINGS = null;
function transformCells(cells, kind) {
  return cells.map((cell) => {
    let r = Math.floor(cell / COLS), c = cell % COLS;
    if (kind === 'h') c = COLS - 1 - c;
    else if (kind === 'v') r = ROWS - 1 - r;
    else if (kind === 'r180') { r = ROWS - 1 - r; c = COLS - 1 - c; }
    return r * COLS + c;
  }).sort((a, b) => a - b);
}
function getTemplateTilings() {
  if (TEMPLATE_TILINGS) return TEMPLATE_TILINGS;
  const base = exactCover([], 15000);
  if (!base) throw new Error('pentomino module could not construct a base 6x10 tiling');
  const tilings = [];
  for (const kind of ['id', 'h', 'v', 'r180']) {
    const mapped = [];
    let ok = true;
    for (const pl of base) {
      const cells = transformCells(pl.cells, kind).join(',');
      const found = PLACEMENT_BY_CELLS[pl.pieceId].get(cells);
      if (!found) { ok = false; break; }
      mapped.push({ pieceId: found.pieceId, variant: found.variant, row: found.row, col: found.col, cells: found.cells.slice() });
    }
    if (ok) tilings.push(mapped);
  }
  TEMPLATE_TILINGS = tilings;
  return tilings;
}

function generate(seed) {
  const rng = makeRng(seed);
  const tilings = getTemplateTilings();
  const full = rng.pick(tilings);
  const fixed = [];
  const fixedCount = rng.range(2, 5);
  for (const pl of rng.shuffle(full).slice(0, fixedCount)) {
    fixed.push({ pieceId: pl.pieceId, variant: pl.variant, row: pl.row, col: pl.col, cells: pl.cells.slice() });
  }
  return {
    instance: { rows: ROWS, cols: COLS, fixed },
    solution: full.map((pl) => ({ pieceId: pl.pieceId, variant: pl.variant, row: pl.row, col: pl.col, cells: pl.cells.slice() })),
  };
}

function solve(instance) {
  const fixed = (instance.fixed || []).map((pl) => ({ ...pl, cells: pl.cells.slice() }));
  const full = exactCover(fixed, 7000);
  if (!full) throw new Error('pentomino exact cover failed or timed out');
  return full.map((pl) => ({ pieceId: pl.pieceId, variant: pl.variant, row: pl.row, col: pl.col, cells: pl.cells.slice() }));
}

function verify(instance, solution) {
  const rows = instance.rows, cols = instance.cols;
  if (rows !== ROWS || cols !== COLS) return { ok: false, reason: 'this benchmark uses the site 6x10 board' };
  if (!Array.isArray(solution)) return { ok: false, reason: 'solution must be an array of placements' };
  const seenPieces = new Set();
  const board = new Array(CELL_COUNT).fill('');
  for (const pl of solution) {
    const cells = placementOk(pl);
    if (!cells) return { ok: false, reason: `invalid placement ${JSON.stringify(pl && { pieceId: pl.pieceId, variant: pl.variant, row: pl.row, col: pl.col })}` };
    if (seenPieces.has(pl.pieceId)) return { ok: false, reason: `piece ${pl.pieceId} placed twice` };
    seenPieces.add(pl.pieceId);
    for (const c of cells) {
      if (board[c]) return { ok: false, reason: `cell ${c} covered twice` };
      board[c] = pl.pieceId;
    }
  }
  if (seenPieces.size !== PIECE_ORDER.length) return { ok: false, reason: 'not all 12 pentominoes are placed' };
  if (board.some((v) => !v)) return { ok: false, reason: 'some board cells are empty' };
  for (const fixed of (instance.fixed || [])) {
    const match = solution.find((pl) => pl.pieceId === fixed.pieceId);
    if (!match || match.variant !== fixed.variant || match.row !== fixed.row || match.col !== fixed.col) {
      return { ok: false, reason: `fixed piece ${fixed.pieceId} was moved` };
    }
  }
  return { ok: true };
}

module.exports = {
  id: 'pentomino',
  name: 'Pentomino',
  group: 'space',
  siteSolver: null,
  source: 'spacepuzzle/Pentomino/Pentomino.js',
  rules: 'Cover a 6x10 board with the twelve standard pentominoes (rotations and reflections allowed). Some pieces may already be fixed; complete the tiling without moving them.',
  rulesZh: '五连方：用 12 块标准五连方（可旋转、镜像）恰好铺满 6×10 棋盘。题目可能已固定部分拼块，解法不能移动它们。',
  generate,
  solve,
  verify,
  timeoutMs: 12000,
  notes: 'The site solver is an exact-cover search over the same 6x10 board and piece set; this module reimplements the piece variants/placements and the search so it can be run headlessly and give arbitrary fixed-piece instances. BUG FOUND in the main site: its N and Z base shapes are copies of the W pentomino (N, W and Z have identical variant sets), so the site has 10 distinct pieces and no 6x10 tiling exists. This module uses the standard N and Z pentominoes; the main site file was not modified.',
};
