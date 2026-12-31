'use strict';

// Generalization generator for Nanro. The frozen module returned a constant
// 3x3 board (a duplicate function definition shadowed the larger attempt).
// Here rooms are a random partition, room counts are a proper colouring of
// the room-adjacency graph (so touching rooms differ), and a connected
// shading with those counts and no 2x2 filled block is found by a bounded
// random growth search.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/nanro');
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

function findShading(rng, rows, cols, owner, counts, budget) {
  const N = rows * cols;
  const filled = Array(N).fill(false);
  const remainingInRoom = counts.slice();
  let remaining = counts.reduce((a, b) => a + b, 0);
  let nodes = 0;
  function creates2x2(cell) {
    const r = Math.floor(cell / cols), c = cell % cols;
    for (let y = r - 1; y <= r; y++) for (let x = c - 1; x <= c; x++) {
      if (y < 0 || x < 0 || y + 1 >= rows || x + 1 >= cols) continue;
      let all = true;
      for (let yy = y; yy <= y + 1 && all; yy++) for (let xx = x; xx <= x + 1 && all; xx++) {
        const q = yy * cols + xx;
        if (!(filled[q] || q === cell)) all = false;
      }
      if (all) return true;
    }
    return false;
  }
  function frontier() {
    const set = new Set();
    for (let i = 0; i < N; i++) if (filled[i]) {
      const r = Math.floor(i / cols), c = i % cols;
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
        const q = rr * cols + cc;
        if (!filled[q] && remainingInRoom[owner[q]] > 0) set.add(q);
      }
    }
    return [...set];
  }
  function rec() {
    if (++nodes > budget) throw new Error('budget');
    if (remaining === 0) return true;
    const options = frontier();
    for (const cell of rng.shuffle(options)) {
      const room = owner[cell];
      if (remainingInRoom[room] <= 0 || creates2x2(cell)) continue;
      filled[cell] = true; remainingInRoom[room]--; remaining--;
      if (rec()) return true;
      filled[cell] = false; remainingInRoom[room]++; remaining++;
    }
    return false;
  }
  for (let attempt = 0; attempt < 60; attempt++) {
    const start = rng.int(N), room = owner[start];
    if (remainingInRoom[room] <= 0) continue;
    filled[start] = true; remainingInRoom[room]--; remaining--;
    try {
      if (rec()) return filled;
    } catch (error) {
      if (error.message !== 'budget') throw error;
      return null;
    }
    filled[start] = false; remainingInRoom[room]++; remaining++;
  }
  return null;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 120; attempt++) {
    const rows = rng.range(5, 8), cols = rng.range(5, 8);
    // Seed a set of connected regions and grow each through its own frontier.
    // Unlike guillotine cuts this admits connected, non-rectangular rooms while
    // retaining the same border-array contract.
    const roomCount = rng.range(4, 8);
    const seeds = rng.shuffle(Array.from({ length: rows * cols }, (_, i) => i))
      .slice(0, roomCount).map(cell => [cell]);
    const { owner, groups: rooms } = H.growRegions(rng, rows, cols, seeds);
    const sizes = rooms.map(cells => cells.length);
    const adjacency = rooms.map(() => new Set());
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = owner[r * cols + c];
      for (const [rr, cc] of [[r + 1, c], [r, c + 1]]) {
        if (rr >= rows || cc >= cols) continue;
        const b = owner[rr * cols + cc];
        if (a !== b) { adjacency[a].add(b); adjacency[b].add(a); }
      }
    }
    for (const maxColors of [2, 3, 4]) {
      const counts = colorRooms(rng, sizes, adjacency, maxColors);
      if (!counts) continue;
      const filled = findShading(rng, rows, cols, owner, counts, 300000);
      if (!filled) continue;
      const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
        const cell = r * cols + c;
        return filled[cell] ? counts[owner[cell]] : 0;
      }));
      const { hBorders, vBorders } = H.bordersBelow(owner, rows, cols);
      const clues = {};
      for (let room = 0; room < rooms.length; room++) {
        const cells = [];
        for (let i = 0; i < rows * cols; i++) if (owner[i] === room) cells.push(i);
        const cell = rng.pick(cells);
        clues[`${Math.floor(cell / cols)},${cell % cols}`] = counts[room];
      }
      return { instance: { rows, cols, hBorders, vBorders, clues }, solution };
    }
  }
  throw new Error('could not construct a Nanro board');
}

module.exports = { ...base, generate };
