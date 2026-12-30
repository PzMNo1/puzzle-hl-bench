'use strict';

// Minimal independent 3x3 facelet model. Facelet order is U R F D L B (each
// 9 stickers, row-major viewed from outside the face). Moves are the standard
// 90-degree face turns; powers are '', '2' and "'".

const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
const FACE_ORDER = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 };

function faceletPositions() {
  const out = [];
  for (const face of FACES) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      let x, y, z, n;
      if (face === 'U') { y = 1; z = r - 1; x = c - 1; n = [0, 1, 0]; }
      else if (face === 'R') { x = 1; y = 1 - r; z = 1 - c; n = [1, 0, 0]; }
      else if (face === 'F') { z = 1; y = 1 - r; x = c - 1; n = [0, 0, 1]; }
      else if (face === 'D') { y = -1; z = 1 - r; x = c - 1; n = [0, -1, 0]; }
      else if (face === 'L') { x = -1; y = 1 - r; z = c - 1; n = [-1, 0, 0]; }
      else { z = -1; y = 1 - r; x = 1 - c; n = [0, 0, -1]; }
      out.push({ x, y, z, n });
    }
  }
  return out;
}

const POSITIONS = faceletPositions();
const KEY_TO_INDEX = new Map(POSITIONS.map((p, i) => [`${p.x},${p.y},${p.z},${p.n.join(',')}`, i]));

const AXES = {
  U: { axis: [0, 1, 0], selector: (p) => p.y === 1 },
  D: { axis: [0, -1, 0], selector: (p) => p.y === -1 },
  R: { axis: [1, 0, 0], selector: (p) => p.x === 1 },
  L: { axis: [-1, 0, 0], selector: (p) => p.x === -1 },
  F: { axis: [0, 0, 1], selector: (p) => p.z === 1 },
  B: { axis: [0, 0, -1], selector: (p) => p.z === -1 },
};

function cross(a, v) {
  return [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]];
}
function dot(a, v) { return a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; }

// Clockwise 90-degree rotation about outward axis a: v' = -(a x v) + a(a.v).
function rotateCW(a, v) {
  const c = cross(a, v);
  const d = dot(a, v);
  return [-(c[0]) + a[0] * d, -(c[1]) + a[1] * d, -(c[2]) + a[2] * d];
}

const MOVE_MAP = {};
for (const face of FACES) {
  const { axis, selector } = AXES[face];
  const map = new Array(54).fill(-1);
  for (let i = 0; i < 54; i++) {
    const p = POSITIONS[i];
    if (!selector(p)) { map[i] = i; continue; }
    const v = [p.x, p.y, p.z];
    const rv = rotateCW(axis, v);
    const rn = rotateCW(axis, p.n);
    const key = `${rv[0]},${rv[1]},${rv[2]},${rn.join(',')}`;
    const j = KEY_TO_INDEX.get(key);
    if (j === undefined) throw new Error(`cube model: no facelet for ${face} move`);
    map[i] = j;
  }
  MOVE_MAP[face] = map;
}

function solvedString() {
  return 'U'.repeat(9) + 'R'.repeat(9) + 'F'.repeat(9) + 'D'.repeat(9) + 'L'.repeat(9) + 'B'.repeat(9);
}

function parseMoveToken(token) {
  const m = /^([URFDLB])(2|'?)$/.exec(token);
  if (!m) throw new Error(`invalid cube move ${JSON.stringify(token)}`);
  return { face: m[1], times: m[2] === '2' ? 2 : m[2] === "'" ? 3 : 1 };
}

function applyMove(state, token) {
  const { face, times } = parseMoveToken(token);
  let cur = state.split('');
  for (let t = 0; t < times; t++) {
    const out = new Array(54);
    const map = MOVE_MAP[face];
    for (let i = 0; i < 54; i++) out[map[i]] = cur[i];
    cur = out;
  }
  return cur.join('');
}

function applySequence(state, sequence) {
  const tokens = Array.isArray(sequence) ? sequence : String(sequence).trim().split(/\s+/).filter(Boolean);
  let cur = state;
  for (const token of tokens) cur = applyMove(cur, token);
  return cur;
}

function invertSequence(sequence) {
  const tokens = Array.isArray(sequence) ? sequence : String(sequence).trim().split(/\s+/).filter(Boolean);
  return tokens.slice().reverse().map((t) => {
    if (t.endsWith('2')) return t;
    return t.endsWith("'") ? t[0] : `${t[0]}'`;
  });
}

function isValidCubeString(state) {
  if (typeof state !== 'string' || state.length !== 54) return false;
  const counts = {};
  for (const ch of state) {
    if (!FACES.includes(ch)) return false;
    counts[ch] = (counts[ch] || 0) + 1;
  }
  if (FACES.some((f) => counts[f] !== 9)) return false;
  // Centers never move; they identify each face.
  return state[4] === 'U' && state[13] === 'R' && state[22] === 'F' &&
         state[31] === 'D' && state[40] === 'L' && state[49] === 'B';
}

module.exports = {
  FACES, MOVE_MAP, POSITIONS, solvedString, parseMoveToken,
  applyMove, applySequence, invertSequence, isValidCubeString,
};
