'use strict';

// Shimaguni: shade cells in each room so shaded cells are connected, no
// shaded cells touch across room borders, and neighboring rooms have distinct
// shaded-cell counts.

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 8, cols = 8;
  const rooms = [], clues = {}, solution = Array.from({ length: rows }, () => Array(cols).fill(0));
  const counts = rng.shuffle([1, 2, 3, 4]);
  const shapes = [
    [[1, 1]],
    [[1, 1], [1, 2]],
    [[1, 1], [1, 2], [2, 1]],
    [[1, 1], [1, 2], [2, 1], [2, 2]],
  ];

  let roomId = 0;
  for (let blockR = 0; blockR < 2; blockR++) for (let blockC = 0; blockC < 2; blockC++) {
    const top = blockR * 4, left = blockC * 4;
    const room = [];
    for (let r = top; r < top + 4; r++) for (let c = left; c < left + 4; c++) room.push(r * cols + c);
    rooms.push(room);
    const count = counts[roomId];
    // Keep the shape connected while using only the 2×2 interior of each room.
    const ordered = shapes[count - 1];
    for (const [dr, dc] of ordered) solution[top + dr][left + dc] = 1;
    clues[`${top + 1},${left + 1}`] = count;
    roomId++;
  }
  return { instance: { rows, cols, rooms, clues }, solution };
}

function solve(instance) {
  const raw = site.solver('solveShimaguni')({
    rows: instance.rows,
    cols: instance.cols,
    rooms: clone(instance.rooms),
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
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: 'solution has wrong column count' };
    for (let c = 0; c < cols; c++) if (solution[r][c] !== 0 && solution[r][c] !== 1) {
      return { ok: false, reason: `cell ${r},${c} is not 0/1` };
    }
  }

  const rooms = instance.rooms;
  if (!Array.isArray(rooms) || !rooms.length) return { ok: false, reason: 'instance has no rooms' };
  const roomOf = Array(rows * cols).fill(-1);
  for (let ri = 0; ri < rooms.length; ri++) {
    const room = rooms[ri];
    if (!Array.isArray(room) || !room.length) return { ok: false, reason: `room ${ri} is empty` };
    for (const p of room) {
      if (!Number.isInteger(p) || p < 0 || p >= rows * cols || roomOf[p] !== -1) {
        return { ok: false, reason: `invalid or duplicate cell in room ${ri}` };
      }
      roomOf[p] = ri;
    }
  }
  if (roomOf.some((ri) => ri < 0)) return { ok: false, reason: 'rooms do not cover the board' };

  // A room is a connected part of the board even before shading is considered.
  for (let ri = 0; ri < rooms.length; ri++) {
    const start = rooms[ri][0], seen = new Set([start]), queue = [start];
    while (queue.length) {
      const p = queue.pop(), r = Math.floor(p / cols), c = p % cols;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const np = nr * cols + nc;
        if (roomOf[np] === ri && !seen.has(np)) { seen.add(np); queue.push(np); }
      }
    }
    if (seen.size !== rooms[ri].length) return { ok: false, reason: `room ${ri} is disconnected` };
  }

  const counts = Array(rooms.length).fill(0);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (solution[r][c] !== 1) continue;
    const p = r * cols + c, ri = roomOf[p];
    counts[ri]++;
    for (const [dr, dc] of [[1, 0], [0, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr < rows && nc < cols && solution[nr][nc] === 1 && roomOf[nr * cols + nc] !== ri) {
        return { ok: false, reason: 'shaded cells touch across a room border' };
      }
    }
  }
  for (let ri = 0; ri < rooms.length; ri++) {
    if (counts[ri] === 0) return { ok: false, reason: `room ${ri} has no shaded cells` };
    const shaded = rooms[ri].filter((p) => solution[Math.floor(p / cols)][p % cols] === 1);
    const seen = new Set([shaded[0]]), queue = [shaded[0]];
    while (queue.length) {
      const p = queue.pop(), r = Math.floor(p / cols), c = p % cols;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const np = nr * cols + nc;
        if (roomOf[np] === ri && solution[nr][nc] === 1 && !seen.has(np)) { seen.add(np); queue.push(np); }
      }
    }
    if (seen.size !== shaded.length) return { ok: false, reason: `shaded cells in room ${ri} are disconnected` };
  }

  const adjacent = new Set();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = r * cols + c, ri = roomOf[p];
    for (const [dr, dc] of [[1, 0], [0, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= rows || nc >= cols) continue;
      const rj = roomOf[nr * cols + nc];
      if (ri !== rj) adjacent.add(ri < rj ? `${ri},${rj}` : `${rj},${ri}`);
    }
  }
  for (const pair of adjacent) {
    const [a, b] = pair.split(',').map(Number);
    if (counts[a] === counts[b]) return { ok: false, reason: `adjacent rooms ${a} and ${b} have equal shaded counts` };
  }

  const clues = instance.clues || {};
  const clueRooms = new Set();
  for (const [key, count] of Object.entries(clues)) {
    const match = /^(\d+),(\d+)$/.exec(key);
    if (!match || !Number.isInteger(count) || count < 1) return { ok: false, reason: `invalid clue ${key}` };
    const r = Number(match[1]), c = Number(match[2]);
    if (r >= rows || c >= cols) return { ok: false, reason: `clue ${key} is outside the board` };
    const ri = roomOf[r * cols + c];
    if (clueRooms.has(ri)) return { ok: false, reason: `room ${ri} contains multiple clues` };
    clueRooms.add(ri);
    if (counts[ri] !== count) return { ok: false, reason: `clue at ${key} is violated` };
  }
  return { ok: true };
}

module.exports = {
  id: 'shimaguni',
  name: 'Shimaguni',
  group: 'logic',
  siteSolver: 'solveShimaguni',
  source: 'logic/js/49_shimaguni.js',
  rules: 'Shade at least one cell in every room so the shaded cells in each room are orthogonally connected. Shaded cells cannot touch across room borders, and adjacent rooms must have different shaded-cell counts.',
  rulesZh: '每个区域至少涂黑一格，且区域内黑格正交连通。不同区域的黑格不能跨边界相邻，相邻区域的黑格数量必须不同。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
};
