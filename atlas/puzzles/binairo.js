'use strict';

// Binairo (Takuzu / binary puzzle): fill 0/1 so every row and column has the
// same number of 0s and 1s, no three equal bits are consecutive, and all rows
// and columns are distinct.

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function balancedRows(n) {
  const half = n / 2;
  const rows = [];
  for (let mask = 0; mask < (1 << n); mask++) {
    let ones = 0;
    for (let i = 0; i < n; i++) ones += (mask >> i) & 1;
    if (ones !== half) continue;
    const row = [];
    for (let i = 0; i < n; i++) row.push((mask >> i) & 1);
    let ok = true;
    for (let i = 0; i + 2 < n; i++) {
      if (row[i] === row[i + 1] && row[i + 1] === row[i + 2]) { ok = false; break; }
    }
    if (ok) rows.push(row);
  }
  return rows;
}

function makeSolution(rng, n) {
  const rows = balancedRows(n);
  const grid = [];
  const usedRows = new Set();
  const colCounts = Array.from({ length: n }, () => [0, 0]);
  const colLast = Array.from({ length: n }, () => []);

  function rec(r) {
    if (r === n) {
      const seen = new Set();
      for (let c = 0; c < n; c++) {
        if (colCounts[c][0] !== n / 2) return false;
        const key = Array.from({ length: n }, (_, i) => grid[i][c]).join('');
        if (seen.has(key)) return false;
        seen.add(key);
      }
      return true;
    }
    for (const row of rng.shuffle(rows)) {
      const key = row.join('');
      if (usedRows.has(key)) continue;
      let ok = true;
      for (let c = 0; c < n && ok; c++) {
        const v = row[c];
        if (colCounts[c][v] >= n / 2) ok = false;
        const last = colLast[c];
        if (last.length >= 2 && last[last.length - 1] === v && last[last.length - 2] === v) ok = false;
      }
      if (!ok) continue;
      usedRows.add(key);
      grid.push(row);
      for (let c = 0; c < n; c++) { colCounts[c][row[c]]++; colLast[c].push(row[c]); }
      if (rec(r + 1)) return true;
      for (let c = 0; c < n; c++) { colCounts[c][row[c]]--; colLast[c].pop(); }
      grid.pop();
      usedRows.delete(key);
    }
    return false;
  }
  if (!rec(0)) return null;
  return grid.map((row) => row.slice());
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 40; attempt++) {
    const n = rng.bool(0.5) ? 6 : 8;
    const solution = makeSolution(rng, n);
    if (!solution) continue;
    const p = rng.float(0.42, 0.62);
    const clues = Array.from({ length: n }, () => Array(n).fill(null));
    let clueCount = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (rng.next() < p) { clues[r][c] = solution[r][c]; clueCount++; }
    }
    if (clueCount < n) continue;
    return {
      instance: { rows: n, cols: n, grid: clues },
      solution,
    };
  }
  throw new Error('binairo generator could not construct an instance');
}

function solve(instance) {
  const raw = site.solver('solveBinairo')({
    rows: instance.rows,
    cols: instance.cols,
    grid: clone(instance.grid),
  });
  const solutions = Array.isArray(raw) ? raw : (raw && raw.solutions) || [];
  if (!solutions.length) {
    throw new Error(raw && raw.timeout ? 'site solver timed out' : 'site solver found no solution');
  }
  return solutions[0];
}

function verify(instance, solution) {
  const n = instance.rows;
  if (instance.cols !== n) return { ok: false, reason: 'rows must equal cols' };
  if (!Array.isArray(solution) || solution.length !== n) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < n; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== n) return { ok: false, reason: 'solution has wrong column count' };
  }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = solution[r][c];
    if (v !== 0 && v !== 1) return { ok: false, reason: `cell ${r},${c} is not 0/1` };
    const clue = instance.grid && instance.grid[r] && instance.grid[r][c];
    if (clue !== null && clue !== undefined && clue !== v) {
      return { ok: false, reason: `clue at ${r},${c} violated` };
    }
  }
  const half = n / 2;
  const rowKeys = new Set();
  const colKeys = new Set();
  for (let r = 0; r < n; r++) {
    let ones = 0;
    for (let c = 0; c < n; c++) ones += solution[r][c];
    if (ones !== half) return { ok: false, reason: `row ${r} is not balanced` };
    for (let c = 0; c + 2 < n; c++) {
      if (solution[r][c] === solution[r][c + 1] && solution[r][c + 1] === solution[r][c + 2]) {
        return { ok: false, reason: `row ${r} has three equal bits` };
      }
    }
    const key = solution[r].join('');
    if (rowKeys.has(key)) return { ok: false, reason: `row ${r} duplicates another row` };
    rowKeys.add(key);
  }
  for (let c = 0; c < n; c++) {
    let ones = 0;
    for (let r = 0; r < n; r++) ones += solution[r][c];
    if (ones !== half) return { ok: false, reason: `column ${c} is not balanced` };
    for (let r = 0; r + 2 < n; r++) {
      if (solution[r][c] === solution[r + 1][c] && solution[r + 1][c] === solution[r + 2][c]) {
        return { ok: false, reason: `column ${c} has three equal bits` };
      }
    }
    const key = Array.from({ length: n }, (_, r) => solution[r][c]).join('');
    if (colKeys.has(key)) return { ok: false, reason: `column ${c} duplicates another column` };
    colKeys.add(key);
  }
  return { ok: true };
}

module.exports = {
  id: 'binairo',
  name: 'Binairo',
  group: 'logic',
  siteSolver: 'solveBinairo',
  source: 'logic/js/8_binairo.js',
  rules: 'Fill a 0/1 grid so every row and column is balanced, no three equal bits are consecutive, and no two rows or columns are identical.',
  rulesZh: '在方格中填 0/1，每行每列 0 和 1 数量相同，不能有三个连续相同数字，且任意两行、两列都不相同。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
};
