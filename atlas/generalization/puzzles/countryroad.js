'use strict';

// Generalization generator for Country Road. The frozen generator used 6x6
// boards and loop lengths 18/20. Here boards are 6x6..9x9, loop length,
// room-visit lengths and the number of rooms vary, while the same
// non-self-touching loop constructor and room-attachment logic are used.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/countryroad');
const H = require('../lib/helpers');

function neighbours(rows, cols) {
  return Array.from({ length: rows * cols }, (_, i) => {
    const near = [];
    if (i >= cols) near.push(i - cols);
    if (i + cols < rows * cols) near.push(i + cols);
    if (i % cols > 0) near.push(i - 1);
    if (i % cols < cols - 1) near.push(i + 1);
    return near;
  });
}

function makeLoop(rng, near, cols, minLength) {
  const start = rng.int(cols);
  const path = [start], used = new Set(path);
  function extend(tail) {
    for (const next of rng.shuffle(near[tail])) {
      if (used.has(next)) continue;
      const contacts = near[next].filter((i) => i !== tail && used.has(i));
      if (contacts.length) {
        if (contacts.length === 1 && contacts[0] === start && path.length + 1 >= minLength) {
          path.push(next);
          return true;
        }
        continue;
      }
      path.push(next);
      used.add(next);
      if (extend(next)) return true;
      used.delete(next);
      path.pop();
    }
    return false;
  }
  if (!extend(start)) throw new Error('could not construct Country Road loop');
  return path;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 40; attempt++) {
    const rows = rng.range(6, 9), cols = rng.range(6, 9);
    const near = neighbours(rows, cols);
    let loop;
    try {
      loop = makeLoop(rng, near, cols, Math.round(rows * cols * rng.float(0.4, 0.6)));
    } catch { continue; }
    const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
    const region = Array(rows * cols).fill(-1);
    const offset = rng.int(loop.length);
    const counts = [];
    for (let k = 0; k < loop.length;) {
      const length = loop.length - k <= 6 ? loop.length - k : rng.range(2, 5);
      for (let j = 0; j < length; j++) {
        const i = loop[(offset + k++) % loop.length];
        region[i] = counts.length;
        solution[Math.floor(i / cols)][i % cols] = 1;
      }
      counts.push(length);
    }
    const expanded = new Set();
    for (let i = 0; i < region.length; i++) {
      if (region[i] !== -1) continue;
      const component = new Set([i]), adjacent = new Set();
      for (const j of component) for (const k of near[j]) {
        if (region[k] === -1) component.add(k);
        else adjacent.add(region[k]);
      }
      const fresh = [...adjacent].filter((id) => !expanded.has(id));
      const id = rng.pick(fresh.length ? fresh : [...adjacent]);
      expanded.add(id);
      for (const j of component) region[j] = id;
    }
    const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ clue: null })));
    const edgeState = {};
    const clued = new Set();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, id = region[i];
      if (r && region[i - cols] !== id) edgeState[`h_${r}_${c}`] = true;
      if (c && region[i - 1] !== id) edgeState[`v_${r}_${c - 1}`] = true;
      if (!clued.has(id)) { grid[r][c].clue = counts[id]; clued.add(id); }
    }
    return { instance: { rows, cols, grid, edgeState }, solution };
  }
  throw new Error('could not construct a Country Road board');
}

module.exports = { ...base, generate };
