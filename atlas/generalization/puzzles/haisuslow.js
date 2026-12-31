'use strict';

// Same wide generator as Haisu, solved by the separate unchanged "slow"
// site solver (the two site versions accept the same instance format).
const base = require('../../puzzles/haisuslow');
const wide = require('./haisu');

module.exports = { ...base, generate: wide.generate };
