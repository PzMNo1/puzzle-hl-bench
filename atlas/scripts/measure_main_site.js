'use strict';

// Records the size of the original PzMCiphertool puzzle algorithm files so the
// atlas can compare its own benchmark code against the main site's code.
// The main site path can be overridden with MAIN_SITE. Run this on the machine
// that hosts the main site; the JSON output is committed so the atlas site
// build is reproducible elsewhere.

const fs = require('fs');
const path = require('path');

const siteRoot = process.env.MAIN_SITE || '/home/ubuntu/10_Leochad/08_Ciphertool/frontendciphertool';
const outPath = path.join(__dirname, '..', 'code-size-main-site.json');

function walk(dir, filter = () => true) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, filter));
    else if (filter(full, entry)) out.push(full);
  }
  return out;
}
function sizeOf(files) {
  return files.reduce((sum, f) => sum + fs.statSync(f).size, 0);
}
function rel(f) { return path.relative(siteRoot, f).split(path.sep).join('/'); }
function objectOf(files) {
  const o = {};
  for (const f of files.sort()) o[rel(f)] = fs.statSync(f).size;
  return o;
}

const logicFiles = walk(path.join(siteRoot, 'logic', 'js'), (f) => f.endsWith('.js'));
const logicUiFiles = walk(path.join(siteRoot, 'logic', 'logicdiv'), (f) => f.endsWith('.js'));
const logicAllJs = walk(path.join(siteRoot, 'logic'), (f) => f.endsWith('.js'));
const spaceRoot = path.join(siteRoot, 'spacepuzzle');
const spaceJs = walk(spaceRoot, (f) => f.endsWith('.js'));
const spaceByPuzzle = {};
for (const f of spaceJs) {
  const relPath = rel(f);
  const parts = relPath.split('/');
  const group = parts.length > 2 ? parts[1] : '(shared)';
  spaceByPuzzle[group] = (spaceByPuzzle[group] || 0) + fs.statSync(f).size;
}

const result = {
  measured_at: new Date().toISOString(),
  site_root: siteRoot,
  logic: {
    solver_files: logicFiles.length,
    solver_bytes: sizeOf(logicFiles),
    ui_files: logicUiFiles.length,
    ui_bytes: sizeOf(logicUiFiles),
    all_js_files: logicAllJs.length,
    all_js_bytes: sizeOf(logicAllJs),
    solver_files_bytes: objectOf(logicFiles),
  },
  space: {
    js_files: spaceJs.length,
    js_bytes: sizeOf(spaceJs),
    by_puzzle: Object.fromEntries(Object.entries(spaceByPuzzle).sort((a, b) => a[0].localeCompare(b[0]))),
    files_bytes: objectOf(spaceJs),
  },
};
fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');
console.log(`wrote ${outPath}`);
console.log(`logic solvers: ${result.logic.solver_files} files / ${result.logic.solver_bytes} B`);
console.log(`logic UI: ${result.logic.ui_files} files / ${result.logic.ui_bytes} B`);
console.log(`space JS: ${result.space.js_files} files / ${result.space.js_bytes} B`);
