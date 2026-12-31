'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spaceSeeds, DEV_SEEDS } = require('../lib/seeds');
const { normalizeVerification } = require('../../../lib/util');
module.exports = function check(id) {
  const puzzle = require(`../puzzles/${id}`);
  const original = require(`../../../puzzles/${id}`);
  assert.equal(puzzle.verify, original.verify, 'verifier must be the unchanged original function');
  assert.equal(puzzle.solve, original.solve, 'solver must be the unchanged original function');
  assert.equal(puzzle.timeoutMs, original.timeoutMs, 'timeout budget must be unchanged');
  // If a generator reaches for the original module's generator or solver,
  // fail immediately. Construction is checked before any solver is invoked.
  const savedGenerate = original.generate, savedSolve = original.solve;
  original.generate = () => { throw new Error('original generator called by wide generator'); };
  original.solve = () => { throw new Error('solver called by wide generator'); };
  const unique = new Set(), solutions = new Set(), sizes = new Set(), counts = new Set();
  let lockedSquare1 = 0;
  const cases = [];
  try {
    for (const seed of [...spaceSeeds(id), ...DEV_SEEDS]) {
      const generated = puzzle.generate(seed);
      assert.deepEqual(puzzle.generate(seed), generated, `seed ${seed} is nondeterministic`);
      assert.deepEqual(Object.keys(generated).sort(), ['instance', 'solution']);
      const result = normalizeVerification(puzzle.verify(generated.instance, generated.solution));
      assert.ok(result.ok, `seed ${seed}: ${result.reason}`);
      assert.equal('solution' in generated.instance, false, 'instance leaks reference solution');
      assert.equal('scramble' in generated.instance, false, 'instance leaks scramble');
      assert.equal('history' in generated.instance, false, 'instance leaks history');
      unique.add(JSON.stringify(generated.instance));
      solutions.add(JSON.stringify(id === 'pentomino' ? generated.solution.slice().sort((a, b) => a.pieceId.localeCompare(b.pieceId)) : generated.solution));
      cases.push(generated);
      if (id === 'huarongdao') sizes.add(generated.instance.size);
      if (id === 'pentomino') counts.add(generated.instance.fixed.length);
      if (id === 'square1full') {
        const { top, bottom } = generated.instance;
        const cutsClear = a => a[0].id !== a[11].id && a[5].id !== a[6].id;
        if (!cutsClear(top) || !cutsClear(bottom)) lockedSquare1++;
      }
      if (id === 'rubiksclock') for (const side of ['front', 'back']) assert.ok(generated.instance[side].every(x => Number.isInteger(x) && x >= 0 && x < 12));
    }
  } finally { original.generate = savedGenerate; original.solve = savedSolve; }
  assert.equal(unique.size, 15, 'every fixed and development seed should produce a distinct instance');
  if (id === 'huarongdao') assert.deepEqual([...sizes].sort(), [3, 4, 5]);
  if (id === 'pentomino') { assert.ok(solutions.size > 4, 'tilings should exceed the four old symmetries'); assert.ok([...counts].some(x => x < 2 || x > 5), 'fixed-piece counts should exceed the old range'); }
  if (id === 'square1full') assert.ok(lockedSquare1 > 0, 'include states whose final cuts cross corners');
  // Invalid solution rejection remains the original verifier's responsibility.
  const example = cases.find(g => !normalizeVerification(puzzle.verify(g.instance, id === 'rubikscube' ? '' : [])).ok);
  assert.ok(example, 'need an unsolved diagnostic instance');
  console.log(`${id} generator OK, ${unique.size} distinct instances and ${solutions.size} reference solutions`);
};
