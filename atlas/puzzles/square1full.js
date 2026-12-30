'use strict';

const { makeRng } = require('../lib/rng');

const EDGE_COLORS = ['#19d27f', '#ff4d5e', '#2688ff', '#ff9f2e',
  '#48d6c8', '#9f7cff', '#ff6b8a', '#40e0ff'];

function createSolvedLayer(prefix, faceColor, offset) {
  const layer = [];
  for (let i = 0; i < 8; i++) {
    const size = i % 2 ? 1 : 2;
    const type = size === 2 ? 'corner' : 'edge';
    const id = prefix + (size === 2 ? 'C' : 'E') + (1 + Math.floor(i / 2));
    const sideColor = EDGE_COLORS[(offset + i) % 8];
    for (let part = 0; part < size; part++) {
      layer.push({ id, type, part, size, faceColor, sideColor, shapeAngle: 0 });
    }
  }
  return layer;
}

const SOLVED = {
  top: createSolvedLayer('U', '#f4f7fb', 0),
  bottom: createSolvedLayer('D', '#ffd84a', 4),
};
const PIECES = new Map([...SOLVED.top, ...SOLVED.bottom].map(u => [u.id, u]));

function validate(instance) {
  const seen = new Set();
  for (const name of ['top', 'bottom']) {
    const layer = instance?.[name];
    if (!Array.isArray(layer) || layer.length !== 12) throw new Error(name + ' needs 12 units');
    for (let i = 0; i < 12; i++) {
      const u = layer[i];
      const piece = PIECES.get(u?.id);
      if (!piece || u.type !== piece.type || !Number.isInteger(u.part) || u.part < 0 || u.part >= piece.size ||
          u.faceColor !== piece.faceColor || u.sideColor !== piece.sideColor ||
          (u.size !== undefined && u.size !== piece.size)) {
        throw new Error('invalid piece or colour at ' + name + '[' + i + ']');
      }
      if (u.shapeAngle !== undefined && (!Number.isInteger(u.shapeAngle) || u.shapeAngle % 30 ||
          u.shapeAngle < 0 || u.shapeAngle >= 360)) throw new Error('invalid shape angle');
      const key = u.id + u.part;
      if (seen.has(key)) throw new Error('duplicate unit of ' + u.id);
      seen.add(key);
      // A corner reverses exactly when it crosses layers, even across the 11/0 seam.
      if (u.type === 'corner' && u.part === 0) {
        const home = u.id[0] === (name === 'top' ? 'U' : 'D');
        const other = layer[(i + (home ? 1 : 11)) % 12];
        if (other?.id !== u.id || other.part !== 1) throw new Error('split or reversed corner ' + u.id);
      }
    }
  }
}

function isSolved(state) {
  return ['top', 'bottom'].every(name => state[name].every((u, i) => {
    const goal = SOLVED[name][i];
    return u.id === goal.id && u.part === goal.part &&
      u.faceColor === goal.faceColor && u.sideColor === goal.sideColor;
  }));
}

function normalize(n) {
  const shift = (n % 12 + 12) % 12;
  return shift > 6 ? shift - 12 : shift;
}
function turn(top, bottom) {
  return { type: 'turn', top: normalize(top), bottom: normalize(bottom) };
}
function inverse(move) {
  return move.type === 'slash' ? { type: 'slash' } : turn(-move.top, -move.bottom);
}
function rotate(layer, amount) {
  const shift = (12 + amount % 12) % 12;
  return layer.slice(12 - shift).concat(layer.slice(0, 12 - shift));
}
function hasCuts(layer) {
  return layer[0].id !== layer[11].id && layer[5].id !== layer[6].id;
}
function legalTurns(layer) {
  const choices = [];
  for (let n = -5; n <= 6; n++) if (hasCuts(rotate(layer, n))) choices.push(n);
  return choices;
}
function applyTurn(state, top, bottom) {
  function spin(layer, amount) {
    const delta = normalize(amount) * 30;
    return rotate(layer, amount).map(u => ({ ...u, shapeAngle: ((u.shapeAngle ?? 0) + delta + 360) % 360 }));
  }
  return { top: spin(state.top, top), bottom: spin(state.bottom, bottom) };
}
function applySlash({ top, bottom }) {
  if (!hasCuts(top) || !hasCuts(bottom)) throw new Error('slash cuts a corner');
  function front(layer) {
    return layer.slice(0, 6).reverse().map(u => ({ ...u, shapeAngle: (540 - (u.shapeAngle ?? 0)) % 360 }));
  }
  return { top: front(bottom).concat(top.slice(6)), bottom: front(top).concat(bottom.slice(6)) };
}
function applyMove(state, move) {
  if (move?.type === 'slash') return applySlash(state);
  if (move?.type !== 'turn') throw new Error('expected a turn or slash');
  if (!Number.isSafeInteger(move.top) || !Number.isSafeInteger(move.bottom)) throw new Error('expected integer turns');
  return applyTurn(state, move.top, move.bottom);
}

function generate(seed) {
  const rng = makeRng(seed);
  let state = structuredClone(SOLVED);
  const scramble = [];
  for (let i = 0; i < 10; i++) {
    const top = rng.pick(legalTurns(state.top));
    const bottom = rng.pick(legalTurns(state.bottom));
    if (top || bottom) {
      state = applyTurn(state, top, bottom);
      scramble.push(turn(top, bottom));
    }
    state = applySlash(state);
    scramble.push({ type: 'slash' });
  }
  return { instance: state, solution: scramble.reverse().map(inverse) };
}

function verify(instance, solution) {
  try { validate(instance); } catch (e) { return { ok: false, reason: 'invalid instance: ' + e.message }; }
  if (!Array.isArray(solution)) return { ok: false, reason: 'expected an array of moves' };
  let state = instance;
  try {
    for (const move of solution) state = applyMove(state, move);
  } catch (e) {
    return { ok: false, reason: 'illegal move: ' + e.message };
  }
  return isSolved(state) ? { ok: true } : { ok: false, reason: 'pieces are out of position' };
}

// Solver. Work only at alignments where both cuts are clear. Reading one
// unit per piece then gives a linear order of all 16 pieces. For a fixed
// shape each move permutes these positions independently of their labels,
// so its effect on permutation parity also depends only on the shape.
function shapeKey({ top, bottom }) {
  const ids = [];
  let shape = 0, parity = 0;
  for (const unit of top.concat(bottom)) {
    if (unit.part !== 0) continue;
    shape = (shape << 1) | (unit.type === 'corner' ? 1 : 0);
    for (const id of ids) if (id > unit.id) parity ^= 1;
    ids.push(unit.id);
  }
  return (shape << 1) | parity;
}

// Reverse BFS. All cut-aligned rotations of a state have the same set of
// turn neighbours. Expand that set once, and skip immediate slash reversals.
function buildShapeTable() {
  const goal = shapeKey(SOLVED);
  const table = new Map([[goal, null]]);
  const expanded = new Set();
  const queue = [[goal, SOLVED]];
  for (const [parent, state] of queue) {
    function visit(move, next) {
      const key = shapeKey(next);
      if (move.type === 'turn') expanded.add(key);
      if (table.has(key)) return;
      table.set(key, { parent, moves: [inverse(move)] });
      queue.push([key, next]);
    }
    if (table.get(parent)?.moves[0].type !== 'slash') visit({ type: 'slash' }, applySlash(state));
    if (expanded.has(parent)) continue;
    // These representatives need only the unit order, so skip rendering angles.
    const rotations = layer => legalTurns(layer).map(n => [n, rotate(layer, n)]);
    const bottoms = rotations(state.bottom);
    for (const [x, top] of rotations(state.top)) {
      for (const [y, bottom] of bottoms) {
        visit(turn(x, y), { top, bottom });
      }
    }
  }
  if (table.size !== 2 * 3678) throw new Error('incomplete shape and parity table');
  return table;
}

// In cube shape (corner, edge repeated), each permutation has eight slots.
// Part 0 identifies a corner regardless of its current layer.
function order({ top, bottom }, type) {
  const result = [];
  for (const u of top.concat(bottom)) {
    if (u.type === type && u.part === 0) result.push(Number(u.id[2]) - 1 + (u.id[0] === 'D' ? 4 : 0));
  }
  return result;
}

// Three bits per slot, with slot 0 in the most significant three bits.
function pack(slots) {
  return slots.reduce((key, slot) => (key << 3) | slot, 0);
}

function permutationTable(type, sequences, expectedSize) {
  // Derive slot permutations by actually executing the sequences on solved units.
  const generators = new Map();
  for (const moves of sequences) {
    const state = moves.reduce(applyMove, SOLVED);
    const slots = order(state, type);
    if (shapeKey(state) !== shapeKey(SOLVED) ||
        (type === 'edge' && pack(order(state, 'corner')) !== pack(order(SOLVED, 'corner')))) {
      throw new Error('invalid ' + type + ' generator');
    }
    if (generators.has(pack(slots))) continue;
    generators.set(pack(slots), {
      shifts: slots.map(i => 3 * (7 - i)),
      moves: simplify(moves.slice().reverse().map(inverse)),
    });
  }
  const table = new Map([[pack(order(SOLVED, type)), null]]);
  for (const parent of table.keys()) {
    if (table.size === expectedSize) break;
    for (const { shifts, moves } of generators.values()) {
      let key = 0;
      for (const shift of shifts) key = (key << 3) | ((parent >>> shift) & 7);
      if (!table.has(key)) table.set(key, { parent, moves });
    }
  }
  if (table.size !== expectedSize) throw new Error('incomplete ' + type + ' permutation table');
  return table;
}

function conjugate(setup, moves) {
  return [...setup, ...moves, ...setup.slice().reverse().map(inverse)];
}

function buildTables() {
  // Offsetting either layer by one unit makes the two front halves match
  // after reflection. A and B swap the same corners but different edges.
  const slash = [{ type: 'slash' }];
  const a = conjugate([turn(0, 1)], slash);
  const b = conjugate([turn(1, 0)], slash);
  const pair = a.concat(b);
  const shifted = conjugate([turn(-3, 0)], a);
  const secondPair = conjugate(shifted, pair);
  const corners = [a], edges = [];
  for (let i = 0; i < 12; i += 3) {
    for (let j = 0; j < 12; j += 3) {
      const setup = [turn(i, j)];
      if (i || j) corners.push(setup);
      edges.push(conjugate(setup, pair), conjugate(setup, secondPair));
    }
  }
  // The shape phase fixes total parity. Cube moves preserve it, so once
  // corners are solved only an even edge permutation remains. Both edge
  // generators fix every corner, as do all their conjugates.
  return {
    shapes: buildShapeTable(),
    corners: permutationTable('corner', corners, 40320),
    edges: permutationTable('edge', edges, 20160),
  };
}

function path(table, key) {
  if (!table.has(key)) throw new Error('unreachable Square-1 state');
  const moves = [];
  for (let step = table.get(key); step; step = table.get(step.parent)) moves.push(...step.moves);
  return moves;
}

function simplify(moves) {
  const result = [];
  for (const move of moves) {
    const prev = result.at(-1);
    if (move.type === 'slash') {
      if (prev?.type === 'slash') result.pop();
      else result.push({ type: 'slash' });
    } else {
      const last = prev?.type === 'turn' ? result.pop() : { top: 0, bottom: 0 };
      const merged = turn(last.top + move.top, last.bottom + move.bottom);
      if (merged.top || merged.bottom) result.push(merged);
    }
  }
  return result;
}

let tables;
function solve(instance) {
  validate(instance);
  if (isSolved(instance)) return [];
  tables ??= buildTables();
  let state = instance;
  const moves = [];
  function play(sequence) {
    state = sequence.reduce(applyMove, state);
    moves.push(...sequence);
  }
  if (!hasCuts(state.top) || !hasCuts(state.bottom)) {
    play([turn(legalTurns(state.top)[0], legalTurns(state.bottom)[0])]);
  }
  play(path(tables.shapes, shapeKey(state)));
  play(path(tables.corners, pack(order(state, 'corner'))));
  moves.push(...path(tables.edges, pack(order(state, 'edge'))));
  return simplify(moves);
}

module.exports = {
  id: 'square1full',
  name: 'Square-1 (full solve)',
  group: 'space',
  siteSolver: null,
  source: 'spacepuzzle/squreonemofang/squreonemofang.js',
  rules: 'Turn either or both 12-unit layers in 30-degree steps. A slash swaps and reverses their first six units and may only cut between pieces. Restore every corner and edge to its original position, orientation and colours.',
  rulesZh: '上下两层各有 12 格，可按 30 度的倍数转动。切线不穿过角块时可用 / 将两层的前 6 格反序互换，目标是还原所有角块和棱块的位置、朝向与颜色。',
  generate,
  solve,
  verify,
  notes: 'The atlas solver uses reverse BFS for shape and parity, then for corner and edge permutations. It uses only the two layers and does not require the site’s move history.',
};
