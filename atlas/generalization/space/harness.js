'use strict';

// Runs the separate generalization manifest. Each trial is one fresh Node
// process; the parent enforces a wall-clock timeout. Timeouts and solver
// failures are recorded, not retried or filtered.

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { listPuzzleIds, loadPuzzle } = require('./lib/contract');

function parseArgs(argv) {
  const args = { jobs: 4, outdir: path.join(__dirname, 'results'), ids: null, seedLimit: null, manifest: 'seeds.json' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--jobs') args.jobs = Number(argv[++i]);
    else if (a === '--outdir') args.outdir = argv[++i];
    else if (a === '--id' || a === '--puzzle') args.ids = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--limit') args.seedLimit = Number(argv[++i]);
    else if (a === '--manifest') args.manifest = argv[++i];
    else throw new Error(`unknown argument: ${a}`);
  }
  if (!Number.isInteger(args.jobs) || args.jobs < 1) throw new Error('--jobs must be a positive integer');
  if (!Number.isInteger(args.seedLimit) && args.seedLimit !== null) throw new Error('--limit must be an integer');
  return args;
}

function readManifest(manifestFile) {
  const p = path.resolve(__dirname, manifestFile);
  if (!fs.existsSync(p)) throw new Error(`${p} is missing; run the corresponding make_seeds script first`);
  const text = fs.readFileSync(p, 'utf8');
  return { manifest: JSON.parse(text), sha256: crypto.createHash('sha256').update(text).digest('hex') };
}

// Generation gets its own generous budget; the declared per-task timeout is
// then applied to the solve phase alone (starting when the generator writes
// the phase marker). This prevents slow construction from being reported as
// a solver timeout.
const GENERATION_TIMEOUT_MS = 60000;

function runOne(id, seed, timeoutMs) {
  return new Promise((resolve) => {
    const outPath = path.join(os.tmpdir(), `puzzle-hl-space-gen-${process.pid}-${id}-${seed}-${Math.random().toString(16).slice(2)}.json`);
    const markerPath = `${outPath}.gen`;
    const child = spawn(process.execPath, [path.join(__dirname, 'run_trial.js'), id, String(seed), outPath], {
      cwd: __dirname,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    const started = Date.now();
    let genInfo = null;
    let phase = 'generation';
    let solveTimer = null;
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    const kill = () => { try { child.kill('SIGKILL'); } catch (_) {} };
    const genTimer = setTimeout(kill, GENERATION_TIMEOUT_MS);
    const poll = setInterval(() => {
      if (!fs.existsSync(markerPath)) return;
      clearInterval(poll);
      clearTimeout(genTimer);
      try { genInfo = JSON.parse(fs.readFileSync(markerPath, 'utf8')); } catch (_) {}
      phase = 'solve';
      solveTimer = setTimeout(kill, timeoutMs + 2500);
    }, 20);
    child.on('close', (code, signal) => {
      clearInterval(poll);
      clearTimeout(genTimer);
      clearTimeout(solveTimer);
      let result = null;
      let marker = null;
      try { if (fs.existsSync(markerPath)) marker = JSON.parse(fs.readFileSync(markerPath, 'utf8')); } catch (_) {}
      try { if (fs.existsSync(outPath)) result = JSON.parse(fs.readFileSync(outPath, 'utf8')); } catch (_) {}
      try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch (_) {}
      try { if (fs.existsSync(markerPath)) fs.unlinkSync(markerPath); } catch (_) {}
      if (!result) {
        const generationFinished = Boolean(genInfo || marker);
        const info = marker || genInfo;
        result = {
          id, seed,
          passed: false,
          generated_ok: generationFinished,
          generated_verify: info ? Boolean(info.generated_verify) : false,
          solved: false,
          solved_verify: false,
          reason: generationFinished
            ? `timeout or killed in solve phase (${signal || 'signal'})`
            : (signal ? `generation timeout or killed (${signal})` : `child failed before generation marker (code ${code}) ${stderr.trim().slice(0, 300)}`),
          generation_ms: info && typeof info.generation_ms === 'number' ? info.generation_ms : null,
          solve_ms: null,
          instance_sha256: info ? info.instance_sha256 || null : null,
        };
      }
      result.wall_ms = Date.now() - started;
      resolve(result);
    });
    child.on('error', (e) => {
      clearInterval(poll);
      clearTimeout(genTimer);
      clearTimeout(solveTimer);
      try { if (fs.existsSync(markerPath)) fs.unlinkSync(markerPath); } catch (_) {}
      resolve({
        id, seed, passed: false, generated_ok: false, generated_verify: false,
        solved: false, solved_verify: false, reason: `spawn error: ${e.message}`,
        generation_ms: null, solve_ms: null, instance_sha256: null, wall_ms: Date.now() - started,
      });
    });
  });
}

function isTimeout(result) {
  return !result.passed && /timeout|timed out|killed/i.test(String(result.reason || ''));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { manifest, sha256 } = readManifest(args.manifest);
  let ids = Object.keys(manifest.tasks);
  if (args.ids) ids = ids.filter((id) => args.ids.includes(id));
  if (!ids.length) throw new Error('no matching generalization tasks');
  fs.mkdirSync(args.outdir, { recursive: true });

  const tasks = [];
  for (const id of ids) {
    const entry = manifest.tasks[id];
    const puzzle = loadPuzzle(id);
    const seeds = args.seedLimit ? entry.seeds.slice(0, args.seedLimit) : entry.seeds;
    tasks.push({ id, name: entry.name, group: entry.group, seeds, timeoutMs: entry.timeout_ms || puzzle.timeoutMs || 10000 });
  }
  const totalTrials = tasks.reduce((n, t) => n + t.seeds.length, 0);
  console.log(`running ${totalTrials} trials for ${tasks.length} tasks (space generalization, jobs=${args.jobs})`);
  const queue = [];
  for (const task of tasks) for (const seed of task.seeds) queue.push({ id: task.id, seed, timeoutMs: task.timeoutMs });
  const resultsByTask = new Map(tasks.map((t) => [t.id, []]));
  let next = 0, completed = 0;
  async function worker() {
    for (;;) {
      const idx = next++;
      if (idx >= queue.length) return;
      const item = queue[idx];
      const r = await runOne(item.id, item.seed, item.timeoutMs);
      resultsByTask.get(item.id).push(r);
      completed++;
      if (!r.passed) console.log(`  FAIL ${item.id} seed=${item.seed}: ${r.reason}`);
      if (completed % 25 === 0) console.log(`  ... ${completed}/${totalTrials}`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(args.jobs, queue.length) }, worker));

  const allSummaries = [];
  for (const task of tasks) {
    const trials = resultsByTask.get(task.id).sort((a, b) => a.seed - b.seed);
    const passed = trials.filter((t) => t.passed).length;
    const timeouts = trials.filter((t) => isTimeout(t)).length;
    const generationTimeouts = trials.filter((t) => /generation timeout/i.test(String(t.reason || ''))).length;
    const failReasons = {};
    for (const t of trials) if (!t.passed) failReasons[t.reason] = (failReasons[t.reason] || 0) + 1;
    const solveTimes = trials.map((t) => t.solve_ms).filter((x) => typeof x === 'number');
    const summary = {
      trials: trials.length,
      passed,
      pass_rate: trials.length ? passed / trials.length : 0,
      timeouts,
      generation_timeouts: generationTimeouts,
      other_failures: trials.length - passed - timeouts,
      generated_failures: trials.filter((t) => !t.generated_verify).length,
      solve_mean_ms: solveTimes.length ? solveTimes.reduce((a, b) => a + b, 0) / solveTimes.length : null,
      solve_max_ms: solveTimes.length ? Math.max(...solveTimes) : null,
      failures: failReasons,
    };
    const out = {
      id: task.id, name: task.name, group: task.group,
      suite: manifest.version, manifest_sha256: sha256,
      generated_at: new Date().toISOString(),
      seeds: task.seeds, summary, trials,
    };
    fs.writeFileSync(path.join(args.outdir, `${task.id}.json`), JSON.stringify(out, null, 2));
    allSummaries.push({ id: task.id, name: task.name, group: task.group, ...summary });
    console.log(`${task.id.padEnd(16)} ${passed}/${trials.length} timeouts=${timeouts} other_failures=${summary.other_failures}`);
  }
  const totalPassed = allSummaries.reduce((n, s) => n + s.passed, 0);
  const totalRun = allSummaries.reduce((n, s) => n + s.trials, 0);
  const totalTimeouts = allSummaries.reduce((n, s) => n + s.timeouts, 0);
  const totalOther = allSummaries.reduce((n, s) => n + s.other_failures, 0);
  const totalGenerationTimeouts = allSummaries.reduce((n, s) => n + s.generation_timeouts, 0);
  fs.writeFileSync(path.join(args.outdir, 'summary.json'), JSON.stringify({
    suite: manifest.version,
    manifest_sha256: sha256,
    generated_at: new Date().toISOString(),
    tasks: allSummaries,
    total_passed: totalPassed,
    total_trials: totalRun,
    total_timeouts: totalTimeouts,
    total_generation_timeouts: totalGenerationTimeouts,
    total_other_failures: totalOther,
  }, null, 2));
  console.log(`TOTAL ${totalPassed}/${totalRun} timeouts=${totalTimeouts} other_failures=${totalOther}`);
}

main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
