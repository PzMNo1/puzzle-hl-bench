'use strict';

// Creates generalization/seeds.json for every widened puzzle module.
// This is a new fixed manifest; it does not touch the frozen atlas/seeds.json.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { listPuzzleIds, loadPuzzle } = require('./lib/contract');
const { wideSeeds, SEED_COUNT, V2_ONLY_IDS } = require('./lib/seeds');

// Keep v1 at its historical 51 tasks. The nine v2-only wide generators are
// added to the separate v2 manifest by make_seeds_v2.js.
const ids = listPuzzleIds().filter((id) => !V2_ONLY_IDS.includes(id));
const manifest = {
  version: 'atlas-generalization-v1',
  protocol: 'Separate generalization suite: each task has 10 fixed seeds; generators construct wide instances without consulting a solver; the solver receives only the instance; the independent task verifier decides success.',
  seed_count: SEED_COUNT,
  // Logic tasks that do not yet have a natural wide generator. They stay on
  // their old constrained generators in the frozen suite and are not part of
  // this new trial count. See AUDIT.md for the specific blocker of each.
  not_included: ['aqre', 'aquapelago', 'heteromino', 'onsen', 'rippleeffect', 'shakashaka', 'shimaguni', 'spiralgalaxies', 'statuepark'],
  tasks: {},
};
for (const id of ids) {
  const p = loadPuzzle(id);
  manifest.tasks[id] = {
    id,
    name: p.name,
    group: p.group,
    seeds: wideSeeds(id, SEED_COUNT),
    timeout_ms: p.timeoutMs || 10000,
    generator: `generalization/puzzles/${id}.js`,
  };
}
const text = JSON.stringify(manifest, null, 2) + '\n';
fs.writeFileSync(path.join(__dirname, 'seeds.json'), text);
const hash = crypto.createHash('sha256').update(text).digest('hex');
fs.writeFileSync(path.join(__dirname, 'SEEDS.sha256'), `${hash}  seeds.json\n`);
console.log(`wrote generalization/seeds.json with ${ids.length} tasks x ${SEED_COUNT} seeds; SHA-256 ${hash}`);
