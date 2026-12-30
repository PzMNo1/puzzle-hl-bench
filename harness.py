"""Benchmark harness: frozen seeds -> solver -> independently verified results.

Each (task, variant, split) runs as one subprocess ("batch" mode, default), so
process-local solver caches (e.g. the Skewb v2 solved-side table) stay warm
within a split, matching how a solver would be used on a batch of puzzles. A
generous hard timeout protects the harness; solvers enforce their own
per-trial time/node limits. Use --mode trial for one fresh process per trial.

Usage:
  python3 harness.py --split val --jobs 2 --out-dir results/dev
  python3 harness.py --split frozen --jobs 4 --out-dir results/final
"""

import argparse
import concurrent.futures
import json
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
PARAM_KEY = {"nonogram": "size", "skewb": "length"}


def load_manifest():
    return json.loads((HERE / "seeds.json").read_text())


def base_record(task, variant, seed, param, hard_timeout):
    return {"task": task, "variant": variant, "seed": seed, "param": param,
            "solved": False, "verified": False, "nodes": 0,
            "solver_seconds": hard_timeout, "seconds": hard_timeout,
            "reason": "hard_timeout", "solution_len": None}


def run_batch(task, variant, split, items, time_limit, node_limit, hard_timeout):
    cmd = [sys.executable, str(HERE / "run_batch.py"), task, variant, split,
           str(time_limit), str(node_limit)]
    records = {}
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=hard_timeout)
        stdout, stderr = proc.stdout, proc.stderr
        rc = proc.returncode
    except subprocess.TimeoutExpired as exc:
        stdout = exc.stdout or ""
        if isinstance(stdout, bytes):
            stdout = stdout.decode("utf-8", "ignore")
        stderr = "batch timeout"
        rc = -1
    for line in stdout.strip().splitlines():
        try:
            rec = json.loads(line)
        except Exception:  # noqa: BLE001
            continue
        records[(rec.get("seed"), rec.get("param"))] = rec
    key = PARAM_KEY[task]
    out = []
    for item in items:
        rec = records.get((item["seed"], item[key]))
        if rec is None:
            rec = base_record(task, variant, item["seed"], item[key], hard_timeout)
            rec["reason"] = "batch_failed:" + (stderr.strip().splitlines()[-1][:100] if stderr.strip() else f"rc={rc}")
        out.append(rec)
    return out


def run_trial(task, variant, seed, param, time_limit, node_limit, hard_timeout):
    cmd = [sys.executable, str(HERE / "run_one.py"), task, variant, str(seed),
           str(param), str(time_limit), str(node_limit)]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=hard_timeout)
    except subprocess.TimeoutExpired:
        return base_record(task, variant, seed, param, hard_timeout)
    line = proc.stdout.strip().splitlines()[-1] if proc.stdout.strip() else ""
    try:
        return json.loads(line)
    except Exception:  # noqa: BLE001
        return base_record(task, variant, seed, param, hard_timeout)


def summarize(records):
    n = len(records)
    solved = sum(1 for r in records if r["solved"])
    nodes = [r.get("nodes", 0) for r in records]
    secs = [r.get("solver_seconds", 0.0) for r in records]
    solved_secs = [r.get("solver_seconds", 0.0) for r in records if r["solved"]]
    reasons = {}
    for r in records:
        if not r["solved"]:
            key = r.get("reason") or "unknown"
            reasons[key] = reasons.get(key, 0) + 1
    return {
        "trials": n,
        "solved": solved,
        "pass_rate": round(solved / n, 4) if n else 0.0,
        "mean_nodes": round(sum(nodes) / n, 2) if n else 0.0,
        "max_nodes": max(nodes) if nodes else 0,
        "mean_seconds": round(sum(secs) / n, 4) if n else 0.0,
        "mean_solved_seconds": round(sum(solved_secs) / len(solved_secs), 4) if solved_secs else 0.0,
        "max_seconds": max(secs) if secs else 0.0,
        "fail_reasons": reasons,
    }


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--task", choices=["nonogram", "skewb"])
    parser.add_argument("--variant", choices=["v0", "v1", "v2"])
    parser.add_argument("--split", required=True)
    parser.add_argument("--jobs", type=int, default=4)
    parser.add_argument("--mode", choices=["batch", "trial"], default="batch")
    parser.add_argument("--out-dir", type=Path, default=HERE / "results")
    parser.add_argument("--tag", default="")
    parser.add_argument("--time-limit", type=float, default=None)
    parser.add_argument("--node-limit", type=int, default=None)
    args = parser.parse_args(argv)

    manifest = load_manifest()
    tasks = [args.task] if args.task else ["nonogram", "skewb"]
    variants = [args.variant] if args.variant else ["v0", "v1", "v2"]
    out_dir = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    start_all = time.perf_counter()
    summary_all = {}

    # Build all (task, variant) jobs first so workers can keep the CPU busy.
    jobs = []
    for task in tasks:
        budget_cfg = manifest.get("budgets", {}).get(task, {})
        time_limit = args.time_limit if args.time_limit is not None else budget_cfg.get("time_limit_s", 5.0)
        node_limit = args.node_limit if args.node_limit is not None else budget_cfg.get("node_limit", 200000)
        split_items = manifest[task].get(args.split)
        if split_items is None:
            continue
        for variant in variants:
            jobs.append((task, variant, split_items, time_limit, node_limit))

    def execute(job):
        task, variant, split_items, time_limit, node_limit = job
        if args.mode == "batch":
            hard = max(10.0, (time_limit + 1.5) * len(split_items) + 5.0)
            return job, run_batch(task, variant, args.split, split_items, time_limit,
                                  node_limit, hard)
        hard = max(2.0, time_limit + 2.0)
        records = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
            futs = [pool.submit(run_trial, task, variant, item["seed"], item[PARAM_KEY[task]],
                                time_limit, node_limit, hard) for item in split_items]
            for fut in concurrent.futures.as_completed(futs):
                records.append(fut.result())
        return job, records

    results_by_job = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        futs = [pool.submit(execute, job) for job in jobs]
        for fut in concurrent.futures.as_completed(futs):
            job, records = fut.result()
            task, variant = job[0], job[1]
            records.sort(key=lambda r: r["seed"])
            results_by_job[(task, variant)] = records
            time_limit, node_limit = job[3], job[4]
            result = {"task": task, "variant": variant, "split": args.split,
                      "mode": args.mode, "time_limit": time_limit, "node_limit": node_limit,
                      "tag": args.tag, "summary": summarize(records), "trials": records}
            name = f"{task}_{variant}_{args.split}" + (f"_{args.tag}" if args.tag else "") + ".json"
            (out_dir / name).write_text(json.dumps(result, indent=2) + "\n")
            summary_all.setdefault(task, {})[variant] = result["summary"]
            print(f"{task:8s} {variant} {args.split:7s} "
                  f"{result['summary']['solved']}/{result['summary']['trials']} "
                  f"nodes mean={result['summary']['mean_nodes']} "
                  f"sec mean={result['summary']['mean_seconds']} "
                  f"fails={result['summary']['fail_reasons']}", flush=True)

    (out_dir / (f"summary_{args.split}" + (f"_{args.tag}" if args.tag else "") + ".json")).write_text(
        json.dumps({"split": args.split, "mode": args.mode, "tag": args.tag,
                    "duration_seconds": round(time.perf_counter() - start_all, 1),
                    "results": summary_all}, indent=2) + "\n")
    print("wrote", out_dir)


if __name__ == "__main__":
    main()
