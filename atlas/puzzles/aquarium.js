'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function regionsFor(rows, cols, hBorders, vBorders) {
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false)), regions = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!seen[r][c]) {
    const cells = [[r, c]], q = [[r, c]], maxR = { value: r }; seen[r][c] = true;
    for (let i = 0; i < q.length; i++) {
      const [y, x] = q[i]; maxR.value = Math.max(maxR.value, y);
      for (const [yy, xx, blocked] of [
        [y - 1, x, y > 0 && hBorders[y - 1][x]], [y + 1, x, y < rows - 1 && hBorders[y][x]],
        [y, x - 1, x > 0 && vBorders[y][x - 1]], [y, x + 1, x < cols - 1 && vBorders[y][x]],
      ]) if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && !blocked && !seen[yy][xx]) { seen[yy][xx] = true; q.push([yy, xx]); cells.push([yy, xx]); }
    }
    regions.push({ cells, maxR: maxR.value, minR: Math.min(...cells.map(([y]) => y)) });
  }
  return regions;
}

function generate(seed) {
  const rng = makeRng(seed), rows = 6, cols = 6;
  const hBorders = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, () => r % 2 === 1));
  const vBorders = Array.from({ length: rows }, () => Array.from({ length: cols }, (_, c) => c === 2));
  const regions = regionsFor(rows, cols, hBorders, vBorders);
  const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (const region of regions) {
    const level = rng.range(0, region.maxR - region.minR + 1);
    const cutoff = region.maxR - level + 1;
    for (const [r, c] of region.cells) solution[r][c] = r >= cutoff ? 1 : 0;
  }
  const rowClues = solution.map((row) => row.reduce((a, b) => a + b, 0));
  const colClues = Array.from({ length: cols }, (_, c) => solution.reduce((sum, row) => sum + row[c], 0));
  return { instance: { rows, cols, rowClues, colClues, hBorders, vBorders }, solution };
}

function solve(instance) {
  const raw = site.solver('solveAquarium')(clone(instance));
  const levels = (raw && raw.solutions) || (Array.isArray(raw) ? raw : []);
  if (!levels.length) throw new Error(raw && raw.timeout ? 'aquarium site solver timed out' : 'aquarium site solver found no solution');
  const regions = raw.regions || regionsFor(instance.rows, instance.cols, instance.hBorders, instance.vBorders);
  const solution = Array.from({ length: instance.rows }, () => Array(instance.cols).fill(0));
  regions.forEach((region, i) => {
    const level = levels[0][i], cutoff = region.maxR - level + 1;
    for (const cell of region.cells) {
      const r = Array.isArray(cell) ? cell[0] : cell.r, c = Array.isArray(cell) ? cell[1] : cell.c;
      solution[r][c] = r >= cutoff ? 1 : 0;
    }
  });
  return solution;
}

function verify(instance, solution) {
  const { rows, cols } = instance;
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || !Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `row ${r} has wrong length` };
    if (solution[r].some((v) => v !== 0 && v !== 1)) return { ok: false, reason: `row ${r} contains a non-binary cell` };
  }
  const regions = regionsFor(rows, cols, instance.hBorders, instance.vBorders);
  for (let i = 0; i < regions.length; i++) {
    const region = regions[i];
    const columns = new Map();
    for (const [r, c] of region.cells) {
      if (!columns.has(c)) columns.set(c, []);
      columns.get(c).push([r, solution[r][c]]);
    }
    let level = null;
    for (const cells of columns.values()) {
      cells.sort((a, b) => a[0] - b[0]);
      const current = cells.filter(([, wet]) => wet).length;
      if (level === null) level = current;
      if (current !== level) return { ok: false, reason: `region ${i} has unequal water height across columns` };
      const cutoff = region.maxR - current + 1;
      if (cells.some(([r, wet]) => wet !== (r >= cutoff ? 1 : 0))) return { ok: false, reason: `region ${i} water is not a bottom-filled level` };
    }
  }
  for (let r = 0; r < rows; r++) if (instance.rowClues[r] !== -1 && solution[r].reduce((a, b) => a + b, 0) !== instance.rowClues[r]) return { ok: false, reason: `row ${r} water count disagrees with clue` };
  for (let c = 0; c < cols; c++) if (instance.colClues[c] !== -1 && solution.reduce((sum, row) => sum + row[c], 0) !== instance.colClues[c]) return { ok: false, reason: `column ${c} water count disagrees with clue` };
  return { ok: true };
}

module.exports = {
  id: 'aquarium', name: 'Aquarium', group: 'logic', siteSolver: 'solveAquarium', source: 'logic/js/5_aquarium.js',
  rules: 'Each outlined aquarium has a horizontal water level, with all cells below the level filled. Numbers along rows and columns give their total number of water cells.',
  rulesZh: '每個框出的水族箱有水平水位，水位以下的格子全部填水。行列數字表示該行或列的水格總數。',
  generate, solve, verify,
};
