'use strict';

const crypto = require('crypto');

// Development seeds: use these while building and debugging a puzzle.
// They are deliberately NOT the frozen evaluation seeds.
const DEV_SEEDS = [11, 23, 37, 53, 71];

const SEED_COUNT = 20;

// Frozen seeds are derived from a public string, so the whole manifest can be
// regenerated and checked. They are frozen once SEEDS.sha256 is committed.
function frozenSeeds(id, count = SEED_COUNT) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const h = crypto.createHash('sha256').update(`puzzle-hl-atlas-v1:${id}:frozen:${i}`).digest();
    // 31-bit positive integer
    out.push(h.readUInt32BE(0) & 0x7fffffff);
  }
  return out;
}

module.exports = { DEV_SEEDS, SEED_COUNT, frozenSeeds };
