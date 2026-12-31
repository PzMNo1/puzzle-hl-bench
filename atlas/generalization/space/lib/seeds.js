'use strict';

const crypto = require('crypto');
const SEED_COUNT = 10;
const DEV_SEEDS = [101, 202, 303, 404, 505];
function spaceSeeds(id, count = SEED_COUNT) {
  return Array.from({ length: count }, (_, i) => crypto.createHash('sha256')
    .update(`puzzle-hl-atlas-space-generalization-v1:${id}:wide:${i}`)
    .digest().readUInt32BE(0) & 0x7fffffff);
}
module.exports = { SEED_COUNT, DEV_SEEDS, spaceSeeds };
