'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { listPuzzleIds, loadPuzzle } = require('./lib/contract');
const { spaceSeeds, SEED_COUNT } = require('./lib/seeds');
const manifest = {
  version: 'atlas-space-generalization-v1',
  protocol: 'Separate space generalization suite. Each included task has 10 fixed seeds. Generators construct reachable states or tilings without calling the tested solver or filtering on solver outcomes. The unchanged independent Atlas verifier decides success. Solver and timeout budgets are inherited from the frozen modules.',
  seed_count: SEED_COUNT,
  not_included: [{ id: 'tangram', reason: 'The unchanged verifier and solver accept only the fixed square target. Starting scatter does not change the task to solve. A broader silhouette contract requires separate verifier and solver work.' }],
  tasks: {},
};
for (const id of listPuzzleIds()) {
  const p = loadPuzzle(id);
  manifest.tasks[id] = {
    id, name: p.name, group: p.group,
    seeds: spaceSeeds(id),
    timeout_ms: p.timeoutMs || 10000,
    generator: `generalization/space/puzzles/${id}.js`,
  };
}
const text = JSON.stringify(manifest, null, 2) + '\n';
fs.writeFileSync(path.join(__dirname, 'seeds.json'), text);
const hash = crypto.createHash('sha256').update(text).digest('hex');
fs.writeFileSync(path.join(__dirname, 'SEEDS.sha256'), `${hash}  seeds.json\n`);
console.log(`wrote space/seeds.json with ${Object.keys(manifest.tasks).length} tasks x ${SEED_COUNT} seeds; SHA-256 ${hash}`);
