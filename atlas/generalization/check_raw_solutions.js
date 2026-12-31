'use strict';

// Additional validation for the Phase 6 through Phase 8 solver changes. Unlike the
// normal harness, which checks the adapter's returned answer, this checks
// EVERY raw solver answer on the frozen and both fixed wide manifests.
// It is separate from the timed benchmark and never changes a solver budget.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const site = require('../lib/site');
const { clone, normalizeVerification } = require('../lib/util');
const caps = {
  doppelblock: 10, haisu: 5, haisuslow: 5, onsen: 20, skyscrapers: 20, yajilin: 20,
  balanceloop: 10, battleship: 10, chocobanana: 10, fillomino: 5, gokigen: 5,
  lits: 100, magnets: 100, nanro: 50, numberlink: 10, nuribou: 80, nurikabe: 80,
  slitherlink: 10, statuepark: 10, stostone: 20, tren: 20, yinyang: 20, kurotto: 100,
};
const ids = Object.keys(caps);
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
      const cap = caps[id];
      assert.ok(solutions.length <= cap, `${suite}/${id}/${seed} exceeded its solution cap`);
      assert.equal(new Set(solutions.map(s => JSON.stringify(s))).size, solutions.length,
        `${suite}/${id}/${seed} returned duplicate solutions`);
      assert.ok(solutions.length, `${suite}/${id}/${seed} returned no solutions`);
      for (const answer of solutions) {
        // The site returns Choco Banana as a flat array. Use the same
        // lossless reshape as the puzzle adapter for every raw solution.
        if (id === 'chocobanana') assert.equal(answer.length, instance.rows * instance.cols);
        const grid = id === 'chocobanana' ? Array.from({ length: instance.rows }, (_, r) =>
          answer.slice(r * instance.cols, (r + 1) * instance.cols)) : answer;
        const verdict = normalizeVerification(puzzle.verify(instance, grid));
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
