'use strict';
const assert=require('assert');const puzzle=require('../puzzles/nurimisaki');const {DEV_SEEDS}=require('../lib/seeds');
for(const seed of DEV_SEEDS){const g=puzzle.generate(seed);assert.strictEqual(puzzle.verify(g.instance,g.solution).ok,true,'generated solution rejected for seed '+seed);const got=puzzle.solve(g.instance);assert.strictEqual(puzzle.verify(g.instance,got).ok,true,'solver solution rejected for seed '+seed);const bad=JSON.parse(JSON.stringify(g.solution));
bad[0][1]=1;
assert.strictEqual(puzzle.verify(g.instance,bad).ok,false,'tampered solution accepted');}require('./_solver_regressions').checkWideRegressions(puzzle, 'nurimisaki', [489850593]);
console.log('nurimisaki tests OK');
