'use strict';

const crypto = require('crypto');

// Development seeds for the wide generators. They are NOT the seeds in
// generalization/seeds.json (the fixed generalization manifest).
const DEV_SEEDS = [101, 202, 303, 404, 505];

const SEED_COUNT = 10;

// Tasks that only have a wide generator in the v2 suite. They are excluded
// when the historical v1 manifest (51 tasks) is regenerated.
const V2_ONLY_IDS = ['aqre', 'aquapelago', 'heteromino', 'onsen', 'rippleeffect', 'shakashaka', 'shimaguni', 'spiralgalaxies', 'statuepark'];

// A separate public string from the frozen manifest, so old and new seeds do
// not overlap and either manifest can be regenerated and checked.
function wideSeeds(id, count = SEED_COUNT) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const h = crypto.createHash('sha256')
      .update(`puzzle-hl-atlas-generalization-v1:${id}:wide:${i}`)
      .digest();
    out.push(h.readUInt32BE(0) & 0x7fffffff);
  }
  return out;
}

function wideSeedsV2(id, count = SEED_COUNT) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const h = crypto.createHash('sha256')
      .update(`puzzle-hl-atlas-generalization-v2:${id}:wide:${i}`)
      .digest();
    out.push(h.readUInt32BE(0) & 0x7fffffff);
  }
  return out;
}

module.exports = { DEV_SEEDS, SEED_COUNT, V2_ONLY_IDS, wideSeeds, wideSeedsV2 };
