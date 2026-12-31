'use strict';

// Shared test body for the generalization generators. For several development
// seeds (never the manifest seeds) it checks that the constructor's reference
// solution verifies, and that at least one tampered solution is rejected.

const assert = require('assert');
const { loadPuzzle } = require('../lib/contract');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, normalizeVerification } = require('../../lib/util');
const site = require('../../lib/site');

function leafPaths(value, prefix, out) {
  if (out.length >= 800) return;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) leafPaths(value[i], prefix.concat(i), out);
  } else if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) leafPaths(value[key], prefix.concat(key), out);
  } else {
    out.push(prefix);
  }
}

function getPath(value, path) {
  let cur = value;
  for (const key of path) cur = cur[key];
  return cur;
}

function setPath(value, path, next) {
  let cur = value;
  for (let i = 0; i < path.length - 1; i++) cur = cur[path[i]];
  cur[path[path.length - 1]] = next;
}

function leafAlternatives(value) {
  if (typeof value === 'boolean') return [!value];
  if (typeof value === 'number') {
    const out = [];
    if (value === 0) out.push(1, -1);
    else if (value === 1) out.push(0, 2);
    else out.push(0, value + 1, value - 1);
    return [...new Set(out)].filter((v) => v !== value);
  }
  if (typeof value === 'string') return [...new Set(['', 'U', 'X', '\u0000'])].filter((v) => v !== value);
  if (value === null) return [0, 1, false];
  return [null, 0];
}

function tampered(puzzle, instance, solution) {
  const paths = [];
  leafPaths(solution, [], paths);
  for (const path of paths) {
    for (const alternative of leafAlternatives(getPath(solution, path))) {
      const candidate = clone(solution);
      setPath(candidate, path, alternative);
      let ok = false;
      try { ok = normalizeVerification(puzzle.verify(instance, candidate)).ok; } catch (_) { /* rejected by throwing */ }
      if (!ok) return candidate;
    }
  }
  // Fallback structural corruptions.
  const fallbacks = [null, {}, [], 'tampered'];
  const copy = clone(solution);
  if (Array.isArray(copy) && copy.length) {
    fallbacks.push(copy.slice(1));
    const swapped = clone(copy);
    [swapped[0], swapped[swapped.length - 1]] = [swapped[swapped.length - 1], swapped[0]];
    fallbacks.push(swapped);
  } else if (copy && typeof copy === 'object') {
    const keys = Object.keys(copy);
    if (keys.length) {
      const dropped = clone(copy);
      delete dropped[keys[0]];
      fallbacks.push(dropped);
    }
  }
  for (const candidate of fallbacks) {
    let ok = false;
    try { ok = normalizeVerification(puzzle.verify(instance, candidate)).ok; } catch (_) { /* rejected */ }
    if (!ok) return candidate;
  }
  return null;
}

module.exports = function run(id) {
  const puzzle = loadPuzzle(id);
  // Prove that generation does not consult a site solver. The stub counts
  // any attempted call; the real solver is restored afterwards.
  const originalSolver = site.solver;
  let solverCalls = 0;
  site.solver = () => { solverCalls++; throw new Error('generation called a site solver'); };
  try {
    for (const seed of DEV_SEEDS.slice(0, 3)) {
      const generated = puzzle.generate(seed);
      assert.ok(generated && generated.instance && generated.solution, `${id}: generate(${seed}) returned no instance/solution`);
      const verdict = normalizeVerification(puzzle.verify(generated.instance, generated.solution));
      assert.ok(verdict.ok, `${id}: generated solution for seed ${seed} rejected: ${verdict.reason || 'no reason'}`);
      // A generator must be a deterministic function of its seed.
      const again = puzzle.generate(seed);
      assert.strictEqual(JSON.stringify(again.instance), JSON.stringify(generated.instance), `${id}: instance is not deterministic for seed ${seed}`);
      assert.strictEqual(JSON.stringify(again.solution), JSON.stringify(generated.solution), `${id}: solution is not deterministic for seed ${seed}`);
      const bad = tampered(puzzle, generated.instance, generated.solution);
      assert.ok(bad, `${id}: could not construct a tampered solution that the verifier rejects (seed ${seed})`);
      let rejected = false;
      try { rejected = !normalizeVerification(puzzle.verify(generated.instance, bad)).ok; } catch (_) { rejected = true; }
      assert.ok(rejected, `${id}: tampered solution was accepted (seed ${seed})`);
    }
  } finally {
    site.solver = originalSolver;
  }
  assert.strictEqual(solverCalls, 0, `${id}: generation attempted to call a site solver`);
};
