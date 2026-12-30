'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];

function baseFleet() {
  const g = Array.from({ length: 10 }, () => Array(10).fill(0));
  for (let c = 0; c < 4; c++) g[0][c] = 1;
  for (let c = 0; c < 3; c++) { g[2][c] = 1; g[4][c] = 1; }
  for (let c = 0; c < 2; c++) { g[6][c] = 1; g[8][c] = 1; }
  g[0][6] = g[1][6] = 1;
  for (const r of [2, 4, 6, 8]) g[r][8] = 1;
  return g;
}

function rotate(g, turns) {
  let out = g.map((row) => row.slice());
  for (let k = 0; k < turns; k++) out = out[0].map((_, c) => out.map((row) => row[c]).reverse());
  return out;
}

function generate(seed) {
  const rng = makeRng(seed), solution = rotate(baseFleet(), rng.int(4)), rows = 10, cols = 10;
  const rowClues = solution.map((row) => row.reduce((a, b) => a + b, 0));
  const colClues = Array.from({ length: cols }, (_, c) => solution.reduce((sum, row) => sum + row[c], 0));
  return { instance: { rows, cols, rowClues, colClues, gridHints: Array.from({ length: rows }, () => Array(cols).fill(null)) }, solution };
}

function solve(instance) {
  const raw = site.solver('solveBattleship')(clone(instance));
  const solutions = (raw && raw.solutions) || (Array.isArray(raw) ? raw : []);
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'battleship site solver timed out' : 'battleship site solver found no solution');
  return solutions[0].map((row) => row.map((v) => v ? 1 : 0));
}

function verify(instance, solution) {
  const { rows, cols } = instance;
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || !Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `row ${r} has wrong length` };
    if (solution[r].some((v) => v !== 0 && v !== 1)) return { ok: false, reason: `row ${r} contains a non-binary cell` };
  }
  for (let r = 0; r < rows; r++) if (instance.rowClues[r] !== null && solution[r].reduce((a, b) => a + b, 0) !== instance.rowClues[r]) return { ok: false, reason: `row ${r} total disagrees with clue` };
  for (let c = 0; c < cols; c++) if (instance.colClues[c] !== null && solution.reduce((sum, row) => sum + row[c], 0) !== instance.colClues[c]) return { ok: false, reason: `column ${c} total disagrees with clue` };
  const seen = new Set(), sizes = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (solution[r][c] && !seen.has(`${r},${c}`)) {
    const cells = [[r, c]], comp = new Set([`${r},${c}`]); seen.add(`${r},${c}`);
    for (let i = 0; i < cells.length; i++) {
      const [y, x] = cells[i];
      for (const [yy, xx] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && solution[yy][xx] && !comp.has(`${yy},${xx}`)) { comp.add(`${yy},${xx}`); seen.add(`${yy},${xx}`); cells.push([yy, xx]); }
    }
    const rs = cells.map(([y]) => y), cs = cells.map(([, x]) => x);
    const straight = Math.min(...rs) === Math.max(...rs) || Math.min(...cs) === Math.max(...cs);
    if (!straight) return { ok: false, reason: `ship at ${r},${c} bends` };
    const length = cells.length;
    if (length > 1 && (Math.max(...rs) - Math.min(...rs) + Math.max(...cs) - Math.min(...cs) + 1 !== length)) return { ok: false, reason: `ship at ${r},${c} has a gap` };
    sizes.push(length);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (solution[r][c]) {
    for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) for (let cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) {
      if (solution[rr][cc] && rr !== r && cc !== c) return { ok: false, reason: `ships touch diagonally at ${r},${c}` };
    }
  }
  sizes.sort((a, b) => b - a);
  if (sizes.length !== FLEET.length || sizes.some((v, i) => v !== FLEET[i])) return { ok: false, reason: `fleet is [${sizes}], expected [${FLEET}]` };
  const hints = instance.gridHints || [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const hint = hints[r] && hints[r][c];
    if (!hint) continue;
    if (hint === 'w') { if (solution[r][c]) return { ok: false, reason: `water hint at ${r},${c} is occupied` }; continue; }
    if (!solution[r][c]) return { ok: false, reason: `ship hint at ${r},${c} is water` };
    const cells = [];
    if (r > 0 && solution[r - 1][c]) cells.push([r - 1, c]);
    if (r + 1 < rows && solution[r + 1][c]) cells.push([r + 1, c]);
    if (c > 0 && solution[r][c - 1]) cells.push([r, c - 1]);
    if (c + 1 < cols && solution[r][c + 1]) cells.push([r, c + 1]);
    let expected = 'o';
    if (cells.length === 1) {
      const [y, x] = cells[0];
      expected = y < r ? 'b' : y > r ? 't' : x < c ? 'r' : 'l';
    } else if (cells.length === 2) expected = 'm';
    if (hint !== expected && hint !== 'm') return { ok: false, reason: `ship-part hint at ${r},${c} is wrong` };
    if (hint === 'm' && cells.length !== 2) return { ok: false, reason: `middle hint at ${r},${c} is not a middle segment` };
  }
  return { ok: true };
}

module.exports = {
  id: 'battleship', name: 'Battleship', group: 'logic', siteSolver: 'solveBattleship', source: 'logic/js/7_battleship.js',
  rules: 'Place the standard fleet so ships are straight and contiguous, do not touch even diagonally, and match the row and column totals. Optional cell marks can specify water or ship parts.',
  rulesZh: '放置標準船隊，船隻須直線連續，彼此不可正交或斜角相觸，並符合行列總數。格子標記可指定海水或船段。',
  generate, solve, verify, timeoutMs: 8000,
};
