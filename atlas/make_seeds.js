'use strict';

// Creates atlas/seeds.json for every puzzle module under atlas/puzzles/.
// This is the frozen manifest; do not regenerate/retune it after the frozen
// evaluation unless you also commit the new hash and explain the iteration.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { listPuzzleIds, loadPuzzle } = require('./lib/contract');
const { frozenSeeds, SEED_COUNT } = require('./lib/seeds');

const ids = listPuzzleIds();
const manifest = {
  version: 'atlas-v1',
  protocol: 'puzzle-hl-atlas: generators are deterministic; one frozen instance per (task, seed); the solver only receives the instance; each solution is checked by the task verifier.',
  seed_count: SEED_COUNT,
  tasks: {},
};
for (const id of ids) {
  const p = loadPuzzle(id);
  manifest.tasks[id] = {
    id,
    name: p.name,
    group: p.group,
    seeds: frozenSeeds(id, SEED_COUNT),
    timeout_ms: p.timeoutMs || 10000,
  };
}
const text = JSON.stringify(manifest, null, 2) + '\n';
fs.writeFileSync(path.join(__dirname, 'seeds.json'), text);
const hash = crypto.createHash('sha256').update(text).digest('hex');
fs.writeFileSync(path.join(__dirname, 'SEEDS.sha256'), `${hash}  seeds.json\n`);
console.log(`wrote seeds.json with ${ids.length} tasks x ${SEED_COUNT} seeds; SHA-256 ${hash}`);
