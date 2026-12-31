'use strict';
const assert=require('assert');const puzzle=require('../puzzles/moonsun');const {DEV_SEEDS}=require('../lib/seeds');
for(const seed of DEV_SEEDS){const g=puzzle.generate(seed);assert.strictEqual(puzzle.verify(g.instance,g.solution).ok,true,'generated solution rejected for seed '+seed);const got=puzzle.solve(g.instance);assert.strictEqual(puzzle.verify(g.instance,got).ok,true,'solver solution rejected for seed '+seed);const bad=JSON.parse(JSON.stringify(g.solution));
bad.h[0][0]=!bad.h[0][0];
assert.strictEqual(puzzle.verify(g.instance,bad).ok,false,'tampered solution accepted');}require('./_solver_regressions').checkWideSolvable(puzzle, 'moonsun', [132372405]);
console.log('moonsun tests OK');
