'use strict';

// Pyraminx (site model): four face-turn moves U/L/R/B (each order 3).
// The site's U2 and U' are both the two-quarter-turn version; tips are fixed.
// A state is four faces of nine stickers. We solve from the state alone with
// bidirectional BFS (all states are within 10 moves; 5+5 covers the group).

const { makeRng } = require('../lib/rng');

const MOVE_CYCLES = {
  U: [[['U', 1], ['L', 1], ['R', 1]], [['U', 3], ['L', 3], ['R', 3]], [['U', 2], ['L', 2], ['R', 2]]],
  L: [[['B', 3], ['R', 6], ['L', 1]], [['R', 7], ['L', 5], ['B', 2]], [['L', 6], ['B', 1], ['R', 3]]],
  R: [[['B', 7], ['L', 7], ['U', 5]], [['B', 3], ['L', 3], ['U', 6]], [['B', 6], ['L', 6], ['U', 1]]],
  B: [[['U', 7], ['R', 5], ['B', 5]], [['U', 3], ['R', 6], ['B', 6]], [['R', 1], ['B', 1], ['U', 6]]],
};
const FACE_NAMES = ['U', 'L', 'R', 'B'];
const FACE_INDEX = { U: 0, L: 1, R: 2, B: 3 };
const MOVES = [];
for (const f of FACE_NAMES) for (const suffix of ['', "'", '2']) MOVES.push(f + suffix);

function solvedState() {
  return 'UUUUUUUUULLLLLLLLLRRRRRRRRRBBBBBBBBB';
}

function applyMoveString(state, move) {
  const face = move[0];
  if (!MOVE_CYCLES[face]) throw new Error(`invalid Pyraminx move ${move}`);
  const out = state.split('');
  const turns = move.endsWith("'") || move.endsWith('2') ? 2 : 1;
  for (let step = 0; step < turns; step++) {
    const snapshot = out.slice();
    for (const cycle of MOVE_CYCLES[face]) {
      for (let i = 0; i < cycle.length; i++) {
        const [targetFace, targetIndex] = cycle[(i + 1) % cycle.length];
        const [sourceFace, sourceIndex] = cycle[i];
        out[FACE_INDEX[targetFace] * 9 + targetIndex] = snapshot[FACE_INDEX[sourceFace] * 9 + sourceIndex];
      }
    }
  }
  return out.join('');
}

function inverseMove(move) {
  return move.endsWith("'") || move.endsWith('2') ? move[0] : `${move[0]}'`;
}

function isSolvedString(state) {
  if (typeof state !== 'string' || state.length !== 36) return false;
  for (let f = 0; f < 4; f++) {
    const color = state[f * 9];
    for (let i = 1; i < 9; i++) if (state[f * 9 + i] !== color) return false;
  }
  return true;
}

function facesToState(faces) {
  let out = '';
  for (const f of FACE_NAMES) {
    if (!Array.isArray(faces[f]) || faces[f].length !== 9) return null;
    out += faces[f].join('');
  }
  return out;
}

function stateToFaces(state) {
  const faces = {};
  for (let f = 0; f < 4; f++) faces[FACE_NAMES[f]] = state.slice(f * 9, f * 9 + 9).split('');
  return faces;
}

function bfsFrom(state, maxDepth) {
  const dist = new Map([[state, 0]]);
  const parent = new Map();
  const pmove = new Map();
  let frontier = [state];
  for (let depth = 0; depth < maxDepth && frontier.length; depth++) {
    const next = [];
    for (const cur of frontier) {
      const lastMove = pmove.get(cur);
      for (const move of MOVES) {
        if (lastMove && move[0] === lastMove[0]) continue;
        const nxt = applyMoveString(cur, move);
        if (dist.has(nxt)) continue;
        dist.set(nxt, depth + 1);
        parent.set(nxt, cur);
        pmove.set(nxt, move);
        next.push(nxt);
      }
    }
    frontier = next;
  }
  return { dist, parent, pmove };
}

let solvedTable = null;
function getSolvedTable() {
  if (!solvedTable) solvedTable = bfsFrom(solvedState(), 5);
  return solvedTable;
}

function solveState(state) {
  const table = getSolvedTable();
  const fromStart = bfsFrom(state, 5);
  let meet = null;
  for (const st of fromStart.dist.keys()) {
    if (table.dist.has(st)) { meet = st; break; }
  }
  if (!meet) throw new Error('Pyraminx state is not within the 10-move search radius');
  const first = [];
  let cur = meet;
  while (cur !== state) {
    first.push(fromStart.pmove.get(cur));
    cur = fromStart.parent.get(cur);
  }
  first.reverse();
  const second = [];
  cur = meet;
  while (cur !== solvedState()) {
    second.push(inverseMove(table.pmove.get(cur)));
    cur = table.parent.get(cur);
  }
  return first.concat(second);
}

function generate(seed) {
  const rng = makeRng(seed);
  let state = solvedState();
  const scramble = [];
  let lastFace = '';
  for (let i = 0; i < 15; i++) {
    let face;
    do { face = rng.pick(FACE_NAMES); } while (face === lastFace);
    lastFace = face;
    const move = face + rng.pick(['', "'", '2']);
    scramble.push(move);
    state = applyMoveString(state, move);
  }
  if (isSolvedString(state)) return generate(seed + 1);
  return {
    instance: { faces: stateToFaces(state) },
    solution: scramble.slice().reverse().map(inverseMove),
  };
}

function solve(instance) {
  const state = facesToState(instance.faces);
  if (!state) throw new Error('invalid Pyraminx instance');
  const path = solveState(state);
  return path;
}

function verify(instance, solution) {
  const state = facesToState(instance.faces || {});
  if (!state) return { ok: false, reason: 'instance needs four faces of nine stickers' };
  if (!Array.isArray(solution)) return { ok: false, reason: 'solution must be an array of moves' };
  let cur = state;
  for (const move of solution) {
    if (typeof move !== 'string' || !/^[ULRB](?:'|2)?$/.test(move)) {
      return { ok: false, reason: `invalid move ${JSON.stringify(move)}` };
    }
    cur = applyMoveString(cur, move);
  }
  if (!isSolvedString(cur)) return { ok: false, reason: 'each face must be a single color' };
  return { ok: true };
}

module.exports = {
  id: 'pyraminx',
  name: 'Pyraminx',
  group: 'space',
  siteSolver: null,
  source: 'spacepuzzle/jinzitamofang/jinzitamofang.js',
  rules: 'Turn the four faces of the Pyraminx (U, L, R, B; each 120 degrees either way) until every face is one color. The site model keeps the four small tips fixed and uses the same four turn cycles.',
  rulesZh: '金字塔魔方：转动 U/L/R/B 四个面（每次 120°），直到每个面颜色一致。与主站模型一致：角尖不动，使用相同的四个转动循环。',
  generate,
  solve,
  verify,
  timeoutMs: 10000,
  notes: 'The site solver only reverses its in-session move history. This module solves any state with bidirectional BFS (the reachable group has 933,120 states and diameter 10; depth-5 tables meet in the middle).',
};
