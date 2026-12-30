"""Generate the frozen seed manifest for the puzzle HL benchmark.

Splits are fixed before solvers are tuned:
  train   seeds used while writing solvers (failure inspection allowed)
  val     seeds used to compare solver iterations
  frozen  seeds evaluated once after the solver is frozen (never tuned on)
  stress  optional out-of-distribution sizes/lengths

Run: python3 make_seeds.py  (writes seeds.json and SEEDS.sha256)
"""

import hashlib
import json
from pathlib import Path

HERE = Path(__file__).parent


def items(base, count, sizes, key):
    return [{"seed": base + i, key: sizes[i % len(sizes)]} for i in range(count)]


def main():
    manifest = {
        "version": 1,
        "generated_by": "puzzle-hl-bench/make_seeds.py",
        "note": "Frozen split file. Frozen seeds are evaluated once after solver freeze.",
        "nonogram": {
            "sizes": [10, 12, 15],
            "stress_sizes": [18],
            "train": items(1100, 30, [10, 12, 15], "size"),
            "val": items(2100, 30, [10, 12, 15], "size"),
            "frozen": items(9100, 60, [10, 12, 15], "size"),
            "stress": items(9200, 12, [18], "size"),
        },
        "skewb": {
            "lengths": [5, 8, 11],
            "train": items(1200, 30, [5, 8, 11], "length"),
            "val": items(2200, 30, [5, 8, 11], "length"),
            "frozen": items(9300, 60, [5, 8, 11], "length"),
        },
        "budgets": {
            "nonogram": {"time_limit_s": 2.0, "node_limit": 50000},
            "skewb": {"time_limit_s": 5.0, "node_limit": 300000},
        },
    }
    raw = json.dumps(manifest, indent=2, sort_keys=False) + "\n"
    (HERE / "seeds.json").write_text(raw)
    digest = hashlib.sha256(raw.encode()).hexdigest()
    (HERE / "SEEDS.sha256").write_text(f"{digest}  seeds.json\n")
    print("wrote seeds.json", len(raw), "bytes; sha256", digest)


if __name__ == "__main__":
    main()
