'use strict';

// Generalization generator for Shimaguni. The frozen task used four fixed 4x4
// rooms and a fixed 2x2 interior pattern of shaded cells. Here rooms are a
// random connected partition (guillotine rectangles or random growth),
// room counts are a proper colouring of the room-adjacency graph (so touching
// rooms differ), and each room chooses a connected set of that many cells.
// Candidate shaded sets are enumerated per room and chosen by backtracking on
// the room graph with the no-cross-border-touching constraint. Clues are a
// random subset of the rooms.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/shimaguni');
const H = require('../lib/helpers');

function colorRooms(rng, sizes, adjacency, maxColors) {
  const colors = Array(sizes.length).fill(0);
  const order = rng.shuffle(sizes.map((_, i) => i));
  function rec(k) {
    if (k === order.length) return true;
    const room = order[k];
    const used = new Set();
    for (const other of adjacency[room]) if (colors[other]) used.add(colors[other]);
    const options = [];
    for (let c = 1; c <= maxColors; c++) if (!used.has(c) && c <= sizes[room]) options.push(c);
    for (const c of rng.shuffle(options)) {
      colors[room] = c;
      if (rec(k + 1)) return true;
      colors[room] = 0;
    }
    return false;
  }
  return rec(0) ? colors : null;
}

function connectedCandidates(rng, rows, cols, cells, count, cap) {
  if (count === 1) return cells.map((p) => ({ cells: [p], halo: null }));
  const members = new Set(cells);
  const seen = new Set();
  const out = [];
  const attempts = Math.min(800, 80 + cells.length * cells.length);
  for (let attempt = 0; attempt < attempts && out.length < cap; attempt++) {
    const chosen = [rng.pick(cells)];
    const local = new Set(chosen);
    while (chosen.length < count) {
      const frontier = new Set();
      for (const p of chosen) {
        const r = Math.floor(p / cols), c = p % cols;
        for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
          const q = rr * cols + cc;
          if (members.has(q) && !local.has(q)) frontier.add(q);
        }
      }
      if (!frontier.size) break;
      const q = rng.pick([...frontier]);
      chosen.push(q);
      local.add(q);
    }
    if (chosen.length !== count) continue;
    const key = chosen.slice().sort((a, b) => a - b).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ cells: chosen, halo: null });
  }
  return out;
}

function buildBoard(rng, rows, cols, rooms, counts, adjacency) {
  const domains = rooms.map((cells, ri) => {
    const count = counts[ri];
    const list = connectedCandidates(rng, rows, cols, cells, count, 140);
    const inside = new Set(cells);
    for (const cand of list) {
      const halo = new Set();
      for (const p of cand.cells) {
        const r = Math.floor(p / cols), c = p % cols;
        for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
          const q = rr * cols + cc;
          if (!inside.has(q)) halo.add(q);
        }
      }
      cand.halo = halo;
    }
    return rng.shuffle(list);
  });
  if (domains.some((d) => !d.length)) return null;

  // Backtracking over rooms. At each step pick the unassigned room with the
  // fewest candidates compatible with the rooms already assigned.
  const assigned = Array(rooms.length).fill(null);
  const isAdjacent = (a, b) => adjacency[a].has(b);
  function compatible(ri, cand, rj, other) {
    if (!isAdjacent(ri, rj)) return true;
    return !other.cells.some((p) => cand.halo.has(p));
  }
  let nodes = 0;
  function rec(left) {
    if (++nodes > 200000) return false;
    if (!left) return true;
    let best = -1, bestList = null;
    for (let ri = 0; ri < rooms.length; ri++) {
      if (assigned[ri]) continue;
      const list = domains[ri].filter((cand) => {
        for (let rj = 0; rj < rooms.length; rj++) {
          if (rj === ri || !assigned[rj] || !isAdjacent(ri, rj)) continue;
          if (!compatible(ri, cand, rj, assigned[rj])) return false;
        }
        return true;
      });
      if (!list.length) return false;
      if (!bestList || list.length < bestList.length) { best = ri; bestList = list; }
    }
    for (const cand of bestList) {
      assigned[best] = cand;
      if (rec(left - 1)) return true;
      assigned[best] = null;
    }
    return false;
  }
  if (!rec(rooms.length)) return null;
  return assigned;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 120; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const k = rng.range(4, 8);
    let rooms;
    if (rng.bool(0.5)) {
      const boxes = H.splitRectangles(rng, rows, cols, k);
      const owner = H.ownerFromRects(boxes, rows, cols);
      rooms = boxes.map(() => []);
      for (let p = 0; p < rows * cols; p++) rooms[owner[p]].push(p);
    } else {
      const seeds = rng.shuffle(Array.from({ length: rows * cols }, (_, i) => i)).slice(0, k).map((p) => [p]);
      rooms = H.growRegions(rng, rows, cols, seeds).groups;
    }
    const sizes = rooms.map((r) => r.length);
    const roomOf = new Int32Array(rows * cols).fill(-1);
    rooms.forEach((rm, ri) => rm.forEach((p) => { roomOf[p] = ri; }));
    const adjacency = rooms.map(() => new Set());
    for (let p = 0; p < rows * cols; p++) {
      const ri = roomOf[p], r = Math.floor(p / cols), c = p % cols;
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
        const rj = roomOf[rr * cols + cc];
        if (rj !== ri) adjacency[ri].add(rj);
      }
    }
    let counts = null;
    for (const maxColors of [2, 3, 4]) {
      counts = colorRooms(rng, sizes, adjacency, maxColors);
      if (counts) break;
    }
    if (!counts) continue;
    const assigned = buildBoard(rng, rows, cols, rooms, counts, adjacency);
    if (!assigned) continue;

    const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
    for (let ri = 0; ri < rooms.length; ri++) for (const p of assigned[ri].cells) {
      solution[Math.floor(p / cols)][p % cols] = 1;
    }
    const clues = {};
    const clueP = rng.float(0.45, 1);
    for (let ri = 0; ri < rooms.length; ri++) {
      if (rng.bool(clueP)) {
        const p = rng.pick(rooms[ri]);
        clues[`${Math.floor(p / cols)},${p % cols}`] = counts[ri];
      }
    }
    if (!Object.keys(clues).length) {
      const ri = rng.int(rooms.length);
      const p = rng.pick(rooms[ri]);
      clues[`${Math.floor(p / cols)},${p % cols}`] = counts[ri];
    }
    return { instance: { rows, cols, rooms, clues }, solution };
  }
  throw new Error('could not construct a Shimaguni board');
}

module.exports = { ...base, generate };
