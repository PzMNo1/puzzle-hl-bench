'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { listPuzzleIds } = require('../lib/contract');
const { spaceSeeds, SEED_COUNT } = require('../lib/seeds');
const dir = path.join(__dirname, '..');
const text = fs.readFileSync(path.join(dir, 'seeds.json'), 'utf8');
const manifest = JSON.parse(text);
const actualHash = crypto.createHash('sha256').update(text).digest('hex');
const recordedHash = fs.readFileSync(path.join(dir, 'SEEDS.sha256'), 'utf8').trim().split(/\s+/)[0];
assert.equal(actualHash, recordedHash);
assert.equal(manifest.version, 'atlas-space-generalization-v1');
assert.equal(manifest.seed_count, SEED_COUNT);
assert.deepEqual(Object.keys(manifest.tasks), listPuzzleIds());
assert.deepEqual(manifest.not_included.map(t => t.id), ['tangram']);
const historicalSeeds = new Set();
for (const file of ['../../seeds.json', '../seeds.json', '../seeds_v2.json']) {
  const m = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  for (const t of Object.values(m.tasks)) for (const seed of t.seeds) historicalSeeds.add(seed);
}
const newSeeds = new Set();
for (const [id, task] of Object.entries(manifest.tasks)) {
  assert.deepEqual(task.seeds, spaceSeeds(id));
  assert.equal(task.seeds.length, 10);
  assert.equal(task.group, 'space');
  const old = require(`../../../puzzles/${id}`);
  assert.equal(task.timeout_ms, old.timeoutMs || 10000);
  for (const seed of task.seeds) {
    assert.equal(historicalSeeds.has(seed), false, `historical seed collision ${seed}`);
    assert.equal(newSeeds.has(seed), false, `new seed collision ${seed}`);
    newSeeds.add(seed);
  }
}
console.log(`space manifest OK, ${newSeeds.size} new fixed seeds, SHA-256 ${actualHash}`);
