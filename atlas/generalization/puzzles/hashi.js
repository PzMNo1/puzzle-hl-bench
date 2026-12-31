'use strict';

// Generalization generator for Hashi. The frozen generator used 6x6..8x8
// boards with n+1..n+2 islands. Here boards range 5x5..10x10, island count
// varies more widely, and the double-bridge probability varies.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/hashi');

const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];

function makeNetwork(rng, n, target, doubleP) {
  const board = Array.from({ length: n }, () => Array(n).fill(null));
  const islands = [], bridges = [];
  function addIsland(r, c) { islands.push([r, c]); board[r][c] = 'island'; }
  function connect([r1, c1, r2, c2]) {
    const dr = Math.sign(r2 - r1), dc = Math.sign(c2 - c1);
    for (let r = r1 + dr, c = c1 + dc; r !== r2 || c !== c2; r += dr, c += dc) board[r][c] = 'bridge';
    bridges.push({ r1: Math.min(r1, r2), c1: Math.min(c1, c2), r2: Math.max(r1, r2), c2: Math.max(c1, c2), count: rng.bool(doubleP) ? 2 : 1 });
  }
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
  for (const [r, c] of rng.shuffle(islands)) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    let y = r + dr, x = c + dc;
    while (board[y]?.[x] === null) { y += dr; x += dc; }
    if (board[y]?.[x] === 'island' && rng.bool()) connect([r, c, y, x]);
  }
  return { islands, bridges };
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const n = rng.range(5, 10);
    const target = rng.range(n + 1, Math.max(n + 1, Math.floor(n * n / 5)));
    const { islands, bridges } = makeNetwork(rng, n, target, rng.float(0.2, 0.6));
    if (islands.length < n) continue;
    const grid = Array.from({ length: n }, () => Array(n).fill(null));
    for (const [r, c] of islands) grid[r][c] = 0;
    for (const { r1, c1, r2, c2, count } of bridges) {
      grid[r1][c1] += count;
      grid[r2][c2] += count;
    }
    if (grid.flat().some((v) => v !== null && v > 8)) continue;
    return { instance: { rows: n, cols: n, grid }, solution: bridges };
  }
  throw new Error('could not grow a connected Hashi board');
}

module.exports = { ...base, generate };
