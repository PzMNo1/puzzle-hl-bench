'use strict';
const { listPuzzleIds } = require('../lib/contract');
const { spawnSync } = require('child_process');
const path = require('path');
let failed = 0;
const manifestCheck = spawnSync(process.execPath, [path.join(__dirname, 'manifest.test.js')], { encoding: 'utf8' });
if (manifestCheck.status !== 0) { console.error(manifestCheck.stdout + manifestCheck.stderr); process.exit(1); }
console.log(manifestCheck.stdout.trim());
const selected = process.argv.slice(2);
const ids = listPuzzleIds().filter(id => !selected.length || selected.includes(id));
for (const id of ids) {
  const r = spawnSync(process.execPath, [path.join(__dirname, `${id}.test.js`)], { encoding: 'utf8' });
  if (r.status === 0) console.log(r.stdout.trim());
  else { console.error(`FAIL ${id}\n${r.stdout}\n${r.stderr}`); failed++; }
}
if (failed) process.exit(1);
console.log(`All ${ids.length} space generalization generator test files passed`);
