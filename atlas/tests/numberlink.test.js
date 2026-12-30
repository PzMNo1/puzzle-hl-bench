'use strict';
const assert=require('assert');const puzzle=require('../puzzles/numberlink');const {DEV_SEEDS}=require('../lib/seeds');
for(const seed of DEV_SEEDS){const g=puzzle.generate(seed);assert.strictEqual(puzzle.verify(g.instance,g.solution).ok,true,'generated solution rejected for seed '+seed);const got=puzzle.solve(g.instance);assert.strictEqual(puzzle.verify(g.instance,got).ok,true,'solver solution rejected for seed '+seed);const bad=JSON.parse(JSON.stringify(g.solution));
bad[0][0]='L';
assert.strictEqual(puzzle.verify(g.instance,bad).ok,false,'tampered solution accepted');}console.log('numberlink tests OK');
