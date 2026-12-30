'use strict';

// Frozen-seed / development-seed benchmark harness.
//
// Usage:
//   node harness.js --split dev --jobs 4 --outdir results/dev
//   node harness.js --split frozen --jobs 4 --outdir results/frozen
//   node harness.js --split dev --id akari,binairo --jobs 2 --outdir results/dev
//
// Each trial runs in a fresh child process. The parent enforces a per-trial
// wall-clock timeout and treats a missing result as a timeout/crash.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { listPuzzleIds, loadPuzzle } = require('./lib/contract');
const { DEV_SEEDS } = require('./lib/seeds');

function parseArgs(argv) {
  const args = { split: 'dev', jobs: 4, outdir: null, ids: null, seedLimit: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--split') args.split = argv[++i];
    else if (a === '--jobs') args.jobs = Number(argv[++i]);
    else if (a === '--outdir') args.outdir = argv[++i];
    else if (a === '--id' || a === '--puzzle') args.ids = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--limit') args.seedLimit = Number(argv[++i]);
    else throw new Error(`unknown argument: ${a}`);
  }
  if (!['dev', 'frozen'].includes(args.split)) throw new Error('--split must be dev or frozen');
  if (!Number.isInteger(args.jobs) || args.jobs < 1) throw new Error('--jobs must be a positive integer');
  if (!args.outdir) args.outdir = path.join(__dirname, 'results', args.split);
  return args;
}

function readFrozenSeeds() {
  const p = path.join(__dirname, 'seeds.json');
  if (!fs.existsSync(p)) throw new Error('seeds.json is missing; run node make_seeds.js first');
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function runOne(id, seed, timeoutMs) {
  return new Promise((resolve) => {
    const outPath = path.join(os.tmpdir(), `puzzle-hl-${process.pid}-${id}-${seed}-${Math.random().toString(16).slice(2)}.json`);
    const child = spawn(process.execPath, [path.join(__dirname, 'run_trial.js'), id, String(seed), outPath], {
      cwd: __dirname,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    const started = Date.now();
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch (_) {}
    }, timeoutMs + 2500);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      let result = null;
      try {
        if (fs.existsSync(outPath)) result = JSON.parse(fs.readFileSync(outPath, 'utf8'));
      } catch (_) {}
      try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch (_) {}
      if (!result) {
        result = {
          id,
          seed,
          passed: false,
          generated_ok: false,
          generated_verify: false,
          solved: false,
          solved_verify: false,
          reason: signal ? `timeout or killed (${signal})` : `child failed (code ${code}) ${stderr.trim().slice(0, 300)}`,
          generation_ms: null,
          solve_ms: null,
        };
      }
      result.wall_ms = Date.now() - started;
      resolve(result);
    });
    child.on('error', (e) => {
      clearTimeout(timer);
      resolve({
        id, seed, passed: false, generated_ok: false, generated_verify: false,
        solved: false, solved_verify: false, reason: `spawn error: ${e.message}`,
        generation_ms: null, solve_ms: null, wall_ms: Date.now() - started,
      });
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let ids = listPuzzleIds();
  if (args.ids) ids = ids.filter((id) => args.ids.includes(id));
  if (!ids.length) throw new Error('no matching puzzles');
  const manifest = args.split === 'frozen' ? readFrozenSeeds() : null;
  fs.mkdirSync(args.outdir, { recursive: true });

  const tasks = [];
  for (const id of ids) {
    const puzzle = loadPuzzle(id);
    const seeds = args.split === 'frozen'
      ? (manifest.tasks[id] && manifest.tasks[id].seeds)
      : DEV_SEEDS;
    if (!seeds || !seeds.length) throw new Error(`no ${args.split} seeds for ${id}`);
    const chosen = args.seedLimit ? seeds.slice(0, args.seedLimit) : seeds;
    const timeoutMs = manifest && manifest.tasks[id] && manifest.tasks[id].timeout_ms
      ? manifest.tasks[id].timeout_ms
      : (puzzle.timeoutMs || 10000);
    tasks.push({ id, seeds: chosen, timeoutMs, name: puzzle.name, group: puzzle.group });
  }

  const totalTrials = tasks.reduce((n, t) => n + t.seeds.length, 0);
  console.log(`running ${totalTrials} trials for ${tasks.length} tasks (${args.split}, jobs=${args.jobs})`);
  const queue = [];
  for (const task of tasks) for (const seed of task.seeds) queue.push({ id: task.id, seed, timeoutMs: task.timeoutMs });
  const resultsByTask = new Map(tasks.map((t) => [t.id, []]));
  let next = 0;
  let completed = 0;
  async function worker() {
    while (true) {
      const idx = next++;
      if (idx >= queue.length) return;
      const item = queue[idx];
      const r = await runOne(item.id, item.seed, item.timeoutMs);
      resultsByTask.get(item.id).push(r);
      completed++;
      if (!r.passed) {
        console.log(`  FAIL ${item.id} seed=${item.seed}: ${r.reason}`);
      }
      if (completed % 50 === 0) console.log(`  ... ${completed}/${totalTrials}`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(args.jobs, queue.length) }, worker));

  const allSummaries = [];
  for (const task of tasks) {
    const trials = resultsByTask.get(task.id).sort((a, b) => a.seed - b.seed);
    const passed = trials.filter((t) => t.passed).length;
    const failReasons = {};
    for (const t of trials) if (!t.passed) failReasons[t.reason] = (failReasons[t.reason] || 0) + 1;
    const solveTimes = trials.map((t) => t.solve_ms).filter((x) => typeof x === 'number');
    const summary = {
      trials: trials.length,
      passed,
      pass_rate: trials.length ? passed / trials.length : 0,
      solve_mean_ms: solveTimes.length ? solveTimes.reduce((a, b) => a + b, 0) / solveTimes.length : null,
      solve_max_ms: solveTimes.length ? Math.max(...solveTimes) : null,
      failures: failReasons,
    };
    const out = {
      id: task.id,
      name: task.name,
      group: task.group,
      split: args.split,
      generated_at: new Date().toISOString(),
      seeds: task.seeds,
      summary,
      trials,
    };
    fs.writeFileSync(path.join(args.outdir, `${task.id}.json`), JSON.stringify(out, null, 2));
    allSummaries.push({ id: task.id, name: task.name, group: task.group, ...summary });
    console.log(`${task.id.padEnd(16)} ${passed}/${trials.length}${failReasons && Object.keys(failReasons).length ? '  ' + JSON.stringify(failReasons) : ''}`);
  }
  const totalPassed = allSummaries.reduce((n, s) => n + s.passed, 0);
  const total = allSummaries.reduce((n, s) => n + s.trials, 0);
  fs.writeFileSync(path.join(args.outdir, 'summary.json'), JSON.stringify({
    split: args.split,
    generated_at: new Date().toISOString(),
    tasks: allSummaries,
    total_passed: totalPassed,
    total_trials: total,
  }, null, 2));
  console.log(`TOTAL ${totalPassed}/${total}`);
}

main().catch((e) => {
  console.error(e.stack || e.message);
  process.exit(1);
});
