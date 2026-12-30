'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const MASKS = new Set([3, 5, 6, 9, 10, 12]);
const DIRS = [
  [-1, 0, 1, 4], [0, 1, 2, 8], [1, 0, 4, 1], [0, -1, 8, 2],
];

function makePerimeter(rows, cols) {
  const out = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ m: 0, l: 0 })));
  const path = [];
  for (let c = 0; c < cols; c++) path.push([0, c]);
  for (let r = 1; r < rows; r++) path.push([r, cols - 1]);
  for (let c = cols - 2; c >= 0; c--) path.push([rows - 1, c]);
  for (let r = rows - 2; r > 0; r--) path.push([r, 0]);
  const bits = new Map([['-1,0', 1], ['0,1', 2], ['1,0', 4], ['0,-1', 8]]);
  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i], [nr, nc] = path[(i + 1) % path.length];
    const key = `${nr - r},${nc - c}`;
    const reverse = `${r - nr},${c - nc}`;
    out[r][c].m |= bits.get(key);
    out[nr][nc].m |= bits.get(reverse);
    out[r][c].l = 1;
  }
  return out;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 4, cols = 4;
  const rooms = [
    [0, 1, 4, 5, 8, 9, 12, 13],
    [2, 3, 6, 7, 10, 11, 14, 15],
  ];
  const clueCells = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [1, 3], [2, 0], [2, 3], [3, 0], [3, 1], [3, 2], [3, 3]];
  const [cr, cc] = rng.pick(clueCells);
  const instance = { rows, cols, clues: { [`${cr},${cc}`]: 6 }, rooms };
  const solution = makePerimeter(rows, cols);
  return { instance, solution };
}

function solve(instance) {
  const raw = site.solver('solveOnsen')(clone(instance));
  const solutions = raw && Array.isArray(raw.solutions) ? raw.solutions : [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'onsen site solver timed out' : 'onsen site solver found no solution');
  return solutions[0];
}

function verify(instance, solution) {
  const { rows, cols, rooms, clues } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!Array.isArray(rooms) || !rooms.length) return { ok: false, reason: 'rooms are missing' };
  if (!clues || typeof clues !== 'object' || Array.isArray(clues) || !Object.keys(clues).length) return { ok: false, reason: 'at least one loop clue is required' };
  if (!Array.isArray(solution) || solution.length !== rows || solution.some(row => !Array.isArray(row) || row.length !== cols)) return { ok: false, reason: 'solution dimensions do not match the board' };

  const n = rows * cols;
  const roomOf = new Int32Array(n).fill(-1);
  for (let ri = 0; ri < rooms.length; ri++) {
    if (!Array.isArray(rooms[ri]) || !rooms[ri].length) return { ok: false, reason: `room ${ri} is empty or malformed` };
    for (const p of rooms[ri]) {
      if (!Number.isInteger(p) || p < 0 || p >= n || roomOf[p] !== -1) return { ok: false, reason: `room partition is invalid at cell ${p}` };
      roomOf[p] = ri;
    }
  }
  if (roomOf.some(ri => ri < 0)) return { ok: false, reason: 'rooms do not cover every cell' };
  for (let ri = 0; ri < rooms.length; ri++) {
    const members = new Set(rooms[ri]), first = rooms[ri][0], seen = new Set([first]), stack = [first];
    while (stack.length) {
      const p = stack.pop(), r = Math.floor(p / cols), c = p % cols;
      for (const q of [r ? p - cols : -1, r + 1 < rows ? p + cols : -1, c ? p - 1 : -1, c + 1 < cols ? p + 1 : -1]) if (members.has(q) && !seen.has(q)) { seen.add(q); stack.push(q); }
    }
    if (seen.size !== members.size) return { ok: false, reason: `room ${ri} is disconnected` };
  }

  const clueEntries = Object.entries(clues);
  const clueAt = new Map();
  clueEntries.forEach(([key, value], i) => {
    const match = /^(\d+),(\d+)$/.exec(key);
    if (!match || !Number.isInteger(value) || value <= 0) return;
    const r = Number(match[1]), c = Number(match[2]);
    if (r >= rows || c >= cols) return;
    clueAt.set(r * cols + c, { id: i + 1, value });
  });
  if (clueAt.size !== clueEntries.length) return { ok: false, reason: 'clue coordinates or values are invalid' };

  const masks = new Int8Array(n), labels = new Int32Array(n);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = r * cols + c, cell = solution[r][c];
    if (!cell || !Number.isInteger(cell.m) || !Number.isInteger(cell.l)) return { ok: false, reason: `cell ${r},${c} must have integer m and l fields` };
    if (cell.m !== 0 && !MASKS.has(cell.m)) return { ok: false, reason: `cell ${r},${c} has an invalid edge mask` };
    if (cell.m === 0) {
      if (cell.l !== 0) return { ok: false, reason: `non-loop cell ${r},${c} has a loop label` };
    } else if (cell.l < 1 || cell.l > clueEntries.length) return { ok: false, reason: `loop cell ${r},${c} has an invalid label` };
    if (clueAt.has(p) && (cell.m === 0 || cell.l !== clueAt.get(p).id)) return { ok: false, reason: `clue at ${r},${c} is not on its numbered loop` };
    masks[p] = cell.m;
    labels[p] = cell.l;
  }

  const byId = Array.from({ length: clueEntries.length + 1 }, () => []);
  for (let p = 0; p < n; p++) if (labels[p]) byId[labels[p]].push(p);
  for (let id = 1; id <= clueEntries.length; id++) {
    const cells = byId[id];
    if (!cells.length) return { ok: false, reason: `loop ${id} is missing` };
    for (const p of cells) {
      const r = Math.floor(p / cols), c = p % cols, m = masks[p];
      let degree = 0;
      for (const [dr, dc, bit, opposite] of DIRS) {
        if (!(m & bit)) continue;
        degree++;
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return { ok: false, reason: `loop ${id} leaves the board` };
        const q = nr * cols + nc;
        if (!(masks[q] & opposite) || labels[q] !== id) return { ok: false, reason: `loop ${id} has a broken edge` };
      }
      if (degree !== 2) return { ok: false, reason: `loop ${id} has a cell without degree two` };
    }
    const seen = new Set([cells[0]]), stack = [cells[0]];
    while (stack.length) {
      const p = stack.pop(), r = Math.floor(p / cols), c = p % cols;
      for (const [dr, dc, bit] of DIRS) if (masks[p] & bit) {
        const q = (r + dr) * cols + c + dc;
        if (!seen.has(q)) { seen.add(q); stack.push(q); }
      }
    }
    if (seen.size !== cells.length) return { ok: false, reason: `loop ${id} is disconnected or contains multiple cycles` };
  }

  const clueValues = clueEntries.map(([, value]) => value);
  for (let ri = 0; ri < rooms.length; ri++) {
    for (let id = 1; id <= clueEntries.length; id++) {
      const cells = rooms[ri].filter(p => labels[p] === id);
      if (!cells.length) return { ok: false, reason: `loop ${id} misses room ${ri}` };
      if (cells.length !== clueValues[id - 1]) return { ok: false, reason: `loop ${id} has ${cells.length} cells in room ${ri}, expected ${clueValues[id - 1]}` };
      const inRoom = new Set(cells), seen = new Set([cells[0]]), stack = [cells[0]];
      while (stack.length) {
        const p = stack.pop(), r = Math.floor(p / cols), c = p % cols;
        for (const [dr, dc, bit] of DIRS) if (masks[p] & bit) {
          const q = (r + dr) * cols + c + dc;
          if (inRoom.has(q) && !seen.has(q)) { seen.add(q); stack.push(q); }
        }
      }
      if (seen.size !== cells.length) return { ok: false, reason: `loop ${id} re-enters room ${ri}` };
    }
  }
  return { ok: true };
}

module.exports = {
  id: 'onsen', name: 'Onsen', group: 'logic', siteSolver: 'solveOnsen', source: 'logic/js/45_onsen.js',
  rules: 'Draw one closed loop for each numbered clue. Every room must be visited by every loop, and each loop must pass through the clue number of cells in each room without re-entering a room.',
  rulesZh: '每个数字对应一条闭合回路。每条回路都必须经过每个房间，并在每个房间内经过与数字相同数量的格子，且不能重新进入同一房间。',
  generate, solve, verify,
};
