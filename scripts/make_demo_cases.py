"""Build site demo cases (unique Nonogram puzzles + solutions)."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from tasks import nonogram
from solvers import nonogram_v2

cases = []
for size, seeds in ((8, range(4100, 4106)), (10, range(4200, 4206)), (12, range(4300, 4306))):
    for seed in seeds:
        inst = nonogram.make(seed, rows=size, cols=size, unique=True)
        res = nonogram_v2.solve(inst, time_limit=2.0, node_limit=50000)
        grid = res["solution"]
        assert grid is not None and nonogram.verify(inst, grid), (size, seed, res["reason"])
        cases.append({
            "seed": seed,
            "size": inst["size"],
            "row_clues": inst["row_clues"],
            "col_clues": inst["col_clues"],
            "solution": grid,
            "nodes": res["nodes"],
        })
out = ROOT / "site" / "assets" / "nonogram_cases.json"
out.write_text(json.dumps(cases, separators=(",", ":")) + "\n")
print("wrote", out.name, len(cases), "cases", out.stat().st_size, "bytes")
