"""Run one benchmark trial in a fresh process (hard timeout by the parent)."""

import importlib
import json
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))


def make_instance(task, seed, param):
    if task == "nonogram":
        from tasks import nonogram
        return nonogram.make(seed, rows=param, cols=param, unique=True)
    if task == "skewb":
        from tasks import skewb
        return skewb.make(seed, param)
    raise ValueError(task)


def verify(task, instance, solution):
    if task == "nonogram":
        from tasks import nonogram
        return nonogram.verify(instance, solution)
    if task == "skewb":
        from tasks import skewb
        return skewb.verify(instance, solution)
    raise ValueError(task)


def solver_module(task, variant):
    return importlib.import_module(f"solvers.{task}_{variant}")


def solve(task, variant, instance, time_limit, node_limit):
    if task == "skewb":
        from tasks import skewb
        return skewb.solve(instance, variant=variant, time_limit=time_limit, node_limit=node_limit)
    module = solver_module(task, variant)
    return module.solve(instance, time_limit=time_limit, node_limit=node_limit)


def main(argv):
    task, variant, seed, param, time_limit, node_limit = argv[1:7]
    seed, param = int(seed), int(param)
    time_limit, node_limit = float(time_limit), int(node_limit)
    start = time.perf_counter()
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
            "seconds": round(time.perf_counter() - start, 4),
            "reason": None if ok else (result.get("reason") or "verifier_reject"),
            "solution_len": len(solution) if solution is not None else None,
        }
    except Exception as exc:  # noqa: BLE001 - report, don't crash the harness
        out = {
            "task": task,
            "variant": variant,
            "seed": seed,
            "param": param,
            "solved": False,
            "verified": False,
            "nodes": 0,
            "solver_seconds": 0.0,
            "seconds": round(time.perf_counter() - start, 4),
            "reason": f"error:{type(exc).__name__}:{exc}"[:160],
            "solution_len": None,
        }
    print(json.dumps(out))


if __name__ == "__main__":
    main(sys.argv)
