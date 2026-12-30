'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  // The site checks movement only after enumerating a full board. Keep the
  // area near the UI's 4x4 example so even exhaustive searches finish quickly.
  const [rows, cols] = rng.pick([[4, 4], [4, 5], [5, 4]]);
  const placements = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) for (const length of [2, 3]) {
      if (r + dr * (length - 1) >= rows || c + dc * (length - 1) >= cols) continue;
      const cells = Array.from({ length }, (_, i) => [r + dr * i, c + dc * i]);
      placements.push({ r, c, dr, dc, cells });
    }
  }
  for (let attempt = 0; attempt < 50; attempt++) {
    const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
    const vehicles = [];
    const count = rng.range(4, rows + cols - 3);
    for (const vehicle of rng.shuffle(placements)) {
      if (vehicle.cells.some(([r, c]) => solution[r][c])) continue;
      vehicles.push(vehicle);
      for (const [r, c] of vehicle.cells) solution[r][c] = vehicles.length;
      if (vehicles.length === count) break;
    }
    if (vehicles.length < count || vehicles.every(v => v.dr === vehicles[0].dr)) continue;
    const clues = {};
    for (const { r, c, dr, dc, cells } of vehicles) {
      let moves = 0;
      for (let i = -1; solution[r + i * dr]?.[c + i * dc] === 0; i--) moves++;
      for (let i = cells.length; solution[r + i * dr]?.[c + i * dc] === 0; i++) moves++;
      clues[rng.pick(cells).join(',')] = moves;
    }
    if (new Set(Object.values(clues)).size >= 2) return { instance: { rows, cols, clues }, solution };
  }
  throw new Error('Tren generator could not place vehicles with varied clues');
}

function solve(instance) {
  const result = site.solver('solveTren')(clone(instance));
  if (!result?.solutions?.length) {
    throw new Error(result?.timeout ? 'Tren site solver timed out' : 'no solution found for Tren');
  }
  return clone(result.solutions[0]);
}

function verify(instance, solution) {
  const { rows, cols, clues } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!clues || typeof clues !== 'object' || Array.isArray(clues)) return { ok: false, reason: 'invalid clue map' };
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'wrong row count' };
  const vehicles = new Map();
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: 'wrong column count' };
    for (let c = 0; c < cols; c++) {
      const id = solution[r][c];
      if (!Number.isSafeInteger(id) || id < 0) return { ok: false, reason: 'invalid vehicle ID' };
      if (id === 0) continue;
      if (!vehicles.has(id)) vehicles.set(id, []);
      vehicles.get(id).push([r, c]);
    }
  }
  const travel = new Map();
  for (const [id, cells] of vehicles) {
    if (cells.length !== 2 && cells.length !== 3) return { ok: false, reason: 'invalid length for vehicle ' + id };
    const [r, c] = cells[0];
    const horizontal = cells[1][0] === r;
    if (!cells.every(([y, x], i) => horizontal ? (y === r && x === c + i) : (y === r + i && x === c))) {
      return { ok: false, reason: 'bent or disconnected vehicle ' + id };
    }
    // Count space on the vehicle's line up to the nearest blockers or edges.
    const line = horizontal ? solution[r] : solution.map(row => row[c]);
    const start = horizontal ? c : r;
    let left = start, right = start + cells.length;
    while (line[left - 1] === 0) left--;
    while (line[right] === 0) right++;
    travel.set(id, right - left - cells.length);
  }
  // In the site variant each clue constrains its covering vehicle. Vehicles
  // may be unnumbered or cover more than one consistent clue.
  for (const [key, value] of Object.entries(clues)) {
    const [r, c] = key.split(',').map(Number);
    if (!Number.isInteger(r) || !Number.isInteger(c) || key !== r + ',' + c || r < 0 || r >= rows || c < 0 || c >= cols) {
      return { ok: false, reason: 'invalid clue position ' + key };
    }
    if (solution[r][c] === 0) return { ok: false, reason: 'uncovered clue at ' + key };
    if (travel.get(solution[r][c]) !== value) return { ok: false, reason: 'incorrect travel distance at ' + key };
  }
  return { ok: true };
}

module.exports = {
  id: 'tren',
  name: 'Tren',
  group: 'logic',
  siteSolver: 'solveTren',
  source: 'logic/js/60_tren.js',
  rules: 'Place nonoverlapping horizontal or vertical vehicles of length two or three, covering every numbered cell. Each number gives the total distance its vehicle can slide in both directions along its length while the other vehicles stay fixed.',
  rulesZh: '在网格中横向或纵向放置长度为 2 或 3 的车辆，车辆不能重叠，所有数字格都必须被车覆盖。其他车辆不动时，每个数字表示所在车辆沿车身方向前后可滑动的格数之和。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
};
