'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 5, cols = 5, stars = 1;
  const regions = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => r * cols + c));
  const base = [2, 4, 1, 3, 0];
  const reverseRows = rng.bool(), reverseCols = rng.bool();
  const columns = Array.from({ length: rows }, (_, r) => {
    const source = base[reverseRows ? rows - 1 - r : r];
    return reverseCols ? cols - 1 - source : source;
  });
  const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => Number(columns[r] === c)));
  return { instance: { rows, cols, stars, regions }, solution };
}

function solve(instance) {
  const raw = site.solver('solveStarbattle')(clone(instance));
  const solutions = raw && Array.isArray(raw.solutions) ? raw.solutions : [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'starbattle site solver timed out' : 'starbattle site solver found no solution');
  return solutions[0];
}

function verify(instance, solution) {
  const { rows, cols, stars, regions } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || !Number.isInteger(stars) || stars < 1) return { ok: false, reason: 'invalid board dimensions or star count' };
  if (!Array.isArray(regions) || !regions.length) return { ok: false, reason: 'regions are missing' };
  if (!Array.isArray(solution) || solution.length !== rows || solution.some(row => !Array.isArray(row) || row.length !== cols)) return { ok: false, reason: 'solution dimensions do not match the board' };
  const n = rows * cols, regionOf = new Int32Array(n).fill(-1);
  for (let gi = 0; gi < regions.length; gi++) {
    if (!Array.isArray(regions[gi]) || regions[gi].length < stars) return { ok: false, reason: `region ${gi} is too small` };
    for (const p of regions[gi]) {
      if (!Number.isInteger(p) || p < 0 || p >= n || regionOf[p] !== -1) return { ok: false, reason: `region partition is invalid at cell ${p}` };
      regionOf[p] = gi;
    }
  }
  if (regionOf.some(x => x < 0)) return { ok: false, reason: 'regions do not cover every cell' };
  for (let gi = 0; gi < regions.length; gi++) {
    const members = new Set(regions[gi]), first = regions[gi][0], seen = new Set([first]), stack = [first];
    while (stack.length) {
      const p = stack.pop(), r = Math.floor(p / cols), c = p % cols;
      for (const q of [r ? p - cols : -1, r + 1 < rows ? p + cols : -1, c ? p - 1 : -1, c + 1 < cols ? p + 1 : -1]) if (members.has(q) && !seen.has(q)) { seen.add(q); stack.push(q); }
    }
    if (seen.size !== members.size) return { ok: false, reason: `region ${gi} is disconnected` };
  }
  const rc = Array(rows).fill(0), cc = Array(cols).fill(0), gc = Array(regions.length).fill(0);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = solution[r][c];
    if (v !== 0 && v !== 1) return { ok: false, reason: `cell ${r},${c} is not binary` };
    if (!v) continue;
    rc[r]++; cc[c]++; gc[regionOf[r * cols + c]]++;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && solution[nr][nc] === 1) return { ok: false, reason: `stars touch near ${r},${c}` };
    }
  }
  for (let r = 0; r < rows; r++) if (rc[r] !== stars) return { ok: false, reason: `row ${r} has ${rc[r]} stars, expected ${stars}` };
  for (let c = 0; c < cols; c++) if (cc[c] !== stars) return { ok: false, reason: `column ${c} has ${cc[c]} stars, expected ${stars}` };
  for (let gi = 0; gi < regions.length; gi++) if (gc[gi] !== stars) return { ok: false, reason: `region ${gi} has ${gc[gi]} stars, expected ${stars}` };
  return { ok: true };
}

module.exports = {
  id: 'starbattle', name: 'Star Battle', group: 'logic', siteSolver: 'solveStarbattle', source: 'logic/js/53_starbattle.js',
  rules: 'Place the specified number of stars in every row, column, and region. Stars may not touch, including diagonally.',
  rulesZh: '每行、每列和每个区域都要放置指定数量的星星。星星之间不能相邻，包括斜向相邻。',
  generate, solve, verify,
};
