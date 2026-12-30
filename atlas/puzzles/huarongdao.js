'use strict';

// Number Huarong Dao (sliding tile puzzle): slide tiles into the empty cell
// until the board is restored to 1..(n*n-1), blank at the end.

const { makeRng } = require('../lib/rng');

function goal(size) {
  const out = [];
  for (let i = 1; i < size * size; i++) out.push(i);
  out.push(0);
  return out;
}

function neighbors(size, index) {
  const r = Math.floor(index / size);
  const c = index % size;
  const out = [];
  if (r > 0) out.push(index - size);
  if (r < size - 1) out.push(index + size);
  if (c > 0) out.push(index - 1);
  if (c < size - 1) out.push(index + 1);
  return out;
}

function scramble(size, steps, rng) {
  const board = goal(size);
  const moves = [];
  let blank = board.indexOf(0);
  let previous = -1;
  for (let s = 0; s < steps; s++) {
    let candidates = neighbors(size, blank);
    if (candidates.length > 1) candidates = candidates.filter((i) => i !== previous);
    if (!candidates.length) candidates = neighbors(size, blank);
    const next = rng.pick(candidates);
    const tile = board[next];
    board[blank] = tile;
    board[next] = 0;
    moves.push(tile);
    previous = blank;
    blank = next;
  }
  return { board, moves };
}

// Weighted A* with Manhattan distance + linear conflicts. Suboptimal paths are
// fine: the benchmark only requires the board to be restored.
function heuristic(board, size) {
  let h = 0;
  for (let i = 0; i < board.length; i++) {
    const t = board[i];
    if (!t) continue;
    const r = Math.floor(i / size), c = i % size;
    const g = t - 1;
    h += Math.abs(r - Math.floor(g / size)) + Math.abs(c - (g % size));
  }
  for (let r = 0; r < size; r++) {
    const list = [];
    for (let c = 0; c < size; c++) {
      const t = board[r * size + c];
      if (t && Math.floor((t - 1) / size) === r) list.push([c, (t - 1) % size]);
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      if ((list[i][0] < list[j][0] && list[i][1] > list[j][1]) ||
          (list[i][0] > list[j][0] && list[i][1] < list[j][1])) h += 2;
    }
  }
  for (let c = 0; c < size; c++) {
    const list = [];
    for (let r = 0; r < size; r++) {
      const t = board[r * size + c];
      if (t && (t - 1) % size === c) list.push([r, Math.floor((t - 1) / size)]);
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      if ((list[i][0] < list[j][0] && list[i][1] > list[j][1]) ||
          (list[i][0] > list[j][0] && list[i][1] < list[j][1])) h += 2;
    }
  }
  return h;
}

function findPath(start, size) {
  const weight = size <= 3 ? 1.5 : 2.5;
  const nodeLimit = 500000;
  const deadline = Date.now() + 7000;
  const open = [];
  const seen = new Map();
  function push(node) {
    open.push(node);
    let i = open.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (open[p].f <= node.f) break;
      open[i] = open[p];
      i = p;
    }
    open[i] = node;
  }
  function pop() {
    const top = open[0];
    const last = open.pop();
    if (open.length) {
      let i = 0;
      for (;;) {
        let child = i * 2 + 1;
        if (child >= open.length) break;
        if (child + 1 < open.length && open[child + 1].f < open[child].f) child++;
        if (open[child].f >= last.f) break;
        open[i] = open[child];
        i = child;
      }
      open[i] = last;
    }
    return top;
  }
  const startKey = start.join(',');
  seen.set(startKey, 0);
  let h0 = heuristic(start, size);
  push({ board: start.slice(), blank: start.indexOf(0), g: 0, h: h0, f: h0 * weight, parent: null, move: 0 });
  let nodes = 0;
  while (open.length) {
    if ((nodes & 1023) === 0 && Date.now() > deadline) break;
    const cur = pop();
    nodes++;
    if (nodes > nodeLimit) break;
    if (cur.h === 0) {
      const path = [];
      for (let x = cur; x.parent; x = x.parent) path.push(x.move);
      path.reverse();
      return path;
    }
    for (const ni of neighbors(size, cur.blank)) {
      const tile = cur.board[ni];
      if (!tile) continue;
      const nb = cur.board.slice();
      nb[cur.blank] = tile;
      nb[ni] = 0;
      const ng = cur.g + 1;
      const key = nb.join(',');
      const old = seen.get(key);
      if (old !== undefined && old <= ng) continue;
      seen.set(key, ng);
      const h = heuristic(nb, size);
      push({ board: nb, blank: ni, g: ng, h, f: ng + weight * h, parent: cur, move: tile });
    }
  }
  return null;
}

function generate(seed) {
  const rng = makeRng(seed);
  const size = rng.bool(0.5) ? 3 : 4;
  const steps = size === 3 ? 42 : 72;
  let scr;
  do {
    scr = scramble(size, steps, rng);
  } while (scr.board.every((v, i) => v === goal(size)[i]));
  return {
    instance: { size, board: scr.board },
    solution: scr.moves.slice().reverse(),
  };
}

function solve(instance) {
  const path = findPath(instance.board, instance.size);
  if (!path) throw new Error('sliding-puzzle search timed out or hit its node limit');
  return path;
}

function verify(instance, solution) {
  const { size } = instance;
  if (!Number.isInteger(size) || size < 2 || size > 6) return { ok: false, reason: 'invalid board size' };
  const board = instance.board.slice();
  if (board.length !== size * size) return { ok: false, reason: 'board has wrong length' };
  const expected = goal(size);
  if (board.slice().sort((a, b) => a - b).join(',') !== expected.slice().sort((a, b) => a - b).join(',')) {
    return { ok: false, reason: 'boards are not a permutation of 0..n^2-1' };
  }
  if (!Array.isArray(solution)) return { ok: false, reason: 'solution must be an array of tile numbers' };
  for (let step = 0; step < solution.length; step++) {
    const tile = solution[step];
    const blank = board.indexOf(0);
    const tileIndex = board.indexOf(tile);
    if (!Number.isInteger(tile) || tileIndex < 0) return { ok: false, reason: `unknown tile ${tile}` };
    const dr = Math.abs(Math.floor(blank / size) - Math.floor(tileIndex / size));
    const dc = Math.abs((blank % size) - (tileIndex % size));
    if (dr + dc !== 1) return { ok: false, reason: `tile ${tile} is not adjacent to the blank at step ${step}` };
    board[blank] = tile;
    board[tileIndex] = 0;
  }
  for (let i = 0; i < expected.length; i++) {
    if (board[i] !== expected[i]) return { ok: false, reason: `board is not restored (cell ${i} has ${board[i]})` };
  }
  return { ok: true };
}

module.exports = {
  id: 'huarongdao',
  name: 'Number Huarong Dao',
  group: 'space',
  siteSolver: null,
  source: 'spacepuzzle/huarongdao/huarongdao.js',
  rules: 'Slide tiles adjacent to the empty square until the board is restored to 1..n^2-1 with the blank last. The site has 3x3, 4x4 and 5x5; this benchmark uses the 3x3 and 4x4 scrambles (42/72 random moves).',
  rulesZh: '数字华容道：每一步把与空格相邻的数字块滑入空格，直到 1..n²-1 按顺序排好且空格回到末尾。基准使用主站 3×3 和 4×4 的随机打乱长度（42/72 步）。',
  generate,
  solve,
  verify,
  timeoutMs: 10000,
  notes: 'The site solver also has A* search, but falls back to reversing its in-session move history. This module ignores history and solves from the board alone with weighted A* (Manhattan + linear conflicts).',
};
