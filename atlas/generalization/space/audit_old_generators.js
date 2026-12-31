'use strict';

// Reproduce seed-invariance and duplicate-definition measurements for all
// seven original space modules. This reads the frozen manifest only.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { listPuzzleIds, loadPuzzle } = require('../../lib/contract');
const frozen = require('../../seeds.json');
const records = [];
for (const id of listPuzzleIds()) {
  const p = loadPuzzle(id);
  if (p.group !== 'space') continue;
  const source = fs.readFileSync(path.join(__dirname, '../../puzzles', `${id}.js`), 'utf8');
  const names = [...source.matchAll(/function\s+(\w+)\s*\(/g)].map(m => m[1]);
  const generated = frozen.tasks[id].seeds.map(seed => p.generate(seed));
  const reference = g => id === 'pentomino' ? g.solution.slice().sort((a, b) => a.pieceId.localeCompare(b.pieceId)) : g.solution;
  records.push({
    id,
    frozen_seed_count: generated.length,
    distinct_serialized_instances: new Set(generated.map(g => JSON.stringify(g.instance))).size,
    distinct_reference_solutions: new Set(generated.map(g => JSON.stringify(reference(g)))).size,
    distinct_target_keys: id === 'tangram' ? new Set(generated.map(g => g.instance.target)).size : null,
    duplicate_named_function_definitions: [...new Set(names.filter((name, i) => names.indexOf(name) !== i))],
    source_sha256: crypto.createHash('sha256').update(source).digest('hex'),
  });
}
process.stdout.write(JSON.stringify({ frozen_manifest_sha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, '../../seeds.json'))).digest('hex'), tasks: records }, null, 2) + '\n');
