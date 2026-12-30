'use strict';

// Rubik's Clock: two sides of nine dials (values mod 12). A move chooses a
// pressed-pin pattern on one side, turns the wheel by k hours on that side's
// affected dials and by -k on the mirrored wheel's corner dial of the other
// side. The move effects add, so any reachable state can be solved exactly
// with linear algebra over Z/12Z (solved by CRT from mod 4 and mod 3).

const { makeRng } = require('../lib/rng');

const PIN_CELLS = {
  UL: [0, 1, 3, 4],
  UR: [1, 2, 4, 5],
  DL: [3, 4, 6, 7],
  DR: [4, 5, 7, 8],
};
const CORNER = { UL: 0, UR: 2, DL: 6, DR: 8 };
const MIRROR = { UL: 'UR', UR: 'UL', DL: 'DR', DR: 'DL' };
const PATTERNS = {
  UL: ['UL'], UR: ['UR'], DL: ['DL'], DR: ['DR'],
  U: ['UL', 'UR'], R: ['UR', 'DR'], D: ['DL', 'DR'], L: ['UL', 'DL'],
  ALL: ['UL', 'UR', 'DL', 'DR'],
};
const WHEEL = { UL: 'UL', UR: 'UR', DL: 'DL', DR: 'DR', U: 'UR', R: 'UR', D: 'DR', L: 'UL', ALL: 'UR' };
const MOVES = [];
for (const side of ['front', 'back']) for (const pattern of Object.keys(PATTERNS)) MOVES.push({ side, pattern });

function moveVector(side, pattern) {
  const affected = new Set();
  for (const pin of PATTERNS[pattern]) for (const cell of PIN_CELLS[pin]) affected.add(cell);
  const other = side === 'front' ? 'back' : 'front';
  const corner = CORNER[MIRROR[WHEEL[pattern]]];
  const v = new Array(18).fill(0);
  for (const cell of affected) v[(side === 'front' ? 0 : 9) + cell] += 1;
  v[(other === 'front' ? 0 : 9) + corner] -= 1;
  return v;
}

const VECTORS = MOVES.map((m) => moveVector(m.side, m.pattern));
const MATRIX = Array.from({ length: 18 }, (_, i) => VECTORS.map((v) => v[i]));

function norm12(x) {
  x = ((Math.round(Number(x)) || 0) % 12 + 12) % 12;
  return x > 6 ? x - 12 : x;
}

function toState(instance) {
  return instance.front.concat(instance.back);
}

function applyMoves(instance, moves) {
  const s = toState(instance);
  for (const move of moves) {
    const sideIndex = move.side === 'front' ? 0 : 1;
    const vector = VECTORS[sideIndex * Object.keys(PATTERNS).length + Object.keys(PATTERNS).indexOf(move.pattern)];
    const amount = Number(move.amount);
    for (let i = 0; i < 18; i++) s[i] = (((s[i] + amount * vector[i]) % 12) + 12) % 12;
  }
  return { front: s.slice(0, 9), back: s.slice(9) };
}

function solved(instance) {
  return instance.front.every((x) => x === 0) && instance.back.every((x) => x === 0);
}

// Gaussian elimination over the field F_p; returns a particular solution and
// a basis of the nullspace, or null when inconsistent.
function solveGF(A, b, p) {
  const m = A.length, n = A[0].length;
  const M = A.map((row, i) => row.map((x) => ((x % p) + p) % p).concat([((b[i] % p) + p) % p]));
  const pivotCols = [];
  let r = 0;
  for (let c = 0; c < n && r < m; c++) {
    let pr = -1;
    for (let i = r; i < m; i++) if (M[i][c] % p) { pr = i; break; }
    if (pr < 0) continue;
    [M[r], M[pr]] = [M[pr], M[r]];
    const inv = p === 2 ? 1 : (M[r][c] === 1 ? 1 : 2); // inverse mod 3
    M[r] = M[r].map((x) => (x * inv) % p);
    for (let i = 0; i < m; i++) {
      if (i === r || !M[i][c]) continue;
      const factor = M[i][c];
      M[i] = M[i].map((x, j) => (x - factor * M[r][j] + p * p) % p);
    }
    pivotCols.push(c);
    r++;
  }
  for (let i = r; i < m; i++) if (M[i][n] % p) return null;
  const x = new Array(n).fill(0);
  for (let i = 0; i < pivotCols.length; i++) x[pivotCols[i]] = M[i][n] % p;
  const free = [];
  const pivSet = new Set(pivotCols);
  for (let c = 0; c < n; c++) if (!pivSet.has(c)) free.push(c);
  const nullBasis = free.map((fc) => {
    const z = new Array(n).fill(0);
    z[fc] = 1;
    for (let i = 0; i < pivotCols.length; i++) z[pivotCols[i]] = (p - M[i][fc]) % p;
    return z;
  });
  return { x, nullBasis };
}

function matVec(A, x) {
  return A.map((row) => row.reduce((sum, v, j) => sum + v * x[j], 0));
}

function solveMod4(b) {
  const r2 = solveGF(MATRIX, b, 2);
  if (!r2) return null;
  // Try lifts x0 (=x mod 2) with optional nullspace corrections; the lift
  // equation is A z = (b - A x0)/2 (mod 2), x = x0 + 2z (mod 4).
  const candidates = [r2.x];
  for (const n of r2.nullBasis) candidates.push(r2.x.map((v, i) => (v + n[i]) % 2));
  for (const x0 of candidates) {
    const ax = matVec(MATRIX, x0);
    const d = b.map((v, i) => v - ax[i]);
    if (d.some((v) => ((v % 2) + 2) % 2 !== 0)) continue;
    const b2 = d.map((v) => (((v / 2) % 2) + 2) % 2);
    const rr = solveGF(MATRIX, b2, 2);
    if (!rr) continue;
    return x0.map((v, i) => ((v + 2 * rr.x[i]) % 4 + 4) % 4);
  }
  return null;
}

function solveLinear(instance) {
  const state = toState(instance);
  const b = state.map((v) => ((-v % 12) + 12) % 12);
  const x4 = solveMod4(b);
  const r3 = solveGF(MATRIX, b, 3);
  if (!x4 || !r3) return null;
  const x3 = r3.x;
  const moves = [];
  for (let i = 0; i < 18; i++) {
    // x = x4 (mod 4), x3 (mod 3) -> mod 12
    const t = ((x3[i] - x4[i]) * 1) % 3; // 4^-1 mod 3 = 1
    const amount = norm12(x4[i] + 4 * ((t + 3) % 3));
    if (amount !== 0) moves.push({ side: MOVES[i].side, pattern: MOVES[i].pattern, amount });
  }
  return moves;
}

function generate(seed) {
  const rng = makeRng(seed);
  const instance = { front: new Array(9).fill(0), back: new Array(9).fill(0) };
  const scramble = [];
  const count = rng.range(6, 18);
  for (let i = 0; i < count; i++) {
    let move;
    do {
      move = {
        side: rng.bool() ? 'front' : 'back',
        pattern: rng.pick(Object.keys(PATTERNS)),
        amount: rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]),
      };
    } while (move.amount === 0);
    scramble.push(move);
    const next = applyMoves(instance, [move]);
    instance.front = next.front;
    instance.back = next.back;
  }
  const solution = scramble.slice().reverse().map((m) => ({ ...m, amount: norm12(-m.amount) }));
  return { instance, solution };
}

function solve(instance) {
  const moves = solveLinear(instance);
  if (!moves) throw new Error('clock solver could not solve this state');
  return moves;
}

function verify(instance, solution) {
  for (const side of ['front', 'back']) {
    if (!Array.isArray(instance[side]) || instance[side].length !== 9) {
      return { ok: false, reason: `instance.${side} must have 9 dials` };
    }
    if (instance[side].some((v) => !Number.isInteger(v))) return { ok: false, reason: 'dial values must be integers' };
  }
  if (!Array.isArray(solution)) return { ok: false, reason: 'solution must be an array of moves' };
  for (const move of solution) {
    if (!move || !['front', 'back'].includes(move.side)) return { ok: false, reason: 'invalid side' };
    if (!Object.prototype.hasOwnProperty.call(PATTERNS, move.pattern)) return { ok: false, reason: `invalid pattern ${move.pattern}` };
    if (!Number.isInteger(Number(move.amount))) return { ok: false, reason: 'amount must be an integer' };
  }
  const result = applyMoves({ front: instance.front.slice(), back: instance.back.slice() }, solution);
  if (!solved(result)) return { ok: false, reason: 'dials are not all at 12' };
  return { ok: true };
}

module.exports = {
  id: 'rubiksclock',
  name: "Rubik's Clock",
  group: 'space',
  siteSolver: null,
  source: 'spacepuzzle/rubiksclock/rubiksclock.js',
  rules: "Each side has nine dials (mod 12). A move selects a pin pattern on one side and adds k hours to that pattern's connected dials while subtracting k from the mirrored corner dial on the other side; restore every dial to 12.",
  rulesZh: '魔方钟：每面 9 个表盘（模 12）。选择一面的一种按钉图案并转动 k 格，这一面相连的表盘加 k，另一面对应的角表盘减 k；目标是把所有表盘都归到 12。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
  notes: 'The site solver only inverts its in-session move history. This module solves arbitrary reachable states exactly: move effects are additive mod 12, so a 18x18 linear system is solved over Z/12Z via mod-4 lifting, mod-3 elimination and CRT.',
};
