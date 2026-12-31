'use strict';

// One (generalization task, seed) trial in an isolated process. Writes JSON
// to the third argument. Only stdlib; no shared state survives.

const fs = require('fs');
const crypto = require('crypto');
const { loadPuzzle } = require('./lib/contract');
const { clone, normalizeVerification } = require('../../lib/util');

const [, , id, seedArg, outPath] = process.argv;
const seed = Number(seedArg);

function write(obj) { fs.writeFileSync(outPath, JSON.stringify(obj)); }
function safeReason(err) { return err ? String(err.message || err).slice(0, 500) : 'unknown error'; }

const result = {
  id, seed,
  passed: false,
  generated_ok: false,
  generated_verify: null,
  solved: false,
  solved_verify: null,
  reason: '',
  generation_ms: null,
  solve_ms: null,
  instance_sha256: null,
};

try {
  const puzzle = loadPuzzle(id);
  const t0 = process.hrtime.bigint();
  const generated = puzzle.generate(seed);
  result.generation_ms = Number(process.hrtime.bigint() - t0) / 1e6;
  if (!generated || typeof generated !== 'object' || !('instance' in generated) || !('solution' in generated)) {
    throw new Error('generate(seed) must return {instance, solution}');
  }
  result.generated_ok = true;
  result.instance_sha256 = crypto.createHash('sha256').update(JSON.stringify(generated.instance)).digest('hex');

  let gv;
  try {
    gv = normalizeVerification(puzzle.verify(generated.instance, generated.solution));
  } catch (e) {
    gv = { ok: false, reason: `generated-solution verifier threw: ${safeReason(e)}` };
  }
  result.generated_verify = gv.ok;
  if (!gv.ok) result.reason = `generated solution rejected: ${gv.reason || 'no reason'}`;

  // Let the harness start the solver clock only after generation has finished.
  // The marker contains no reference solution and is never visible to solve().
  fs.writeFileSync(`${outPath}.gen`, JSON.stringify({
    generation_ms: result.generation_ms,
    generated_ok: true,
    generated_verify: gv.ok,
    instance_sha256: result.instance_sha256,
  }));

  // The solver gets a deep clone of the instance only. The reference
  // solution is never passed to solve().
  const instanceForSolver = clone(generated.instance);
  const t1 = process.hrtime.bigint();
  let solution;
  try {
    solution = puzzle.solve(instanceForSolver);
    result.solved = true;
  } catch (e) {
    result.reason = `solve failed: ${safeReason(e)}`;
  }
  result.solve_ms = Number(process.hrtime.bigint() - t1) / 1e6;

  if (result.solved) {
    let sv;
    try {
      sv = normalizeVerification(puzzle.verify(generated.instance, solution));
    } catch (e) {
      sv = { ok: false, reason: `solver-solution verifier threw: ${safeReason(e)}` };
    }
    result.solved_verify = sv.ok;
    if (!sv.ok) result.reason = `solver solution rejected: ${sv.reason || 'no reason'}`;
  }

  result.passed = Boolean(gv.ok && result.solved && result.solved_verify);
  if (result.passed) result.reason = '';
} catch (e) {
  result.reason = safeReason(e);
  if (!result.reason.startsWith('generate')) result.reason = `error: ${result.reason}`;
}

write(result);
