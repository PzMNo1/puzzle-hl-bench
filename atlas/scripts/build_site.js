'use strict';

// Aggregates the atlas modules, frozen-seed results, samples and code-size
// numbers into site/assets/atlas.json. Run after a frozen harness run.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { listPuzzleIds, loadPuzzle } = require('../lib/contract');
const { DEV_SEEDS } = require('../lib/seeds');

const ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(ROOT, '..');
const SITE_ROOT = path.join(REPO_ROOT, 'site');
const OUT = path.join(SITE_ROOT, 'assets', 'atlas.json');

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
function totalBytes(files) { return files.reduce((s, f) => s + fs.statSync(f).size, 0); }
function groupBytes(dir, filter = () => true) { return { bytes: totalBytes(walk(dir, filter)), files: walk(dir, filter).length }; }

function readJson(p, fallback = null) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (_) { return fallback; }
}

const mainSite = readJson(path.join(ROOT, 'code-size-main-site.json'), null);
const manifest = readJson(path.join(ROOT, 'seeds.json'), null);
let seedHash = null;
try {
  const h = fs.readFileSync(path.join(ROOT, 'SEEDS.sha256'), 'utf8').trim().split(/\s+/)[0];
  seedHash = h;
} catch (_) {}

const frozenDir = path.join(ROOT, 'results', 'frozen');
const frozenIndex = readJson(path.join(frozenDir, 'summary.json'), null);
const frozenById = new Map((frozenIndex && frozenIndex.tasks || []).map((t) => [t.id, t]));

const sampleSeed = DEV_SEEDS[0];
const tasks = [];
for (const id of listPuzzleIds()) {
  const puzzle = loadPuzzle(id);
  const modulePath = path.join(ROOT, 'puzzles', `${id}.js`);
  const moduleBytes = fs.existsSync(modulePath) ? fs.statSync(modulePath).size : null;
  const frozenPath = path.join(frozenDir, `${id}.json`);
  const frozen = readJson(frozenPath, null);
  const summary = frozen ? frozen.summary : (frozenById.get(id) || null);
  let sample = null;
  try {
    const g = puzzle.generate(sampleSeed);
    sample = {
      seed: sampleSeed,
      instance: g.instance,
      solution: g.solution,
      instance_chars: JSON.stringify(g.instance).length,
      solution_chars: JSON.stringify(g.solution).length,
    };
  } catch (e) {
    sample = { seed: sampleSeed, error: String(e.message || e) };
  }
  let siteSolverBytes = null;
  if (puzzle.source && /^logic\/js\//.test(puzzle.source)) {
    const base = puzzle.source.split('/').pop();
    const p = path.join(ROOT, 'vendor', 'site-logic', 'js', base);
    if (fs.existsSync(p)) siteSolverBytes = fs.statSync(p).size;
  }
  let mainSourceBytes = null;
  if (mainSite) {
    if (puzzle.source && mainSite.logic && mainSite.logic.solver_files_bytes && mainSite.logic.solver_files_bytes[puzzle.source] !== undefined) {
      mainSourceBytes = mainSite.logic.solver_files_bytes[puzzle.source];
    } else if (puzzle.source && mainSite.space && mainSite.space.files_bytes && mainSite.space.files_bytes[puzzle.source] !== undefined) {
      mainSourceBytes = mainSite.space.files_bytes[puzzle.source];
    }
  }
  const entry = {
    id,
    name: puzzle.name,
    group: puzzle.group,
    rules: puzzle.rules || '',
    rulesZh: puzzle.rulesZh || '',
    notes: puzzle.notes || '',
    siteSolver: puzzle.siteSolver || null,
    source: puzzle.source || null,
    module_bytes: moduleBytes,
    site_solver_bytes: siteSolverBytes,
    main_source_bytes: mainSourceBytes,
    timeout_ms: (manifest && manifest.tasks[id] && manifest.tasks[id].timeout_ms) || puzzle.timeoutMs || null,
    frozen: summary ? {
      trials: summary.trials,
      passed: summary.passed,
      pass_rate: summary.pass_rate,
      solve_mean_ms: summary.solve_mean_ms === undefined ? null : summary.solve_mean_ms,
      solve_max_ms: summary.solve_max_ms === undefined ? null : summary.solve_max_ms,
      failures: summary.failures || {},
      seeds: frozen ? frozen.seeds : null,
    } : null,
    sample,
  };
  tasks.push(entry);
}

const logicTasks = tasks.filter((t) => t.group === 'logic');
const spaceTasks = tasks.filter((t) => t.group === 'space');
const withFrozen = tasks.filter((t) => t.frozen);
const totalTrials = withFrozen.reduce((s, t) => s + t.frozen.trials, 0);
const totalPassed = withFrozen.reduce((s, t) => s + t.frozen.passed, 0);

const codeFiles = walk(ROOT, (f) => /\.(js|cjs)$/.test(f) && !f.includes(`${path.sep}results${path.sep}`) &&
  !f.includes(`${path.sep}node_modules${path.sep}`) && !f.endsWith('seeds.json'));
const logicModules = tasks.filter((t) => t.group === 'logic');
const spaceModules = tasks.filter((t) => t.group === 'space');
const logicModuleFiles = logicModules.map((t) => path.join(ROOT, 'puzzles', `${t.id}.js`));
const spaceModuleFiles = spaceModules.map((t) => path.join(ROOT, 'puzzles', `${t.id}.js`));
const logicModuleBytes = totalBytes(logicModuleFiles);
const spaceModuleBytes = totalBytes(spaceModuleFiles);
const atlasSize = {
  puzzles_logic: { bytes: logicModuleBytes, files: logicModules.length },
  puzzles_space: { bytes: spaceModuleBytes, files: spaceModules.length },
  puzzles_logic_bytes: logicModuleBytes,
  puzzles_space_bytes: spaceModuleBytes,
  lib: groupBytes(path.join(ROOT, 'lib')),
  vendor_site_logic: groupBytes(path.join(ROOT, 'vendor', 'site-logic', 'js')),
  vendor_other: groupBytes(path.join(ROOT, 'vendor', 'rubik-solver'), (f) => f.endsWith('.cjs')),
  tests: groupBytes(path.join(ROOT, 'tests')),
  tooling: {
    bytes: totalBytes([path.join(ROOT, 'harness.js'), path.join(ROOT, 'run_trial.js'), path.join(ROOT, 'make_seeds.js')]
      .concat(walk(path.join(ROOT, 'scripts'), (f) => f.endsWith('.js')))),
    files: 3 + walk(path.join(ROOT, 'scripts'), (f) => f.endsWith('.js')).length,
  },
  site: groupBytes(SITE_ROOT, (f) => /\.(html|js|css)$/.test(f)),
  total_code_bytes: 0,
};
const cubeLibPath = path.join(ROOT, 'lib', 'cube.js');
const cubeLibBytes = fs.existsSync(cubeLibPath) ? fs.statSync(cubeLibPath).size : 0;
atlasSize.space_algo_bytes = atlasSize.puzzles_space_bytes + atlasSize.vendor_other.bytes + cubeLibBytes;
atlasSize.runtime_bytes = atlasSize.puzzles_logic_bytes + atlasSize.puzzles_space_bytes +
  atlasSize.lib.bytes + atlasSize.vendor_site_logic.bytes + atlasSize.vendor_other.bytes;
atlasSize.benchmark_bytes = atlasSize.tests.bytes + atlasSize.tooling.bytes;
atlasSize.repo_code_bytes = atlasSize.runtime_bytes + atlasSize.benchmark_bytes;
atlasSize.total_code_bytes = atlasSize.repo_code_bytes + atlasSize.site.bytes;

const out = {
  generated_at: new Date().toISOString(),
  protocol: manifest ? manifest.protocol : null,
  seed_count: manifest ? manifest.seed_count : null,
  seed_sha256: seedHash,
  split: 'frozen',
  totals: {
    tasks: tasks.length,
    logic: logicTasks.length,
    space: spaceTasks.length,
    trials: totalTrials,
    passed: totalPassed,
    pass_rate: totalTrials ? totalPassed / totalTrials : null,
    all_full_marks: tasks.length > 0 && tasks.every((t) => t.frozen && t.frozen.passed === t.frozen.trials),
  },
  code_size: { atlas: atlasSize, main_site: mainSite },
  tasks,
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(`wrote ${OUT}`);
console.log(`tasks ${tasks.length} (logic ${logicTasks.length}, space ${spaceTasks.length}); frozen ${totalPassed}/${totalTrials}; atlas code ${atlasSize.total_code_bytes} B`);
