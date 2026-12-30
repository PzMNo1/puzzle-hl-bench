"""Run every trial of one (task, variant, split) in a single process.

Batch mode keeps a solver's process-local caches warm across the split (the
Skewb v2 solved-side table is the motivating example). The harness gives the
whole batch a generous hard timeout; solvers enforce their own per-trial
limits. Each trial writes one JSON line so progress is streamed.
"""

import json
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))

from run_one import make_instance, solve, verify  # noqa: E402

PARAM_KEY = {"nonogram": "size", "skewb": "length"}


def main(argv):
    task, variant, split, time_limit, node_limit = argv[1:6]
    time_limit, node_limit = float(time_limit), int(node_limit)
    manifest = json.loads((HERE / "seeds.json").read_text())
    items = manifest[task].get(split)
    if items is None:
        raise SystemExit(f"split {split} missing for {task}")
    key = PARAM_KEY[task]
    for item in items:
        seed, param = item["seed"], item[key]
        started = time.perf_counter()
        try:
            instance = make_instance(task, seed, param)
            result = solve(task, variant, instance, time_limit, node_limit)
            solution = result.get("solution")
            ok = solution is not None and bool(verify(task, instance, solution))
            out = {
                "task": task,
                "variant": variant,
                "seed": seed,
                "param": param,
                "solved": bool(ok),
                "verified": bool(ok),
                "nodes": int(result.get("nodes", 0)),
                "solver_seconds": float(result.get("seconds", 0.0)),
                "seconds": round(time.perf_counter() - started, 4),
                "reason": None if ok else (result.get("reason") or "verifier_reject"),
                "solution_len": len(solution) if solution is not None else None,
            }
        except Exception as exc:  # noqa: BLE001
            out = {
                "task": task,
                "variant": variant,
                "seed": seed,
                "param": param,
                "solved": False,
                "verified": False,
                "nodes": 0,
                "solver_seconds": 0.0,
                "seconds": round(time.perf_counter() - started, 4),
                "reason": f"error:{type(exc).__name__}:{exc}"[:160],
                "solution_len": None,
            }
        print(json.dumps(out), flush=True)


if __name__ == "__main__":
    main(sys.argv)
