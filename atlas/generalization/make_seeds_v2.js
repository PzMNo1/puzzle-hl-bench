'use strict';

// Creates generalization/seeds_v2.json for all 60 logic tasks. This is a new,
// separately versioned manifest; it does not touch the historical v1
// generalization/seeds.json or the frozen atlas/seeds.json.
//
// Each task has 10 SHA-256-derived seeds under the v2 namespace. The nine
// tasks added in Phase 3 now have valid wide generators, so not_included is
// empty. Construction and verification rules are the same as v1: generators
// never consult a solver, and the independent task verifier decides success.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { listPuzzleIds, loadPuzzle } = require('./lib/contract');
const { wideSeedsV2, SEED_COUNT } = require('./lib/seeds');

const ids = listPuzzleIds();
const manifest = {
  version: 'atlas-generalization-v2',
  protocol: 'Separate generalization suite (v2): all 60 logic tasks, 10 fixed seeds each; generators construct wide instances without consulting a solver; the solver receives only the instance; the independent task verifier decides success.',
  seed_count: SEED_COUNT,
  not_included: [],
  tasks: {},
};
for (const id of ids) {
  const p = loadPuzzle(id);
  manifest.tasks[id] = {
    id,
    name: p.name,
    group: p.group,
    seeds: wideSeedsV2(id, SEED_COUNT),
    timeout_ms: p.timeoutMs || 10000,
    generator: `generalization/puzzles/${id}.js`,
  };
}
const text = JSON.stringify(manifest, null, 2) + '\n';
fs.writeFileSync(path.join(__dirname, 'seeds_v2.json'), text);
const hash = crypto.createHash('sha256').update(text).digest('hex');
fs.writeFileSync(path.join(__dirname, 'SEEDS_v2.sha256'), `${hash}  seeds_v2.json\n`);
console.log(`wrote generalization/seeds_v2.json with ${ids.length} tasks x ${SEED_COUNT} seeds; SHA-256 ${hash}`);
