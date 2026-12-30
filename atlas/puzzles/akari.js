'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const n = 8;
  const clues = {};
  const solution = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r + c) % 2 ? 1 : 0));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if ((r + c) % 2 !== 0) continue;
    let adjacent = 0;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n && solution[rr][cc]) adjacent++;
    }
    clues[`${r},${c}`] = rng.bool(0.38) ? String(adjacent) : 'wall';
  }
  return { instance: { size: n, clues }, solution };
}

function solve(instance) {
  const raw = site.solver('solveAkari')(clone(instance));
  const solutions = Array.isArray(raw) ? raw : (raw && raw.solutions) || [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'akari site solver timed out' : 'akari site solver found no solution');
  return solutions[0].map((row) => row.map((v) => v ? 1 : 0));
}

function verify(instance, solution) {
  const n = instance && instance.size;
  if (!Number.isInteger(n) || n < 1 || !Array.isArray(solution) || solution.length !== n) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < n; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== n) return { ok: false, reason: `row ${r} has wrong length` };
    for (let c = 0; c < n; c++) {
      if (solution[r][c] !== 0 && solution[r][c] !== 1 && solution[r][c] !== false && solution[r][c] !== true) return { ok: false, reason: `cell ${r},${c} is not binary` };
      const clue = (instance.clues || {})[`${r},${c}`];
      if (clue !== undefined && clue !== 'wall') {
        if (solution[r][c]) return { ok: false, reason: `bulb placed on numbered wall at ${r},${c}` };
        const target = Number(clue);
        if (!Number.isInteger(target) || target < 0 || target > 4) return { ok: false, reason: `invalid wall clue at ${r},${c}` };
        let count = 0;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const rr = r + dr, cc = c + dc;
          if (rr >= 0 && rr < n && cc >= 0 && cc < n && solution[rr][cc]) count++;
        }
        if (count !== target) return { ok: false, reason: `numbered wall at ${r},${c} has ${count} adjacent bulbs, expected ${target}` };
      }
    }
  }
  const isWall = (r, c) => {
    const clue = (instance.clues || {})[`${r},${c}`];
    return clue !== undefined;
  };
  const lit = Array.from({ length: n }, () => Array(n).fill(false));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (solution[r][c]) {
    lit[r][c] = true;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let rr = r + dr, cc = c + dc;
      while (rr >= 0 && rr < n && cc >= 0 && cc < n && !isWall(rr, cc)) {
        lit[rr][cc] = true;
        if (solution[rr][cc]) return { ok: false, reason: `bulbs at ${r},${c} and ${rr},${cc} see each other` };
        rr += dr; cc += dc;
      }
    }
  }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!isWall(r, c) && !lit[r][c]) return { ok: false, reason: `floor cell ${r},${c} is unlit` };
  return { ok: true };
}

module.exports = {
  id: 'akari', name: 'Akari', group: 'logic', siteSolver: 'solveAkari', source: 'logic/js/2_Akari.js',
  rules: 'Place bulbs on floor cells so every floor cell is lit. Bulbs illuminate along rows and columns until a wall, may not see one another, and numbered walls must touch the stated number of bulbs.',
  rulesZh: '在空地放置灯泡，使所有空地都被照亮。灯泡沿行列照明至墙壁，彼此不可看见，数字墙旁的灯泡数量须与数字相同。',
  generate, solve, verify, timeoutMs: 8000,
  notes: 'The generated 8×8 boards use alternating floor and wall cells so the original site solver can solve them reliably.'
};
