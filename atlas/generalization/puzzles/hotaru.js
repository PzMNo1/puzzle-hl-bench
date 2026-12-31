'use strict';

// Generalization generator for Hotaru. The frozen instance was a fixed 4x4
// square loop. Here a random cell loop on 5x5..9x9 boards is decorated with
// dots so that the paths between consecutive dots form one cycle; each dot
// gets the direction to its next path cell and the number of turns on the
// path to the next dot.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/hotaru');
const H = require('../lib/helpers');
const { clone } = require('../../lib/util');

const dirBetween = H.directionBetween;

function markFor(inDir, outDir) {
  const vertical = (d) => d === 'u' || d === 'd';
  if (inDir === outDir) return vertical(inDir) ? 'v' : 'h';
  // Corner marks always name the vertical component first (ul/ur/dl/dr).
  const v = vertical(inDir) ? inDir : outDir;
  const h = vertical(inDir) ? outDir : inDir;
  return v + h;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 150; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const area = rows * cols;
    const maxCells = Math.max(8, Math.floor(area * rng.float(0.4, 0.85)));
    let path;
    try { path = H.cellLoop(rng, rows, cols, { minCells: 8, maxCells }); } catch { continue; }
    const L = path.length;
    // Choose non-adjacent dots on the cycle so every path has interior cells.
    const dots = [];
    const order = rng.shuffle(Array.from({ length: L }, (_, i) => i));
    const targetDots = Math.max(2, Math.floor(L * rng.float(0.2, 0.45)));
    for (const i of order) {
      if (dots.length >= targetDots) break;
      if (dots.some((d) => d === i || (d + 1) % L === i || (i + 1) % L === d)) continue;
      dots.push(i);
    }
    if (dots.length < 2) continue;
    dots.sort((a, b) => a - b);
    const grid = H.blankGrid(rows, cols);
    const solution = H.blankGrid(rows, cols);
    for (let di = 0; di < dots.length; di++) {
      const start = dots[di], end = dots[(di + 1) % dots.length];
      const nextCell = path[(start + 1) % L];
      const dir = dirBetween(path[start], nextCell);
      let turns = 0, t = (start + 1) % L;
      while (t !== end) {
        const prev = path[(t - 1 + L) % L], cur = path[t], nxt = path[(t + 1) % L];
        if (dirBetween(prev, cur) !== dirBetween(cur, nxt)) turns++;
        solution[cur[0]][cur[1]] = markFor(dirBetween(prev, cur), dirBetween(cur, nxt));
        t = (t + 1) % L;
      }
      const [r, c] = path[start];
      grid[r][c] = { dir, num: turns };
    }
    return { instance: { rows, cols, grid }, solution };
  }
  throw new Error('could not construct a Hotaru board');
}



// The site solver labels a corner tile by its two grid-edge directions
// (for example "dl"), while the frozen Hotaru verifier's nextDirs() expects
// the two *travel* directions (incoming and outgoing) at that cell. The old
// frozen 4x4 instance never produced an intermediate corner, so the mismatch
// was latent. This adapter only re-labels the site solver's path tiles; it
// does not change the path, the solver logic, or the verifier. Every
// translated cell is still checked by the unchanged verifier in the harness.
const OPP = { u: 'd', d: 'u', l: 'r', r: 'l' };
const DR = { u: -1, d: 1, l: 0, r: 0 };
const DC = { u: 0, d: 0, l: -1, r: 1 };
function edgeDirs(mark) {
  if (mark === 'h') return ['l', 'r'];
  if (mark === 'v') return ['u', 'd'];
  return String(mark).split('');
}
function normalizeSiteSolution(instance, rawSolution) {
  const { rows, cols, grid } = instance;
  const out = rawSolution.map((row) => row.map((v) => v));
  for (let sr = 0; sr < rows; sr++) for (let sc = 0; sc < cols; sc++) {
    const dot = grid[sr][sc];
    if (!dot) continue;
    let r = sr, c = sc, dir = dot.dir, steps = 0;
    for (;;) {
      const nr = r + DR[dir], nc = c + DC[dir];
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || ++steps > rows * cols) break;
      if (grid[nr][nc]) break; // reached the next dot
      const mark = rawSolution[nr][nc];
      const edges = edgeDirs(mark);
      const back = OPP[dir];
      if (mark !== 'h' && mark !== 'v') {
        if (edges.length !== 2 || !edges.includes(back)) break; // malformed; leave raw
        const outgoing = edges.find((e) => e !== back);
        // Re-label using travel directions, vertical component first.
        const vertical = (d) => d === 'u' || d === 'd';
        out[nr][nc] = vertical(dir) ? dir + outgoing : outgoing + dir;
        if (!vertical(dir) && !vertical(outgoing)) break;
        if (vertical(dir) && vertical(outgoing)) break;
        r = nr; c = nc; dir = outgoing;
      } else {
        r = nr; c = nc;
      }
    }
  }
  return out;
}

function solve(instance) {
  const raw = base.solve(instance);
  return normalizeSiteSolution(instance, raw);
}

module.exports = { ...base, generate, solve, _normalizeSiteSolution: normalizeSiteSolution };
