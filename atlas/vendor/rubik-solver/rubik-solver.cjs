"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  Center: () => Center,
  Corner: () => Corner,
  Cube: () => Cube,
  Edge: () => Edge,
  initSolver: () => initSolver,
  scramble: () => scramble,
  solve: () => solve
});
module.exports = __toCommonJS(index_exports);

// src/types.ts
var Center = /* @__PURE__ */ ((Center2) => {
  Center2[Center2["U"] = 0] = "U";
  Center2[Center2["R"] = 1] = "R";
  Center2[Center2["F"] = 2] = "F";
  Center2[Center2["D"] = 3] = "D";
  Center2[Center2["L"] = 4] = "L";
  Center2[Center2["B"] = 5] = "B";
  return Center2;
})(Center || {});
var Corner = /* @__PURE__ */ ((Corner2) => {
  Corner2[Corner2["URF"] = 0] = "URF";
  Corner2[Corner2["UFL"] = 1] = "UFL";
  Corner2[Corner2["ULB"] = 2] = "ULB";
  Corner2[Corner2["UBR"] = 3] = "UBR";
  Corner2[Corner2["DFR"] = 4] = "DFR";
  Corner2[Corner2["DLF"] = 5] = "DLF";
  Corner2[Corner2["DBL"] = 6] = "DBL";
  Corner2[Corner2["DRB"] = 7] = "DRB";
  return Corner2;
})(Corner || {});
var Edge = /* @__PURE__ */ ((Edge2) => {
  Edge2[Edge2["UR"] = 0] = "UR";
  Edge2[Edge2["UF"] = 1] = "UF";
  Edge2[Edge2["UL"] = 2] = "UL";
  Edge2[Edge2["UB"] = 3] = "UB";
  Edge2[Edge2["DR"] = 4] = "DR";
  Edge2[Edge2["DF"] = 5] = "DF";
  Edge2[Edge2["DL"] = 6] = "DL";
  Edge2[Edge2["DB"] = 7] = "DB";
  Edge2[Edge2["FR"] = 8] = "FR";
  Edge2[Edge2["FL"] = 9] = "FL";
  Edge2[Edge2["BL"] = 10] = "BL";
  Edge2[Edge2["BR"] = 11] = "BR";
  return Edge2;
})(Edge || {});

// src/constants.ts
var N_TWIST = 2187;
var N_FLIP = 2048;
var N_PARITY = 2;
var N_FRtoBR = 11880;
var N_SLICE1 = 495;
var N_SLICE2 = 24;
var N_URFtoDLF = 20160;
var N_URtoDF = 20160;
var N_URtoUL = 1320;
var N_UBtoDF = 1320;
var _U = (x) => x - 1;
var _R = (x) => _U(9) + x;
var _F = (x) => _R(9) + x;
var _D = (x) => _F(9) + x;
var _L = (x) => _D(9) + x;
var _B = (x) => _L(9) + x;
var cornerFacelet = [
  [_U(9), _R(1), _F(3)],
  [_U(7), _F(1), _L(3)],
  [_U(1), _L(1), _B(3)],
  [_U(3), _B(1), _R(3)],
  [_D(3), _F(9), _R(7)],
  [_D(1), _L(9), _F(7)],
  [_D(7), _B(9), _L(7)],
  [_D(9), _R(9), _B(7)]
];
var edgeFacelet = [
  [_U(6), _R(2)],
  [_U(8), _F(2)],
  [_U(4), _L(2)],
  [_U(2), _B(2)],
  [_D(6), _R(8)],
  [_D(2), _F(8)],
  [_D(4), _L(8)],
  [_D(8), _B(8)],
  [_F(6), _R(4)],
  [_F(4), _L(6)],
  [_B(6), _L(4)],
  [_B(4), _R(6)]
];
var centerColor = ["U", "R", "F", "D", "L", "B"];
var cornerColor = [
  ["U", "R", "F"],
  ["U", "F", "L"],
  ["U", "L", "B"],
  ["U", "B", "R"],
  ["D", "F", "R"],
  ["D", "L", "F"],
  ["D", "B", "L"],
  ["D", "R", "B"]
];
var edgeColor = [
  ["U", "R"],
  ["U", "F"],
  ["U", "L"],
  ["U", "B"],
  ["D", "R"],
  ["D", "F"],
  ["D", "L"],
  ["D", "B"],
  ["F", "R"],
  ["F", "L"],
  ["B", "L"],
  ["B", "R"]
];
var faceNames = {
  0: "U",
  1: "R",
  2: "F",
  3: "D",
  4: "L",
  5: "B"
};
var faceNums = {
  U: 0,
  R: 1,
  F: 2,
  D: 3,
  L: 4,
  B: 5,
  E: 6,
  M: 7,
  S: 8,
  x: 9,
  y: 10,
  z: 11,
  u: 12,
  r: 13,
  f: 14,
  d: 15,
  l: 16,
  b: 17
};
var BASE_MOVE_DATA = [
  // U
  { center: [0, 1, 2, 3, 4, 5], cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // R
  { center: [0, 1, 2, 3, 4, 5], cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // F
  { center: [0, 1, 2, 3, 4, 5], cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  // D
  { center: [0, 1, 2, 3, 4, 5], cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // L
  { center: [0, 1, 2, 3, 4, 5], cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  // B
  { center: [0, 1, 2, 3, 4, 5], cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
  // E
  { center: [0 /* U */, 2 /* F */, 4 /* L */, 3 /* D */, 5 /* B */, 1 /* R */], cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 4, 5, 6, 7, 9 /* FL */, 10 /* BL */, 11 /* BR */, 8 /* FR */], eo: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1] },
  // M
  { center: [5 /* B */, 1 /* R */, 0 /* U */, 2 /* F */, 4 /* L */, 3 /* D */], cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 3 /* UB */, 2, 7 /* DB */, 4, 1 /* UF */, 6, 5 /* DF */, 8, 9, 10, 11], eo: [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0] },
  // S
  { center: [4 /* L */, 0 /* U */, 2 /* F */, 1 /* R */, 3 /* D */, 5 /* B */], cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [2 /* UL */, 1, 6 /* DL */, 3, 0 /* UR */, 5, 4 /* DR */, 7, 8, 9, 10, 11], eo: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0] }
];
var COMPOUND_MOVES = [
  "R M' L'",
  // x  (9)
  "U E' D'",
  // y  (10)
  "F S B'",
  // z  (11)
  "U E'",
  // u  (12)
  "R M'",
  // r  (13)
  "F S",
  // f  (14)
  "D E",
  // d  (15)
  "L M",
  // l  (16)
  "B S'"
  // b  (17)
];
var PARITY_TABLE = [
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]
];

// src/math.ts
function Cnk(n, k) {
  if (n < k) return 0;
  if (k > Math.floor(n / 2)) k = n - k;
  let s = 1, i = n, j = 1;
  while (i !== n - k) {
    s *= i;
    s = Math.floor(s / j);
    i--;
    j++;
  }
  return s;
}
function factorial(n) {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}
function rotateLeft(array, l, r) {
  const tmp = array[l];
  for (let i = l; i < r; i++) array[i] = array[i + 1];
  array[r] = tmp;
}
function rotateRight(array, l, r) {
  const tmp = array[r];
  for (let i = r; i > l; i--) array[i] = array[i - 1];
  array[l] = tmp;
}

// src/cube.ts
var _Cube = class _Cube {
  constructor() {
    this.center = new Int8Array([0, 1, 2, 3, 4, 5]);
    this.cp = new Int8Array([0, 1, 2, 3, 4, 5, 6, 7]);
    this.co = new Int8Array(8);
    this.ep = new Int8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    this.eo = new Int8Array(12);
    this.newCenter = new Int8Array(6);
    this.newCp = new Int8Array(8);
    this.newEp = new Int8Array(12);
    this.newCo = new Int8Array(8);
    this.newEo = new Int8Array(12);
  }
  // ── Construction ─────────────────────────────────────────────────
  clone() {
    const c = new _Cube();
    c.center.set(this.center);
    c.cp.set(this.cp);
    c.co.set(this.co);
    c.ep.set(this.ep);
    c.eo.set(this.eo);
    return c;
  }
  fromRaw(raw) {
    this.center.set(raw.center);
    this.cp.set(raw.cp);
    this.co.set(raw.co);
    this.ep.set(raw.ep);
    this.eo.set(raw.eo);
    return this;
  }
  toJSON() {
    return {
      center: Array.from(this.center),
      cp: Array.from(this.cp),
      co: Array.from(this.co),
      ep: Array.from(this.ep),
      eo: Array.from(this.eo)
    };
  }
  // ── String serialization ─────────────────────────────────────────
  /**
   * Returns the 54-character facelet string (U face first, then R F D L B).
   */
  asString() {
    const result = new Array(54);
    for (let i = 0; i < 6; i++) result[9 * i + 4] = centerColor[this.center[i]];
    for (let i = 0; i < 8; i++) {
      const corner = this.cp[i], ori = this.co[i];
      for (let n = 0; n < 3; n++)
        result[cornerFacelet[i][(n + ori) % 3]] = cornerColor[corner][n];
    }
    for (let i = 0; i < 12; i++) {
      const edge = this.ep[i], ori = this.eo[i];
      for (let n = 0; n < 2; n++)
        result[edgeFacelet[i][(n + ori) % 2]] = edgeColor[edge][n];
    }
    return result.join("");
  }
  static fromString(str) {
    const cube = new _Cube();
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++)
        if (str[9 * i + 4] === centerColor[j]) cube.center[i] = j;
    for (let i = 0; i < 8; i++) {
      let ori = 0;
      for (; ori < 3; ori++)
        if (str[cornerFacelet[i][ori]] === "U" || str[cornerFacelet[i][ori]] === "D") break;
      const col1 = str[cornerFacelet[i][(ori + 1) % 3]];
      const col2 = str[cornerFacelet[i][(ori + 2) % 3]];
      for (let j = 0; j < 8; j++)
        if (col1 === cornerColor[j][1] && col2 === cornerColor[j][2]) {
          cube.cp[i] = j;
          cube.co[i] = ori % 3;
        }
    }
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 12; j++) {
        if (str[edgeFacelet[i][0]] === edgeColor[j][0] && str[edgeFacelet[i][1]] === edgeColor[j][1]) {
          cube.ep[i] = j;
          cube.eo[i] = 0;
          break;
        }
        if (str[edgeFacelet[i][0]] === edgeColor[j][1] && str[edgeFacelet[i][1]] === edgeColor[j][0]) {
          cube.ep[i] = j;
          cube.eo[i] = 1;
          break;
        }
      }
    }
    return cube;
  }
  // ── Multiplication ────────────────────────────────────────────────
  centerMultiply(other) {
    for (let to = 0; to < 6; to++) this.newCenter[to] = this.center[other.center[to]];
    this.center.set(this.newCenter);
  }
  cornerMultiply(other) {
    for (let to = 0; to < 8; to++) {
      const from = other.cp[to];
      this.newCp[to] = this.cp[from];
      this.newCo[to] = (this.co[from] + other.co[to]) % 3;
    }
    this.cp.set(this.newCp);
    this.co.set(this.newCo);
  }
  edgeMultiply(other) {
    for (let to = 0; to < 12; to++) {
      const from = other.ep[to];
      this.newEp[to] = this.ep[from];
      this.newEo[to] = (this.eo[from] + other.eo[to]) % 2;
    }
    this.ep.set(this.newEp);
    this.eo.set(this.newEo);
  }
  multiply(other) {
    this.centerMultiply(other);
    this.cornerMultiply(other);
    this.edgeMultiply(other);
  }
  // ── Move application ──────────────────────────────────────────────
  /**
   * Apply an algorithm string, e.g. "R U R' U'".
   * Supports U R F D L B, E M S, x y z, u r f d l b.
   */
  move(alg) {
    for (const m of alg.trim().split(/\s+/)) {
      if (!m) continue;
      const face = faceNums[m[0]];
      if (face === void 0) throw new Error(`Invalid move: ${m}`);
      let power;
      if (m.length === 1) power = 0;
      else if (m[1] === "2") power = 1;
      else if (m[1] === "'") power = 2;
      else throw new Error(`Invalid move: ${m}`);
      for (let i = 0; i <= power; i++) this.multiply(_Cube.moves[face]);
    }
    return this;
  }
  // ── Upright rotation ──────────────────────────────────────────────
  /**
   * Returns a rotation sequence (x/y/z) that puts the cube in standard
   * orientation (F center facing front, U center on top).
   */
  upright() {
    const clone = this.clone();
    const result = [];
    let i = 0;
    for (; i < 6; i++) if (clone.center[i] === 2 /* F */) break;
    const rot1 = i === 3 /* D */ ? "x" : i === 0 /* U */ ? "x'" : i === 5 /* B */ ? "x2" : i === 1 /* R */ ? "y" : i === 4 /* L */ ? "y'" : "";
    if (rot1) {
      result.push(rot1);
      clone.move(rot1);
    }
    let j = 0;
    for (; j < 6; j++) if (clone.center[j] === 0 /* U */) break;
    const rot2 = j === 4 /* L */ ? "z" : j === 1 /* R */ ? "z'" : j === 3 /* D */ ? "z2" : "";
    if (rot2) result.push(rot2);
    return result.join(" ");
  }
  // ── Solved check ──────────────────────────────────────────────────
  /**
   * Verifies the cube state is mathematically valid.
   * Returns true if valid, or an error message string if not.
   */
  verify() {
    const cornerCount = new Int8Array(8);
    for (let i = 0; i < 8; i++) {
      if (this.cp[i] === -1) return "Invalid cube: Unrecognized or missing corners.";
      cornerCount[this.cp[i]]++;
    }
    for (let i = 0; i < 8; i++)
      if (cornerCount[i] !== 1) return "Invalid cube: Duplicate corner detected.";
    const edgeCount = new Int8Array(12);
    for (let i = 0; i < 12; i++) {
      if (this.ep[i] === -1) return "Invalid cube: Unrecognized or missing edges.";
      edgeCount[this.ep[i]]++;
    }
    for (let i = 0; i < 12; i++)
      if (edgeCount[i] !== 1) return "Invalid cube: Duplicate edge detected.";
    let twistSum = 0;
    for (let i = 0; i < 8; i++) twistSum += this.co[i];
    if (twistSum % 3 !== 0)
      return "Invalid cube: Corner twist error (1 corner needs twisting).";
    let flipSum = 0;
    for (let i = 0; i < 12; i++) flipSum += this.eo[i];
    if (flipSum % 2 !== 0)
      return "Invalid cube: Edge flip error (1 edge needs flipping).";
    if (this.cornerParity() !== this.edgeParity())
      return "Invalid cube: Parity error (2 edges or 2 corners need swapping).";
    return true;
  }
  isSolved() {
    const clone = this.clone();
    clone.move(clone.upright());
    for (let i = 0; i < 6; i++) if (clone.center[i] !== i) return false;
    for (let i = 0; i < 8; i++) if (clone.cp[i] !== i || clone.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (clone.ep[i] !== i || clone.eo[i] !== 0) return false;
    return true;
  }
  // ── Randomization ─────────────────────────────────────────────────
  randomize() {
    const randint = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const shuffle = (arr) => {
      let cur = arr.length;
      while (cur--) {
        const r = randint(0, cur);
        const tmp = arr[cur];
        arr[cur] = arr[r];
        arr[r] = tmp;
      }
    };
    const swaps = (arr) => {
      let n = 0;
      const seen = new Array(arr.length).fill(false);
      while (true) {
        let cur = -1;
        for (let i = 0; i < arr.length; i++) if (!seen[i]) {
          cur = i;
          break;
        }
        if (cur === -1) break;
        let len = 0;
        while (!seen[cur]) {
          seen[cur] = true;
          len++;
          cur = arr[cur];
        }
        n += len + 1;
      }
      return n;
    };
    const randOri = (arr, mod) => {
      for (let i = 0; i < arr.length; i++) arr[i] = randint(0, mod - 1);
    };
    const validOri = (arr, mod) => Array.from(arr).reduce((a, b) => a + b, 0) % mod === 0;
    shuffle(this.ep);
    shuffle(this.cp);
    while ((swaps(this.ep) + swaps(this.cp)) % 2 !== 0) {
      shuffle(this.ep);
      shuffle(this.cp);
    }
    randOri(this.co, 3);
    while (!validOri(this.co, 3)) randOri(this.co, 3);
    randOri(this.eo, 2);
    while (!validOri(this.eo, 2)) randOri(this.eo, 2);
    return this;
  }
  static random() {
    return new _Cube().randomize();
  }
  // ── Algorithm helpers ─────────────────────────────────────────────
  static inverse(alg) {
    return alg.trim().split(/\s+/).filter(Boolean).map((m) => {
      const f = m[0];
      if (m.length === 1) return f + "'";
      if (m[1] === "2") return f + "2";
      if (m[1] === "'") return f;
      throw new Error(`Invalid move: ${m}`);
    }).reverse().join(" ");
  }
  // ── Coordinates (Phase 1 & 2) ─────────────────────────────────────
  twist(val) {
    if (val !== void 0) {
      let parity = 0;
      for (let i = 6; i >= 0; i--) {
        const ori = val % 3;
        val = Math.floor(val / 3);
        this.co[i] = ori;
        parity += ori;
      }
      this.co[7] = (3 - parity % 3) % 3;
    } else {
      let v = 0;
      for (let i = 0; i <= 6; i++) v = 3 * v + this.co[i];
      return v;
    }
  }
  flip(val) {
    if (val !== void 0) {
      let parity = 0;
      for (let i = 10; i >= 0; i--) {
        const ori = val % 2;
        val = Math.floor(val / 2);
        this.eo[i] = ori;
        parity += ori;
      }
      this.eo[11] = (2 - parity % 2) % 2;
    } else {
      let v = 0;
      for (let i = 0; i <= 10; i++) v = 2 * v + this.eo[i];
      return v;
    }
  }
  cornerParity() {
    let s = 0;
    for (let i = 7 /* DRB */; i >= 0 /* URF */ + 1; i--)
      for (let j = i - 1; j >= 0 /* URF */; j--)
        if (this.cp[j] > this.cp[i]) s++;
    return s % 2;
  }
  edgeParity() {
    let s = 0;
    for (let i = 11 /* BR */; i >= 0 /* UR */ + 1; i--)
      for (let j = i - 1; j >= 0 /* UR */; j--)
        if (this.ep[j] > this.ep[i]) s++;
    return s % 2;
  }
  permutationIndex(context, start, end, fromEnd, index) {
    const maxOur = end - start;
    const maxB = factorial(maxOur + 1);
    const maxAll = context === "corners" ? 7 : 11;
    const permArray = context === "corners" ? this.cp : this.ep;
    const our = new Int8Array(maxOur + 1);
    if (index !== void 0) {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = index % maxB;
      let a = Math.floor(index / maxB);
      permArray.fill(-1);
      for (let j = 1; j <= maxOur; j++) {
        let k = b % (j + 1);
        b = Math.floor(b / (j + 1));
        while (k-- > 0) rotateRight(our, 0, j);
      }
      let x = maxOur;
      if (fromEnd) {
        for (let j = 0; j <= maxAll; j++) {
          const c = Cnk(maxAll - j, x + 1);
          if (a - c >= 0) {
            permArray[j] = our[maxOur - x];
            a -= c;
            x--;
          }
        }
      } else {
        for (let j = maxAll; j >= 0; j--) {
          const c = Cnk(j, x + 1);
          if (a - c >= 0) {
            permArray[j] = our[x];
            a -= c;
            x--;
          }
        }
      }
      return index;
    } else {
      our.fill(-1);
      let a = 0, b = 0, x = 0;
      if (fromEnd) {
        for (let j = maxAll; j >= 0; j--) {
          if (start <= permArray[j] && permArray[j] <= end) {
            a += Cnk(maxAll - j, x + 1);
            our[maxOur - x] = permArray[j];
            x++;
          }
        }
      } else {
        for (let j = 0; j <= maxAll; j++) {
          if (start <= permArray[j] && permArray[j] <= end) {
            a += Cnk(j, x + 1);
            our[x] = permArray[j];
            x++;
          }
        }
      }
      for (let j = maxOur; j >= 0; j--) {
        let k = 0;
        while (our[j] !== start + j) {
          rotateLeft(our, 0, j);
          k++;
        }
        b = (j + 1) * b + k;
      }
      return a * maxB + b;
    }
  }
  URFtoDLF(idx) {
    return this.permutationIndex("corners", 0 /* URF */, 5 /* DLF */, false, idx);
  }
  URtoUL(idx) {
    return this.permutationIndex("edges", 0 /* UR */, 2 /* UL */, false, idx);
  }
  UBtoDF(idx) {
    return this.permutationIndex("edges", 3 /* UB */, 5 /* DF */, false, idx);
  }
  URtoDF(idx) {
    return this.permutationIndex("edges", 0 /* UR */, 5 /* DF */, false, idx);
  }
  FRtoBR(idx) {
    return this.permutationIndex("edges", 8 /* FR */, 11 /* BR */, true, idx);
  }
};
// ── Static move registry (populated by initSolver) ──────────────
_Cube.moves = [];
var Cube = _Cube;

// src/tables/tables.ts
function pruning(table, index, value) {
  const pos = index % 8;
  const slot = index >> 3;
  const shift = pos << 2;
  if (value !== void 0) {
    table[slot] &= ~(15 << shift);
    table[slot] |= value << shift;
    return value;
  }
  return (table[slot] & 15 << shift) >>> shift;
}
function computeMoveTable(context, coordMethod, size) {
  const table = [];
  const c = new Cube();
  for (let i = 0; i < size; i++) {
    c[coordMethod](i);
    const inner = [];
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 3; k++) {
        if (context === "corners") c.cornerMultiply(Cube.moves[j]);
        else c.edgeMultiply(Cube.moves[j]);
        inner.push(c[coordMethod]());
      }
      if (context === "corners") c.cornerMultiply(Cube.moves[j]);
      else c.edgeMultiply(Cube.moves[j]);
    }
    table.push(inner);
  }
  return table;
}
function computeMergeURtoDF() {
  const table = [];
  const a = new Cube(), b = new Cube();
  for (let i = 0; i < 336; i++) {
    table[i] = [];
    for (let j = 0; j < 336; j++) {
      a.URtoUL(i);
      b.UBtoDF(j);
      let collision = false;
      for (let k = 0; k < 8; k++) {
        if (a.ep[k] !== -1) {
          if (b.ep[k] !== -1) {
            collision = true;
            break;
          } else b.ep[k] = a.ep[k];
        }
      }
      table[i][j] = collision ? -1 : b.URtoDF();
    }
  }
  return table;
}
function buildMoveTables() {
  return {
    parity: PARITY_TABLE,
    twist: computeMoveTable("corners", "twist", N_TWIST),
    flip: computeMoveTable("edges", "flip", N_FLIP),
    FRtoBR: computeMoveTable("edges", "FRtoBR", N_FRtoBR),
    URFtoDLF: computeMoveTable("corners", "URFtoDLF", N_URFtoDLF),
    URtoDF: computeMoveTable("edges", "URtoDF", N_URtoDF),
    URtoUL: computeMoveTable("edges", "URtoUL", N_URtoUL),
    UBtoDF: computeMoveTable("edges", "UBtoDF", N_UBtoDF),
    mergeURtoDF: computeMergeURtoDF()
  };
}
function computePruningTable(phase, size, moveTables2, currentCoords, nextIndex) {
  const table = new Int32Array(Math.ceil(size / 8)).fill(4294967295);
  const moves = phase === 1 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] : [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
  let depth = 0;
  pruning(table, 0, depth);
  let done = 1;
  while (done !== size) {
    for (let index = 0; index < size; index++) {
      if (pruning(table, index) === depth) {
        const current = currentCoords(index);
        for (const move of moves) {
          const next = nextIndex(current, move);
          if (pruning(table, next) === 15) {
            pruning(table, next, depth + 1);
            done++;
          }
        }
      }
    }
    depth++;
  }
  return table;
}
function buildPruningTables(mt) {
  const sliceTwist = computePruningTable(
    1,
    N_SLICE1 * N_TWIST,
    mt,
    (i) => [i % N_SLICE1, Math.floor(i / N_SLICE1)],
    (cur, m) => mt.twist[cur[1]][m] * N_SLICE1 + Math.floor(mt.FRtoBR[cur[0] * 24][m] / 24)
  );
  const sliceFlip = computePruningTable(
    1,
    N_SLICE1 * N_FLIP,
    mt,
    (i) => [i % N_SLICE1, Math.floor(i / N_SLICE1)],
    (cur, m) => mt.flip[cur[1]][m] * N_SLICE1 + Math.floor(mt.FRtoBR[cur[0] * 24][m] / 24)
  );
  const sliceURFtoDLFParity = computePruningTable(
    2,
    N_SLICE2 * N_URFtoDLF * N_PARITY,
    mt,
    (i) => [i % 2, Math.floor(i / 2) % N_SLICE2, Math.floor(i / (2 * N_SLICE2))],
    (cur, m) => (mt.URFtoDLF[cur[2]][m] * N_SLICE2 + mt.FRtoBR[cur[1]][m]) * 2 + mt.parity[cur[0]][m]
  );
  const sliceURtoDFParity = computePruningTable(
    2,
    N_SLICE2 * N_URtoDF * N_PARITY,
    mt,
    (i) => [i % 2, Math.floor(i / 2) % N_SLICE2, Math.floor(i / (2 * N_SLICE2))],
    (cur, m) => (mt.URtoDF[cur[2]][m] * N_SLICE2 + mt.FRtoBR[cur[1]][m]) * 2 + mt.parity[cur[0]][m]
  );
  return { sliceTwist, sliceFlip, sliceURFtoDLFParity, sliceURtoDFParity };
}

// src/solver/searchState.ts
var moveNames = [
  "U",
  "U2",
  "U'",
  "R",
  "R2",
  "R'",
  "F",
  "F2",
  "F'",
  "D",
  "D2",
  "D'",
  "L",
  "L2",
  "L'",
  "B",
  "B2",
  "B'"
];
var SearchState = class {
  constructor() {
    this.parent = null;
    this.lastMove = null;
    this.depth = 0;
    this.flip = 0;
    this.twist = 0;
    this.slice = 0;
    this.parity = 0;
    this.URFtoDLF = 0;
    this.FRtoBR = 0;
    this.URtoUL = 0;
    this.UBtoDF = 0;
    this.URtoDF = 0;
  }
  setTables(mt, pt) {
    this.mt = mt;
    this.pt = pt;
    return this;
  }
  initFromCube(c) {
    this.flip = c.flip();
    this.twist = c.twist();
    this.slice = Math.floor(c.FRtoBR() / 24);
    this.parity = c.cornerParity();
    this.URFtoDLF = c.URFtoDLF();
    this.FRtoBR = c.FRtoBR();
    this.URtoUL = c.URtoUL();
    this.UBtoDF = c.UBtoDF();
    return this;
  }
  solution() {
    return this.parent ? this.parent.solution() + moveNames[this.lastMove] + " " : "";
  }
  minDist1() {
    return Math.max(
      pruning(this.pt.sliceFlip, N_SLICE1 * this.flip + this.slice),
      pruning(this.pt.sliceTwist, N_SLICE1 * this.twist + this.slice)
    );
  }
  minDist2() {
    const idx1 = (N_SLICE2 * this.URtoDF + this.FRtoBR) * N_PARITY + this.parity;
    const idx2 = (N_SLICE2 * this.URFtoDLF + this.FRtoBR) * N_PARITY + this.parity;
    return Math.max(
      pruning(this.pt.sliceURtoDFParity, idx1),
      pruning(this.pt.sliceURFtoDLFParity, idx2)
    );
  }
  /** Propagate Phase-2 coordinates down the parent chain. */
  init2(top = true) {
    if (!this.parent) return;
    this.parent.init2(false);
    const m = this.lastMove;
    this.URFtoDLF = this.mt.URFtoDLF[this.parent.URFtoDLF][m];
    this.FRtoBR = this.mt.FRtoBR[this.parent.FRtoBR][m];
    this.parity = this.mt.parity[this.parent.parity][m];
    this.URtoUL = this.mt.URtoUL[this.parent.URtoUL][m];
    this.UBtoDF = this.mt.UBtoDF[this.parent.UBtoDF][m];
    if (top) this.URtoDF = this.mt.mergeURtoDF[this.URtoUL][this.UBtoDF];
  }
};

// src/solver/solver.ts
var moveTables = null;
var pruningTables = null;
var solverReady = false;
function initSolver() {
  if (solverReady) return;
  Cube.moves = BASE_MOVE_DATA.map((raw) => new Cube().fromRaw(raw));
  for (const alg of COMPOUND_MOVES) {
    const c = new Cube();
    for (const m of alg.trim().split(/\s+/)) {
      if (!m) continue;
      const face = faceNums[m[0]];
      const power = m.length > 1 ? m[1] === "2" ? 2 : 3 : 1;
      for (let i = 0; i < power; i++) c.multiply(Cube.moves[face]);
    }
    Cube.moves.push(c);
  }
  moveTables = buildMoveTables();
  pruningTables = buildPruningTables(moveTables);
  solverReady = true;
}
function solve(cube, maxDepth = 22) {
  initSolver();
  const clone = cube.clone();
  const uprightAlg = clone.upright();
  clone.move(uprightAlg);
  const rotation = Array.from(clone.center);
  const uprightSolution = _solveUpright(clone, maxDepth);
  if (uprightSolution === null) return null;
  return uprightSolution.trim().split(/\s+/).filter(Boolean).map((m) => {
    const originalFace = rotation[faceNums[m[0]]];
    return faceNames[originalFace] + (m.length > 1 ? m[1] : "");
  }).join(" ");
}
function scramble(length = 25) {
  initSolver();
  const faces = [0, 1, 2, 3, 4, 5];
  const names = ["U", "D", "R", "L", "F", "B"];
  const mods = ["", "'", "2"];
  const opposite = [1, 0, 3, 2, 5, 4];
  const result = [];
  let last = -1;
  let secondLast = -1;
  while (result.length < length) {
    const available = faces.filter((f) => {
      if (f === last) return false;
      if (f === opposite[last]) return false;
      if (f === secondLast && opposite[secondLast] === last) return false;
      return true;
    });
    const face = available[Math.floor(Math.random() * available.length)];
    const mod = mods[Math.floor(Math.random() * mods.length)];
    result.push(names[face] + mod);
    secondLast = last;
    last = face;
  }
  return result.join(" ");
}
function _solveUpright(cube, maxDepth) {
  const mt = moveTables;
  const pt = pruningTables;
  const allMoves1 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
  const allMoves2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
  const nextMoves1 = [];
  const nextMoves2 = [];
  for (let lastFace = 0; lastFace <= 5; lastFace++) {
    const n1 = [], n2 = [];
    for (let face = 0; face <= 5; face++) {
      if (face !== lastFace && face !== lastFace - 3) {
        for (let p = 0; p < 3; p++) n1.push(face * 3 + p);
        for (const p of face === 0 || face === 3 ? [0, 1, 2] : [1])
          n2.push(face * 3 + p);
      }
    }
    nextMoves1.push(n1);
    nextMoves2.push(n2);
  }
  const found = { solution: null };
  const freeStates = Array.from(
    { length: maxDepth + 1 },
    () => new SearchState().setTables(mt, pt)
  );
  const phase1 = (ss, depth) => {
    if (found.solution !== null) return;
    if (depth === 0) {
      if (ss.minDist1() === 0 && (ss.lastMove === null || !allMoves2.includes(ss.lastMove))) {
        phase2search(ss);
      }
    } else if (ss.minDist1() <= depth) {
      const candidates = ss.lastMove !== null ? nextMoves1[Math.floor(ss.lastMove / 3)] : allMoves1;
      for (const move of candidates) {
        const next = freeStates.pop();
        next.parent = ss;
        next.lastMove = move;
        next.depth = ss.depth + 1;
        next.flip = mt.flip[ss.flip][move];
        next.twist = mt.twist[ss.twist][move];
        next.slice = Math.floor(mt.FRtoBR[ss.slice * 24][move] / 24);
        phase1(next, depth - 1);
        freeStates.push(next);
        if (found.solution !== null) return;
      }
    }
  };
  const phase2search = (ss) => {
    ss.init2();
    for (let depth = 1; depth <= maxDepth - ss.depth; depth++) {
      phase2(ss, depth);
      if (found.solution !== null) return;
    }
  };
  const phase2 = (ss, depth) => {
    if (found.solution !== null) return;
    if (depth === 0) {
      if (ss.minDist2() === 0) found.solution = ss.solution();
    } else if (ss.minDist2() <= depth) {
      const candidates = ss.lastMove !== null ? nextMoves2[Math.floor(ss.lastMove / 3)] : allMoves2;
      for (const move of candidates) {
        const next = freeStates.pop();
        next.parent = ss;
        next.lastMove = move;
        next.depth = ss.depth + 1;
        next.URFtoDLF = mt.URFtoDLF[ss.URFtoDLF][move];
        next.FRtoBR = mt.FRtoBR[ss.FRtoBR][move];
        next.parity = mt.parity[ss.parity][move];
        next.URtoDF = mt.URtoDF[ss.URtoDF][move];
        phase2(next, depth - 1);
        freeStates.push(next);
        if (found.solution !== null) return;
      }
    }
  };
  const root = freeStates.pop().initFromCube(cube);
  for (let depth = 1; depth <= maxDepth; depth++) {
    phase1(root, depth);
    if (found.solution !== null) break;
  }
  return found.solution !== null ? found.solution.trim() : null;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Center,
  Corner,
  Cube,
  Edge,
  initSolver,
  scramble,
  solve
});
