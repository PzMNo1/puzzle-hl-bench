'use strict';

// Regression cases taken from the separate generalization suite. Each case
// previously made the vendored site solver return a solution that violated a
// rule, or report "no solution" despite a valid board. The helper checks
// every solution the raw site solver returns, not only the first one.

const assert = require('node:assert/strict');
const site = require('../lib/site');
const { clone, normalizeVerification } = require('../lib/util');

function checkWideRegressions(puzzle, id, seeds) {
  const wide = require(`../generalization/puzzles/${id}`);
  for (const seed of seeds) {
    const generated = wide.generate(seed);
    assert.equal(puzzle.verify(generated.instance, generated.solution).ok, true,
      `${id} wide generator produced an invalid regression board for seed ${seed}`);
    const raw = site.solver(puzzle.siteSolver)(clone(generated.instance));
    assert.ok(raw && typeof raw === 'object',
      `${id} site solver returned no result for wide regression seed ${seed}`);
    assert.equal(raw.timeout, false,
      `${id} site solver timed out on wide regression seed ${seed}`);
    assert.ok(raw && Array.isArray(raw.solutions) && raw.solutions.length > 0,
      `${id} site solver found no solution for wide regression seed ${seed}`);
    for (const solution of raw.solutions) {
      const verdict = normalizeVerification(puzzle.verify(generated.instance, solution));
      assert.equal(verdict.ok, true,
        `${id} site solver returned an invalid solution for wide regression seed ${seed}: ${verdict.reason || 'no reason'}`);
    }
  }
}

function checkWideSolvable(puzzle, id, seeds) {
  const wide = require(`../generalization/puzzles/${id}`);
  for (const seed of seeds) {
    const generated = wide.generate(seed);
    assert.equal(puzzle.verify(generated.instance, generated.solution).ok, true,
      `${id} wide generator produced an invalid regression board for seed ${seed}`);
    const solved = puzzle.solve(clone(generated.instance));
    const verdict = normalizeVerification(puzzle.verify(generated.instance, solved));
    assert.equal(verdict.ok, true,
      `${id} site solver failed on wide performance regression seed ${seed}: ${verdict.reason || 'no reason'}`);
  }
}

module.exports = { checkWideRegressions, checkWideSolvable };
