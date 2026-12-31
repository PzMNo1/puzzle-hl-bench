'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { listPuzzleIds } = require('../lib/contract');

let ids = listPuzzleIds();
const only = process.argv.slice(2);
if (only.length) ids = ids.filter((id) => only.includes(id));
let failed = 0;
for (const id of ids) {
  const testPath = path.join(__dirname, `${id}.test.js`);
  if (!fs.existsSync(testPath)) {
    console.log(`FAIL ${id}: missing tests/${id}.test.js`);
    failed++;
    continue;
  }
  const r = spawnSync(process.execPath, [testPath], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
  if (r.status === 0) console.log(`ok   ${id}`);
  else { console.log(`FAIL ${id}\n${r.stdout}\n${r.stderr}`); failed++; }
}
if (failed) { console.log(`\n${failed} generalization test file(s) failed`); process.exit(1); }
console.log(`\nAll ${ids.length} generalization generator test files passed`);
