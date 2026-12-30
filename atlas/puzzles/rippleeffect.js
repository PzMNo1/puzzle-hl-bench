'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 6, cols = 6;
  // Six vertical rooms. A cyclic Latin square gives every room and every
  // board row one copy of each value, satisfying the distance rule directly.
  const rooms = Array.from({ length: cols }, (_, c) => Array.from({ length: rows }, (_, r) => r * cols + c));
  const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => 1 + ((r + c) % rows)));
  const positions = rng.shuffle(Array.from({ length: rows * cols }, (_, i) => i));
  const clues = {};
  for (const p of positions.slice(0, 15)) clues[`${Math.floor(p / cols)},${p % cols}`] = solution[Math.floor(p / cols)][p % cols];
  return { instance: { rows, cols, rooms, clues }, solution };
}

function solve(instance) {
  const raw = site.solver('solveRippleEffect')(clone(instance));
  const solutions = raw && Array.isArray(raw.solutions) ? raw.solutions : [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'rippleeffect site solver timed out' : 'rippleeffect site solver found no solution');
  return solutions[0];
}

function verify(instance, solution) {
  const { rows, cols, rooms, clues } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!Array.isArray(rooms) || !rooms.length) return { ok: false, reason: 'rooms are missing' };
  if (!clues || typeof clues !== 'object' || Array.isArray(clues)) return { ok: false, reason: 'clues must be an object' };
  if (!Array.isArray(solution) || solution.length !== rows || solution.some(row => !Array.isArray(row) || row.length !== cols)) return { ok: false, reason: 'solution dimensions do not match the board' };
  const n = rows * cols, roomOf = new Int32Array(n).fill(-1);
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
  for (const [key, value] of Object.entries(clues)) {
    const match = /^(\d+),(\d+)$/.exec(key);
    if (!match || !Number.isInteger(value)) return { ok: false, reason: `malformed clue ${key}` };
    const r = Number(match[1]), c = Number(match[2]);
    if (r >= rows || c >= cols || value < 1 || value > rooms[roomOf[r * cols + c]].length) return { ok: false, reason: `clue ${key} is outside its room's value range` };
    if (solution[r][c] !== value) return { ok: false, reason: `clue at ${key} is violated` };
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const value = solution[r][c], roomSize = rooms[roomOf[r * cols + c]].length;
    if (!Number.isInteger(value) || value < 1 || value > roomSize) return { ok: false, reason: `cell ${r},${c} has a value outside 1..${roomSize}` };
  }
  for (let ri = 0; ri < rooms.length; ri++) {
    const values = rooms[ri].map(p => solution[Math.floor(p / cols)][p % cols]);
    if (new Set(values).size !== rooms[ri].length) return { ok: false, reason: `room ${ri} repeats a value` };
    for (let value = 1; value <= rooms[ri].length; value++) if (!values.includes(value)) return { ok: false, reason: `room ${ri} is missing value ${value}` };
  }
  for (let r = 0; r < rows; r++) for (let c1 = 0; c1 < cols; c1++) for (let c2 = c1 + 1; c2 < cols; c2++) {
    const a = solution[r][c1], b = solution[r][c2];
    if (a === b && c2 - c1 <= a) return { ok: false, reason: `value ${a} repeats too close in row ${r}` };
  }
  for (let c = 0; c < cols; c++) for (let r1 = 0; r1 < rows; r1++) for (let r2 = r1 + 1; r2 < rows; r2++) {
    const a = solution[r1][c], b = solution[r2][c];
    if (a === b && r2 - r1 <= a) return { ok: false, reason: `value ${a} repeats too close in column ${c}` };
  }
  return { ok: true };
}

module.exports = {
  id: 'rippleeffect', name: 'Ripple Effect', group: 'logic', siteSolver: 'solveRippleEffect', source: 'logic/js/46_rippleeffect.js',
  rules: 'Fill each room with the numbers from 1 to its size, using each once. In every row and column, two equal numbers must be separated by more cells than the number itself.',
  rulesZh: '每个房间须填入从 1 到房间格数的数字且各不重复。同一行或列中，相同数字之间的距离必须大于该数字。',
  generate, solve, verify,
};
