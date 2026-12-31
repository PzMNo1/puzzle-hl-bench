'use strict';

// Additional validation for the six Phase 6 solver changes. Unlike the
// normal harness, which checks the adapter's returned answer, this checks
// EVERY raw solver answer on the frozen and both fixed wide manifests.
// It is separate from the timed benchmark and never changes a solver budget.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const site = require('../lib/site');
const { clone, normalizeVerification } = require('../lib/util');
const ids = ['doppelblock', 'haisu', 'haisuslow', 'onsen', 'skyscrapers', 'yajilin'];
const suites = [
  ['frozen', '../seeds.json', '../puzzles'],
  ['v1', 'seeds.json', './puzzles'],
  ['v2', 'seeds_v2.json', './puzzles'],
];
const results = [];
for (const [suite, file, directory] of suites) {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));
  for (const id of ids) {
    if (!manifest.tasks[id]) continue;
    const puzzle = require(path.join(__dirname, directory, id));
    let solutionCount = 0, maxMs = 0, timedOut = 0;
    for (const seed of manifest.tasks[id].seeds) {
      const { instance, solution } = puzzle.generate(seed);
      assert.ok(normalizeVerification(puzzle.verify(instance, solution)).ok, `${suite}/${id}/${seed} reference rejected`);
      const start = performance.now();
      const raw = site.solver(puzzle.siteSolver)(clone(instance));
      maxMs = Math.max(maxMs, performance.now() - start);
      if (raw.timeout) timedOut++;
      const solutions = Array.isArray(raw) ? raw : raw.solutions;
      assert.ok(!raw.timeout, `${suite}/${id}/${seed} timed out`);
      const cap = id === 'doppelblock' ? 10 : ['haisu', 'haisuslow'].includes(id) ? 5 : 20;
      assert.ok(solutions.length <= cap, `${suite}/${id}/${seed} exceeded its solution cap`);
      assert.equal(new Set(solutions.map(s => JSON.stringify(s))).size, solutions.length,
        `${suite}/${id}/${seed} returned duplicate solutions`);
      assert.ok(solutions.length, `${suite}/${id}/${seed} returned no solutions`);
      for (const answer of solutions) {
        const verdict = normalizeVerification(puzzle.verify(instance, answer));
        assert.ok(verdict.ok, `${suite}/${id}/${seed} raw solution rejected: ${verdict.reason}`);
      }
      solutionCount += solutions.length;
    }
    results.push({ suite, id, trials: manifest.tasks[id].seeds.length, solutions_checked: solutionCount,
      invalid_solutions: 0, timeouts: timedOut, max_solve_ms: maxMs });
    console.log(`${suite} ${id} ${solutionCount} raw solutions verified`);
  }
}
const record = { generated_at: new Date().toISOString(), results,
  total_trials: results.reduce((sum, r) => sum + r.trials, 0),
  total_solutions_checked: results.reduce((sum, r) => sum + r.solutions_checked, 0),
  total_invalid_solutions: 0 };
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(record, null, 2) + '\n');
console.log(`Verified ${record.total_solutions_checked} raw solutions in ${record.total_trials} trials`);
