'use strict';

const fs = require('fs');
const path = require('path');

const PUZZLE_DIR = path.join(__dirname, '..', 'puzzles');

function listPuzzleIds() {
  if (!fs.existsSync(PUZZLE_DIR)) return [];
  return fs.readdirSync(PUZZLE_DIR)
    .filter((f) => f.endsWith('.js') && !f.startsWith('_'))
    .map((f) => f.slice(0, -3))
    .sort();
}

function loadPuzzle(id) {
  const p = require(path.join(PUZZLE_DIR, `${id}.js`));
  if (!p || typeof p !== 'object') throw new Error(`${id}: module must export an object`);
  for (const key of ['id', 'name', 'group', 'generate', 'verify', 'solve']) {
    if (!(key in p)) throw new Error(`${id}: missing required field ${key}`);
  }
  if (p.id !== id) throw new Error(`${id}: module id ${p.id} does not match filename`);
  if (typeof p.generate !== 'function') throw new Error(`${id}: generate must be a function`);
  if (typeof p.verify !== 'function') throw new Error(`${id}: verify must be a function`);
  if (typeof p.solve !== 'function') throw new Error(`${id}: solve must be a function`);
  if (p.timeoutMs !== undefined && !(Number.isFinite(p.timeoutMs) && p.timeoutMs > 0)) {
    throw new Error(`${id}: timeoutMs must be a positive number`);
  }
  return p;
}

module.exports = { listPuzzleIds, loadPuzzle, PUZZLE_DIR };
