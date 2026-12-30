'use strict';

const { clone } = require('../lib/util');
const site = require('../lib/site');
// Both site versions have identical rules and arrow conventions. Reusing the
// generator gives the two solvers the same puzzle for any given seed.
const { generate, verify, rules, rulesZh, notes } = require('./haisu');

function solve(instance) {
  const raw = site.solver('solveHaisuslow')(clone(instance));
  if (!raw.solutions?.length) {
    throw new Error('no solution found by solveHaisuslow' + (raw.timeout ? ' (timeout)' : ''));
  }
  return clone(raw.solutions[0]);
}

module.exports = {
  id: 'haisuslow',
  name: 'Haisu Slow',
  group: 'logic',
  siteSolver: 'solveHaisuslow',
  source: 'logic/js/21_haisuslow.js',
  notes,
  rules,
  rulesZh,
  generate,
  solve,
  verify,
};
