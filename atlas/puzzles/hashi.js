'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];

function makeNetwork(rng, n, target) {
  const board = Array.from({ length: n }, () => Array(n).fill(null));
  const islands = [];
  const bridges = [];
  function addIsland(r, c) {
    islands.push([r, c]);
    board[r][c] = 'island';
  }
  function connect([r1, c1, r2, c2]) {
    const dr = Math.sign(r2 - r1), dc = Math.sign(c2 - c1);
    for (let r = r1 + dr, c = c1 + dc; r !== r2 || c !== c2; r += dr, c += dc) {
      board[r][c] = 'bridge';
    }
    bridges.push({
      r1: Math.min(r1, r2), c1: Math.min(c1, c2),
      r2: Math.max(r1, r2), c2: Math.max(c1, c2),
      count: rng.bool(0.4) ? 2 : 1,
    });
  }

  // Grow a connected tree through empty cells, keeping islands a square apart.
  addIsland(rng.int(n), rng.int(n));
  while (islands.length < target) {
    const choices = [];
    for (const [r, c] of islands) for (const [dr, dc] of directions) {
      for (let y = r + dr, x = c + dc; board[y]?.[x] === null; y += dr, x += dc) {
        if (directions.some(([dy, dx]) => board[y + dy]?.[x + dx] === 'island')) continue;
        choices.push([r, c, y, x]);
      }
    }
    if (!choices.length) break;
    const edge = rng.pick(choices);
    addIsland(edge[2], edge[3]);
    connect(edge);
  }

  // Extra connections can close cycles. Scan each pair only from the left or top.
  for (const [r, c] of rng.shuffle(islands)) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    let y = r + dr, x = c + dc;
    while (board[y]?.[x] === null) { y += dr; x += dc; }
    if (board[y]?.[x] === 'island' && rng.bool()) connect([r, c, y, x]);
  }
  return { islands, bridges };
}

function generate(seed) {
  const rng = makeRng(seed);
  const n = rng.range(6, 8);
  const target = n + rng.range(1, 3);
  for (let attempt = 0; attempt < 40; attempt++) {
    const { islands, bridges } = makeNetwork(rng, n, target);
    if (islands.length < n + 1) continue;
    const grid = Array.from({ length: n }, () => Array(n).fill(null));
    for (const [r, c] of islands) grid[r][c] = 0;
    for (const { r1, c1, r2, c2, count } of bridges) {
      grid[r1][c1] += count;
      grid[r2][c2] += count;
    }
    return { instance: { rows: n, cols: n, grid }, solution: bridges };
  }
  throw new Error('could not grow a connected Hashi board');
}

function solve(instance) {
  const raw = site.solver('solveHashi')(clone(instance));
  if (!raw?.solutions?.length) {
    throw new Error(raw?.timeout ? 'Hashi site solver timed out' : 'no solution found for Hashi');
  }
  return clone(raw.solutions[0]);
}

function verify(instance, solution) {
  const { rows, cols, grid } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) {
    return { ok: false, reason: 'invalid board dimensions' };
  }
  if (!Array.isArray(grid) || grid.length !== rows) return { ok: false, reason: 'wrong grid height' };
  const islands = new Map();
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== cols) return { ok: false, reason: 'wrong grid width' };
    for (let c = 0; c < cols; c++) {
      const clue = grid[r][c];
      if (clue === null) continue;
      if (!Number.isInteger(clue) || clue < 1 || clue > 8) return { ok: false, reason: `invalid island at ${r},${c}` };
      islands.set(r * cols + c, { r, c, clue, degree: 0, neighbors: new Map() });
    }
  }
  if (!islands.size) return { ok: false, reason: 'board has no islands' };
  if (!Array.isArray(solution)) return { ok: false, reason: 'solution must be a list of bridges' };
  const inside = (r, c) => Number.isInteger(r) && Number.isInteger(c) && r >= 0 && r < rows && c >= 0 && c < cols;
  const occupied = new Set();
  for (const [i, bridge] of solution.entries()) {
    const { r1, c1, r2, c2, count } = bridge || {};
    if (!inside(r1, c1) || !inside(r2, c2)) return { ok: false, reason: `invalid coordinates for bridge ${i}` };
    if (count !== 1 && count !== 2) return { ok: false, reason: `bridge ${i} needs count 1 or 2` };
    if (r1 === r2 && c1 === c2) return { ok: false, reason: `bridge ${i} connects an island to itself` };
    if (r1 !== r2 && c1 !== c2) return { ok: false, reason: `bridge ${i} is diagonal` };
    const a = islands.get(r1 * cols + c1), b = islands.get(r2 * cols + c2);
    if (!a || !b) return { ok: false, reason: `bridge ${i} must join two islands` };
    // Two single bridges can also be represented by one count-2 entry.
    const previous = a.neighbors.get(b) || 0;
    if (previous + count > 2) return { ok: false, reason: `bridge ${i} exceeds two bridges between islands` };
    if (!previous) {
      const start = Math.min(r1 * cols + c1, r2 * cols + c2);
      const end = Math.max(r1 * cols + c1, r2 * cols + c2);
      const step = r1 === r2 ? 1 : cols;
      for (let pos = start + step; pos < end; pos += step) {
        if (islands.has(pos)) return { ok: false, reason: `bridge ${i} passes through an island` };
        if (occupied.has(pos)) return { ok: false, reason: `bridge ${i} crosses another bridge` };
        occupied.add(pos);
      }
    }
    a.neighbors.set(b, previous + count);
    b.neighbors.set(a, previous + count);
    a.degree += count;
    b.degree += count;
  }
  for (const { r, c, degree, clue } of islands.values()) {
    if (degree !== clue) return { ok: false, reason: `island ${r},${c} needs ${clue} bridges, found ${degree}` };
  }
  const reached = new Set([islands.values().next().value]);
  for (const island of reached) for (const next of island.neighbors.keys()) reached.add(next);
  if (reached.size !== islands.size) return { ok: false, reason: 'islands are disconnected' };
  return { ok: true };
}

module.exports = {
  id: 'hashi',
  name: 'Hashi',
  group: 'logic',
  siteSolver: 'solveHashi',
  source: 'logic/js/23_hashi.js',
  rules: 'Connect all islands into one network with horizontal or vertical bridges. Draw at most two bridges between any pair, without crossing other bridges or passing through islands. Each island’s number gives the total number of bridges touching it.',
  rulesZh: '沿水平或竖直方向架桥，将所有岛屿连成一片。两岛之间最多架两座桥，桥不能相交或穿过其他岛屿，每个岛上的数字表示与它相连的桥的总数。',
  generate,
  solve,
  verify,
};
