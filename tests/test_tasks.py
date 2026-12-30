"""Unit tests for generators, verifiers, seeds and baseline solvers."""
import hashlib
import importlib
import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


class TestNonogram(unittest.TestCase):
    def test_runs(self):
        from tasks import nonogram
        self.assertEqual(nonogram.runs([1, 1, 0, 1]), [2, 1])
        self.assertEqual(nonogram.runs([0, 0]), [])

    def test_make_deterministic_and_verified(self):
        from tasks import nonogram
        a = nonogram.make(1234, rows=8, cols=8)
        b = nonogram.make(1234, rows=8, cols=8)
        self.assertEqual(a, b)
        for variant in ("v0", "v1", "v2"):
            module = importlib.import_module(f"solvers.nonogram_{variant}")
            res = module.solve(a, time_limit=2.0, node_limit=50000)
            self.assertIsNotNone(res["solution"], variant)
            self.assertTrue(nonogram.verify(a, res["solution"]), variant)

    def test_v2_sizes_and_unique(self):
        from tasks import nonogram
        from solvers import nonogram_v2
        for size in (8, 10, 12):
            inst = nonogram.make(9000 + size, rows=size, cols=size, unique=True)
            res = nonogram_v2.solve(inst, time_limit=2.0, node_limit=50000)
            self.assertIsNotNone(res["solution"])
            self.assertTrue(nonogram.verify(inst, res["solution"]))
            count, _ = nonogram.count_solutions(inst, limit=2)
            self.assertEqual(count, 1)

    def test_verifier_rejects_bad_grid(self):
        from tasks import nonogram
        from solvers import nonogram_v2
        inst = nonogram.make(77, rows=6, cols=6)
        grid = nonogram_v2.solve(inst)["solution"]
        self.assertTrue(nonogram.verify(inst, grid))
        grid[0][0] = 1 - grid[0][0]
        self.assertFalse(nonogram.verify(inst, grid))
        self.assertFalse(nonogram.verify(inst, []))


class TestSkewb(unittest.TestCase):
    def setUp(self):
        try:
            from tasks import skewb
        except Exception as exc:  # pragma: no cover
            self.skipTest(f"skewb module unavailable: {exc}")
        self.skewb = skewb

    def test_moves_are_order_three_and_inverse(self):
        s = self.skewb
        for face in "BLRU":
            state = s.SOLVED
            for _ in range(3):
                state = s.apply_move(state, face)
            self.assertTrue(s.solved(state), face)
            self.assertFalse(s.solved(s.apply_move(s.SOLVED, face)))
            self.assertTrue(s.solved(s.apply_move(s.apply_move(s.SOLVED, face), face + "'")))

    def test_scramble_verify_and_v2(self):
        s = self.skewb
        for seed in (1, 2, 3, 4, 5):
            for length in (5, 8, 11):
                inst = s.make(seed * 100 + length, length)
                state = s.apply_solution(s.SOLVED, inst["scramble"])
                inst2 = dict(inst)
                # verify accepts the inverse of the scramble
                inverse = [m + "'" if not m.endswith("'") else m[:-1] for m in reversed(inst["scramble"])]
                self.assertTrue(s.verify(inst, inverse))
                self.assertFalse(s.verify(inst, []))
                self.assertIsNotNone(state)
        inst = s.make(4242, 8)
        res = s.solve(inst, variant="v2", time_limit=5.0, node_limit=300000)
        self.assertIsNotNone(res["solution"])
        self.assertTrue(s.verify(inst, res["solution"]))


class TestManifestAndResults(unittest.TestCase):
    def test_seed_hash(self):
        seeds = (ROOT / "seeds.json").read_bytes()
        recorded = (ROOT / "SEEDS.sha256").read_text().split()[0]
        self.assertEqual(hashlib.sha256(seeds).hexdigest(), recorded)

    def test_seed_counts(self):
        data = json.loads((ROOT / "seeds.json").read_text())
        self.assertEqual(len(data["nonogram"]["train"]), 30)
        self.assertEqual(len(data["nonogram"]["val"]), 30)
        self.assertEqual(len(data["nonogram"]["frozen"]), 60)
        self.assertEqual(len(data["skewb"]["train"]), 30)
        self.assertEqual(len(data["skewb"]["val"]), 30)
        self.assertEqual(len(data["skewb"]["frozen"]), 60)

    def test_site_results_if_present(self):
        results = ROOT / "site" / "assets" / "results.json"
        if not results.exists():
            self.skipTest("results.json not built yet")
        data = json.loads(results.read_text())
        for task in ("nonogram", "skewb"):
            for split in ("train", "val", "frozen"):
                for variant in ("v0", "v1", "v2"):
                    s = data["tasks"][task]["splits"][split][variant]
                    self.assertEqual(s["trials"], len(json.loads((ROOT / "seeds.json").read_text())[task][split]))
                    self.assertLessEqual(s["solved"], s["trials"])


if __name__ == "__main__":
    unittest.main()
