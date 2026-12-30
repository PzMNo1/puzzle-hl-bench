'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function neighbours(rows, cols) {
  return Array.from({ length: rows * cols }, (_, i) => {
    const near = [];
    if (i >= cols) near.push(i - cols);
    if (i + cols < rows * cols) near.push(i + cols);
    if (i % cols > 0) near.push(i - 1);
    if (i % cols < cols - 1) near.push(i + 1);
    return near;
  });
}

// On the site every pair of adjacent occupied cells is joined. Grow a path
// that cannot touch itself, except for the last step back to the start.
function makeLoop(rng, near, cols, minLength) {
  const start = rng.int(cols);
  const path = [start];
  const used = new Set(path);
  function extend(tail) {
    for (const next of rng.shuffle(near[tail])) {
      if (used.has(next)) continue;
      const contacts = near[next].filter(i => i !== tail && used.has(i));
      if (contacts.length) {
        if (contacts.length === 1 && contacts[0] === start && path.length + 1 >= minLength) {
          path.push(next);
          return true;
        }
        continue;
      }
      path.push(next);
      used.add(next);
      if (extend(next)) return true;
      used.delete(next);
      path.pop();
    }
    return false;
  }
  if (!extend(start)) throw new Error('could not construct Country Road loop');
  return path;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 6, cols = 6;
  const near = neighbours(rows, cols);
  const loop = makeLoop(rng, near, cols, rng.pick([18, 20]));
  const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
  const region = Array(rows * cols).fill(-1);
  const offset = rng.int(loop.length);
  const counts = [];
  // Partition the cycle into consecutive visits of varying lengths.
  for (let k = 0; k < loop.length;) {
    const length = loop.length - k <= 5 ? loop.length - k : rng.range(2, 4);
    for (let j = 0; j < length; j++) {
      const i = loop[(offset + k++) % loop.length];
      region[i] = counts.length;
      solution[Math.floor(i / cols)][i % cols] = 1;
    }
    counts.push(length);
  }

  // No two empty neighbours may be in different rooms. Attach each whole
  // empty component to an adjacent visit, preferring rooms still on the loop only.
  const expanded = new Set();
  for (let i = 0; i < region.length; i++) {
    if (region[i] !== -1) continue;
    const component = new Set([i]);
    const adjacent = new Set();
    for (const j of component) for (const k of near[j]) {
      if (region[k] === -1) component.add(k);
      else adjacent.add(region[k]);
    }
    const fresh = [...adjacent].filter(id => !expanded.has(id));
    const id = rng.pick(fresh.length ? fresh : [...adjacent]);
    expanded.add(id);
    for (const j of component) region[j] = id;
  }

  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ clue: null })));
  const edgeState = {};
  const clued = new Set();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, id = region[i];
    if (r && region[i - cols] !== id) edgeState[`h_${r}_${c}`] = true;
    if (c && region[i - 1] !== id) edgeState[`v_${r}_${c - 1}`] = true;
    if (!clued.has(id)) {
      grid[r][c].clue = counts[id];
      clued.add(id);
    }
  }
  return { instance: { rows, cols, grid, edgeState }, solution };
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveCountryroad')(clone(instance));
  if (!solutions.length) throw new Error(timeout ? 'Country Road site solver timed out' : 'Country Road site solver found no solution');
  return clone(solutions[0]);
}

function verify(instance, solution) {
  const { rows, cols, grid, edgeState = {} } = instance || {};
  if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(cols) || cols < 1) {
    return { ok: false, reason: 'invalid board dimensions' };
  }
  if (!edgeState || typeof edgeState !== 'object' || Array.isArray(edgeState)) {
    return { ok: false, reason: 'invalid room boundaries' };
  }
  if (!Array.isArray(grid) || grid.length !== rows) return { ok: false, reason: 'wrong clue grid height' };
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== cols) return { ok: false, reason: 'wrong clue grid width' };
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `wrong length for row ${r}` };
    for (let c = 0; c < cols; c++) {
      const clue = grid[r][c]?.clue;
      if (clue !== null && (!Number.isInteger(clue) || clue < 0)) {
        return { ok: false, reason: `invalid clue at ${r},${c}` };
      }
      if (solution[r][c] !== 0 && solution[r][c] !== 1) return { ok: false, reason: `expected 0 or 1 at ${r},${c}` };
    }
  }
  const near = neighbours(rows, cols);
  const occupied = solution.flat();
  const start = occupied.indexOf(1);
  if (start < 0) return { ok: false, reason: 'the loop is empty' };
  const seen = new Set([start]);
  for (const i of seen) {
    const links = near[i].filter(j => occupied[j]);
    if (links.length !== 2) return { ok: false, reason: `loop cell ${i} has degree ${links.length} instead of 2` };
    for (const j of links) seen.add(j);
  }
  if (occupied.some((v, i) => v && !seen.has(i))) return { ok: false, reason: 'disconnected loop cells' };

  // Reconstruct connected rooms from the walls, including rooms without clues.
  const room = Array(rows * cols).fill(-1);
  let roomCount = 0;
  for (let i = 0; i < room.length; i++) {
    if (room[i] !== -1) continue;
    const id = roomCount++;
    room[i] = id;
    const cells = [i];
    let count = 0;
    for (const j of cells) {
      count += occupied[j];
      for (const k of near[j]) {
        if (room[k] !== -1) continue;
        const a = Math.min(j, k), b = Math.max(j, k);
        const wall = b - a === cols ? `h_${Math.floor(b / cols)}_${b % cols}` : `v_${Math.floor(a / cols)}_${a % cols}`;
        if (edgeState[wall]) continue;
        room[k] = id;
        cells.push(k);
      }
    }
    if (!count) return { ok: false, reason: `loop misses room ${id}` };
    for (const j of cells) {
      const clue = grid[Math.floor(j / cols)][j % cols].clue;
      if (clue !== null && clue !== count) return { ok: false, reason: `room ${id} has ${count} loop cells, expected ${clue}` };
    }
  }
  const crossings = Array(roomCount).fill(0);
  for (let i = 0; i < room.length; i++) for (const j of near[i]) {
    if (room[i] === room[j]) continue;
    if (!occupied[i] && !occupied[j]) return { ok: false, reason: `empty cells ${i} and ${j} touch across rooms` };
    if (occupied[i] && occupied[j]) crossings[room[i]]++;
  }
  if (roomCount > 1) {
    const id = crossings.findIndex(n => n !== 2);
    if (id >= 0) return { ok: false, reason: `loop crosses the boundary of room ${id} ${crossings[id]} times` };
  }
  return { ok: true };
}

module.exports = {
  id: 'countryroad', name: 'Country Road', group: 'logic',
  siteSolver: 'solveCountryroad', source: 'logic/js/13_countryroad.js',
  rules: 'Mark a single connected loop of cells, each with exactly two orthogonally adjacent loop cells. Visit every room in one continuous stretch, using its indicated number of cells if given. Empty cells in different rooms may not share an edge.',
  rulesZh: '标出一条闭合回路，每个回路格恰与两个回路格共边，回路需连续经过每个区域一次，区域内的数字表示回路格数。不同区域的空格不能共边。',
  notes: 'The site encodes loop membership as 1 and empty cells as 0. Every pair of orthogonally adjacent loop cells is linked.',
  generate, solve, verify,
};
