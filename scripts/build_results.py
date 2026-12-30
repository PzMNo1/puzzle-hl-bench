"""Collect train/val/frozen result JSONs into site/assets/results.json."""

import hashlib
import json
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TASKS = {
    "nonogram": {
        "name": "Nonogram",
        "blurb": "行列线索 · 约束传播 + MRV",
    },
    "skewb": {
        "name": "Skewb",
        "blurb": "8 角块 + 6 面心 · 双向搜索",
    },
}
VARIANTS = ("v0", "v1", "v2")
SPLIT_DIRS = {"train": ROOT / "results" / "train_val",
              "val": ROOT / "results" / "train_val",
              "frozen": ROOT / "results" / "final",
              "stress": ROOT / "results" / "final"}


def load_summary(task, variant, split):
    directory = SPLIT_DIRS[split]
    path = directory / f"{task}_{variant}_{split}.json"
    if not path.exists():
        return None
    data = json.loads(path.read_text())
    s = data["summary"]
    # Keep the public fields compact.
    return {k: s[k] for k in ("trials", "solved", "pass_rate", "mean_nodes",
                              "max_nodes", "mean_seconds", "mean_solved_seconds",
                              "max_seconds", "fail_reasons")}


def solver_bytes(task):
    if task == "nonogram":
        return {v: (ROOT / "solvers" / f"nonogram_{v}.py").stat().st_size for v in VARIANTS}
    # Skewb variants share one model/search module (tasks/skewb.py); the byte
    # count is the whole file for every variant and is labelled as such.
    n = (ROOT / "tasks" / "skewb.py").stat().st_size
    return {v: n for v in VARIANTS}


def main():
    out = {
        "updated": time.strftime("%Y-%m-%d"),
        "frozen_sha256": (ROOT / "SEEDS.sha256").read_text().split()[0],
        "tasks": {},
    }
    total_frozen = 0
    for task, meta in TASKS.items():
        entry = {
            "name": meta["name"],
            "blurb": meta["blurb"],
            "solver_bytes": solver_bytes(task),
            "splits": {},
        }
        for split in ("train", "val", "frozen", "stress"):
            sums = {v: load_summary(task, variant=v, split=split) for v in VARIANTS}
            if any(s is not None for s in sums.values()):
                entry["splits"][split] = {v: s for v, s in sums.items() if s is not None}
        out["tasks"][task] = entry
        if "frozen" in entry["splits"]:
            total_frozen += entry["splits"]["frozen"]["v2"]["trials"]
    # Summary metrics used by the site hero.
    solved = trials = 0
    for task in TASKS:
        f = out["tasks"][task]["splits"].get("frozen", {})
        if "v2" in f:
            solved += f["v2"]["solved"]
            trials += f["v2"]["trials"]
    out["summary"] = {
        "frozen_trials": total_frozen,
        "best_frozen_pass": f"{solved}/{trials}" if trials else "—",
        "frozen_hash": hashlib.sha256((ROOT / "seeds.json").read_bytes()).hexdigest(),
    }
    site_out = ROOT / "site" / "assets" / "results.json"
    site_out.write_text(json.dumps(out, indent=2) + "\n")
    (ROOT / "results" / "summary.json").write_text(json.dumps(out, indent=2) + "\n")
    print("wrote", site_out)
    for task in TASKS:
        e = out["tasks"][task]
        for split in ("train", "val", "frozen", "stress"):
            if split in e["splits"]:
                print(task, split, {v: (e["splits"][split][v]["solved"], e["splits"][split][v]["trials"])
                                    for v in e["splits"][split]})


if __name__ == "__main__":
    main()
