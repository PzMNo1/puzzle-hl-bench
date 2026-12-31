'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/ncells');
const wide = require('../generalization/puzzles/ncells');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone } = require('../lib/util');
const site = require('../lib/site');

// The development seeds exercise the frozen 3x3 / regionSize 9 instance.
for (const seed of DEV_SEEDS) {
  const g = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(g.instance, g.solution).ok, true, 'generated solution rejected for seed ' + seed);
  const got = puzzle.solve(g.instance);
  assert.strictEqual(puzzle.verify(g.instance, got).ok, true, 'solver solution rejected for seed ' + seed);
  const bad = clone(g.solution);
  bad.vB[0][0] = true;
  bad.vB[1][0] = true;
  bad.vB[2][0] = true;
  assert.strictEqual(puzzle.verify(g.instance, bad).ok, false, 'tampered solution accepted');
}

// Number of cells that are not the first row-major cell of their region and
// have no earlier (above/left) neighbor in that region. Such cells cannot be
// represented by the old "join an already adjacent region" search, so a
// reference partition with a positive count is a U-shape/Hamiltonian-path
// completeness case. The old site solver returned "no solution" for the two
// v2 seeds 920146654 and 1622457773, and timed out for the other seeds below.
function nonMonotoneCells(instance, solution) {
  const R = instance.rows, C = instance.cols, s = solution;
  const region = Array.from({ length: R }, () => Array(C).fill(-1));
  const regions = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (region[r][c] >= 0) continue;
    const id = regions.length, cells = [], queue = [[r, c]];
    region[r][c] = id;
    while (queue.length) {
      const [a, b] = queue.pop();
      cells.push(a * C + b);
      const go = (x, y, blocked) => {
        if (x >= 0 && x < R && y >= 0 && y < C && region[x][y] < 0 && !blocked) {
          region[x][y] = id;
          queue.push([x, y]);
        }
      };
      go(a - 1, b, a > 0 && s.hB[a - 1][b]);
      go(a + 1, b, a < R - 1 && s.hB[a][b]);
      go(a, b - 1, b > 0 && s.vB[a][b - 1]);
      go(a, b + 1, b < C - 1 && s.vB[a][b]);
    }
    regions.push(cells);
  }
  let count = 0;
  for (const cells of regions) {
    const set = new Set(cells), first = Math.min(...cells);
    for (const p of cells) {
      if (p === first) continue;
      const r = Math.floor(p / C), c = p % C;
      const earlier = (r > 0 && set.has(p - C)) || (c > 0 && set.has(p - 1));
      if (!earlier) count++;
    }
  }
  return count;
}

const uShapeSeeds = [
  920146654,  // v2, reference verifies; old solver falsely reported no solution
  1622457773, // v2, reference verifies; old solver falsely reported no solution
  1232550134, // v2, old solver timed out
  1713233677, // v2, old solver timed out
  313024353,  // v1, old solver timed out
];
for (const seed of uShapeSeeds) {
  const g = wide.generate(seed);
  assert.strictEqual(puzzle.verify(g.instance, g.solution).ok, true, `U-shape reference for seed ${seed} is invalid`);
  assert.ok(nonMonotoneCells(g.instance, g.solution) > 0, `seed ${seed} does not contain a non-monotone region`);
  const raw = site.solver(puzzle.siteSolver)(clone(g.instance));
  assert.strictEqual(raw.timeout, false, `Ncells solver timed out for U-shape seed ${seed}`);
  assert.ok(raw.solutions.length > 0, `Ncells solver found no solution for U-shape seed ${seed}`);
  for (const s of raw.solutions) {
    const verdict = puzzle.verify(g.instance, s);
    assert.strictEqual(verdict.ok, true, `Ncells solver returned an invalid solution for seed ${seed}: ${verdict.reason}`);
  }
}

console.log('ncells tests OK');
