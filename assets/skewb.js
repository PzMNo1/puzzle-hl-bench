/* Plain browser/Node Skewb model. State is [6 center IDs, 8 corner codes],
 * with corner code = piece * 3 + orientation. Center orientation is ignored.
 * randomScramble uses a small Mulberry32 PRNG and forbids adjacent same faces.
 */
(function (factory) {
  const api = factory();
  if (typeof window !== "undefined") window.Skewb = api;
  else if (typeof module !== "undefined" && module.exports) module.exports = api;
})(function () {
  "use strict";

  const faces = ["B", "L", "R", "U"];
  const moves = ["B", "B'", "L", "L'", "R", "R'", "U", "U'"];
  const solvedState = [0, 1, 2, 3, 4, 5, 0, 3, 6, 9, 12, 15, 18, 21];
  const inverseIndex = (i) => i ^ 1;
  const data = {
    B: { c: [[5, 1, 3]], k: [[2, 4, 1]], twist: [0, 1, 2, 4], delta: 1 },
    L: { c: [[2, 1, 5]], k: [[6, 5, 0]], twist: [0, 4, 6, 5], delta: 2 },
    R: { c: [[4, 3, 1]], k: [[3, 0, 5]], twist: [0, 1, 3, 5], delta: 2 },
    U: { c: [[0, 5, 3]], k: [[6, 0, 3]], twist: [0, 2, 3, 6], delta: 2 }
  };
  const faceIndex = Object.fromEntries(faces.map((f, i) => [f, i]));
  const moveIndex = Object.fromEntries(moves.map((m, i) => [m, i]));
  const encode = (state) => String.fromCharCode(...state);
  const copyCycle = (out, old, offset, cycle, clockwise) => {
    for (let i = 0; i < cycle.length; i++) {
      const dest = cycle[i];
      const src = cycle[(i + (clockwise ? cycle.length - 1 : 1)) % cycle.length];
      out[offset + dest] = old[offset + src];
    }
  };

  function applyMove(state, move) {
    const mi = typeof move === "number" ? move : moveIndex[move];
    if (!Array.isArray(state) || state.length !== 14 || mi === undefined || mi < 0 || mi >= 8) {
      throw new Error("invalid Skewb state or move");
    }
    const face = faces[mi >> 1];
    const prime = (mi & 1) === 1;
    const d = data[face];
    const out = state.slice();
    for (const cycle of d.c) copyCycle(out, state, 0, cycle, !prime);
    for (const cycle of d.k) copyCycle(out, state, 6, cycle, !prime);
    const delta = (prime ? -d.delta : d.delta) % 3;
    for (const pos of d.twist) {
      const code = out[6 + pos];
      out[6 + pos] = Math.floor(code / 3) * 3 + (((code % 3 + delta) % 3) + 3) % 3;
    }
    return out;
  }

  function applyMoves(state, sequence) {
    let out = state;
    for (const move of sequence) out = applyMove(out, move);
    return out;
  }

  function solved(state) {
    if (!Array.isArray(state) || state.length !== 14) return false;
    for (let i = 0; i < 14; i++) if (state[i] !== solvedState[i]) return false;
    return true;
  }

  function fromScramble(scramble) {
    const sequence = Array.isArray(scramble) ? scramble : scramble && scramble.scramble;
    if (!Array.isArray(sequence)) throw new Error("scramble must be an array of move strings");
    return applyMoves(solvedState, sequence);
  }

  function makeRng(seed) {
    let state;
    if (typeof seed === "number" && Number.isFinite(seed)) state = seed >>> 0;
    else {
      const s = String(seed);
      state = 2166136261;
      for (let i = 0; i < s.length; i++) state = Math.imul(state ^ s.charCodeAt(i), 16777619) >>> 0;
    }
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomScramble(seed, length) {
    if (!Number.isInteger(length) || length < 1) throw new Error("length must be a positive integer");
    const random = makeRng(seed);
    for (;;) {
      const sequence = [];
      let previousFace = -1;
      for (let i = 0; i < length; i++) {
        let face;
        if (previousFace < 0) face = Math.floor(random() * 4);
        else {
          face = Math.floor(random() * 3);
          if (face >= previousFace) face++;
        }
        const turn = Math.floor(random() * 2);
        sequence.push(moves[face * 2 + turn]);
        previousFace = face;
      }
      if (!solved(fromScramble(sequence))) return sequence;
    }
  }

  let solvedTable = null;
  function buildSolvedTable(deadline, nodeLimit) {
    const table = new Map([[encode(solvedState), []]]);
    const queue = [{ state: solvedState, key: encode(solvedState), prevFace: -1, depth: 0 }];
    let head = 0;
    let nodes = 0;
    while (head < queue.length) {
      const item = queue[head++];
      if (item.depth >= 5) continue;
      if (nodes >= nodeLimit || now() >= deadline) return { table: null, nodes };
      nodes++;
      const tail = table.get(item.key);
      for (let mi = 0; mi < 8; mi++) {
        const fi = mi >> 1;
        if (fi === item.prevFace) continue;
        const child = applyMove(item.state, mi);
        const key = encode(child);
        if (!table.has(key)) {
          table.set(key, [moves[inverseIndex(mi)], ...tail]);
          queue.push({ state: child, key, prevFace: fi, depth: item.depth + 1 });
        }
      }
    }
    return { table, nodes };
  }

  const now = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

  function solve(scramble, opts) {
    const options = opts || {};
    const started = now();
    const timeLimit = options.timeLimitMs ?? options.time_limit_ms ?? 2000;
    const nodeLimit = options.nodeLimit ?? options.node_limit ?? 2000000;
    if (!Number.isFinite(timeLimit) || timeLimit < 0 || !Number.isInteger(nodeLimit) || nodeLimit < 0) return null;
    let root;
    try { root = fromScramble(scramble); } catch (_) { return null; }
    if (solved(root)) return { solution: [], nodes: 0, ms: now() - started };
    let nodes = 0;
    if (solvedTable === null) {
      const built = buildSolvedTable(started + timeLimit, nodeLimit);
      nodes = built.nodes;
      if (!built.table) return null;
      solvedTable = built.table;
    }
    if (nodes >= nodeLimit || now() >= started + timeLimit) return null;
    const rootKey = encode(root);
    const direct = solvedTable.get(rootKey);
    if (direct) return { solution: direct.slice(), nodes, ms: now() - started };

    const parents = new Map([[rootKey, { state: root, parent: null, move: -1, depth: 0, prevFace: -1 }]]);
    const queue = [rootKey];
    let head = 0;
    while (head < queue.length) {
      const key = queue[head++];
      const item = parents.get(key);
      if (item.depth >= 6) continue;
      if (nodes >= nodeLimit || now() >= started + timeLimit) return null;
      nodes++;
      for (let mi = 0; mi < 8; mi++) {
        const fi = mi >> 1;
        if (fi === item.prevFace) continue;
        const child = applyMove(item.state, mi);
        const childKey = encode(child);
        if (parents.has(childKey)) continue;
        const rec = { state: child, parent: key, move: mi, depth: item.depth + 1, prevFace: fi };
        parents.set(childKey, rec);
        const tail = solvedTable.get(childKey);
        if (tail) {
          const prefix = [];
          let cursor = childKey;
          while (parents.get(cursor).parent !== null) {
            const current = parents.get(cursor);
            prefix.push(moves[current.move]);
            cursor = current.parent;
          }
          prefix.reverse();
          return { solution: prefix.concat(tail), nodes, ms: now() - started };
        }
        queue.push(childKey);
      }
    }
    return null;
  }

  function decode(key) {
    if (typeof key !== "string" || key.length !== 14) throw new Error("encoded state must have 14 code units");
    return Array.from(key, (c) => c.charCodeAt(0));
  }

  return {
    moves: moves.slice(), solved, applyMove, applyMoves, fromScramble,
    randomScramble, solve, encode, decode
  };
});
