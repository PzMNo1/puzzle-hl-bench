"""Skewb invariants and solver tests. Run ``python3 tests/test_skewb.py --bench`` for timings."""
import random
import sys
import unittest
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tasks.skewb import (
    MOVES, SOLVED, SOLVE_VARIANTS, apply_move, apply_solution, make, solve,
    solved, verify,
)


class SkewbModelTests(unittest.TestCase):
    def test_each_move_has_order_three_and_inverse(self):
        for face in "BLRU":
            clockwise, prime = face, face + "'"
            self.assertEqual(apply_solution(SOLVED, [clockwise] * 3), SOLVED)
            self.assertEqual(apply_solution(SOLVED, [prime] * 3), SOLVED)
            self.assertEqual(apply_solution(apply_move(SOLVED, clockwise), [prime]), SOLVED)
            self.assertEqual(apply_solution(apply_move(SOLVED, prime), [clockwise]), SOLVED)

    def test_exact_clockwise_and_prime_assignments(self):
        centers_clock = {
            "B": {5: 3, 1: 5, 3: 1}, "L": {2: 5, 1: 2, 5: 1},
            "R": {4: 1, 3: 4, 1: 3}, "U": {0: 3, 5: 0, 3: 5},
        }
        corners_clock = {
            "B": {2: 1, 4: 2, 1: 4}, "L": {6: 0, 5: 6, 0: 5},
            "R": {3: 5, 0: 3, 5: 0}, "U": {6: 3, 0: 6, 3: 0},
        }
        twists = {"B": ([0, 1, 2, 4], 1), "L": ([0, 4, 6, 5], 2),
                  "R": ([0, 1, 3, 5], 2), "U": ([0, 2, 3, 6], 2)}
        for face in "BLRU":
            for move, reverse in ((face, False), (face + "'", True)):
                expected = list(SOLVED)
                c_map = centers_clock[face]
                k_map = corners_clock[face]
                if reverse:
                    c_map = {v: k for k, v in c_map.items()}
                    k_map = {v: k for k, v in k_map.items()}
                for dest, src in c_map.items():
                    expected[dest] = SOLVED[src]
                for dest, src in k_map.items():
                    expected[6 + dest] = SOLVED[6 + src]
                positions, delta = twists[face]
                if reverse:
                    delta = -delta
                for pos in positions:
                    code = expected[6 + pos]
                    expected[6 + pos] = code // 3 * 3 + (code % 3 + delta) % 3
                self.assertEqual(apply_move(SOLVED, move), tuple(expected), move)

    def test_permutation_invariants_and_move_validation(self):
        state = SOLVED
        for move in ["B", "U'", "R", "L'", "B'", "U"]:
            state = apply_move(state, move)
            self.assertEqual(sorted(state[:6]), list(range(6)))
            self.assertEqual(sorted(x // 3 for x in state[6:]), list(range(8)))
        with self.assertRaises(ValueError):
            apply_move(SOLVED, "X")

    def test_make_is_repeatable_legal_and_varied(self):
        seen = Counter()
        for seed in range(96):
            a = make(seed, 20)
            self.assertEqual(a, make(seed, 20))
            self.assertEqual(len(a["scramble"]), 20)
            for x, y in zip(a["scramble"], a["scramble"][1:]):
                self.assertNotEqual(x[0], y[0])
            self.assertFalse(solved(apply_solution(SOLVED, a["scramble"])))
            seen.update(a["scramble"])
        self.assertEqual(set(seen), set(MOVES))
        self.assertEqual(make(9, 1), make(9, 1))

    def test_verify(self):
        for seed in range(20):
            instance = make(seed, 9)
            result = solve(instance, "v2", time_limit=10, node_limit=200_000)
            self.assertIsNotNone(result["solution"], result)
            self.assertTrue(verify(instance, result["solution"]))
            self.assertFalse(verify(instance, ["X"]))
        self.assertFalse(verify({"task": "other", "scramble": []}, []))

    def test_v1_and_v2_solve_all_lengths_five_through_eleven(self):
        for variant in ("v1", "v2"):
            for length in range(5, 12):
                instance = make(8000 + length, length)
                result = solve(instance, variant, time_limit=10, node_limit=200_000)
                self.assertIsNotNone(result["solution"], (variant, length, result))
                self.assertTrue(verify(instance, result["solution"]), (variant, length, result))
                self.assertLessEqual(len(result["solution"]), length)

    def test_v0_honors_limits_and_can_solve_short_cases(self):
        instance = make(123, 5)
        result = solve(instance, "v0", time_limit=5, node_limit=2_000_000)
        self.assertIsNotNone(result["solution"], result)
        self.assertTrue(verify(instance, result["solution"]))
        limited = solve(make(991, 11), "v0", time_limit=10, node_limit=1)
        self.assertIsNone(limited["solution"])
        self.assertEqual(limited["reason"], "node_limit")

    def test_solver_variant_and_invalid_instance(self):
        with self.assertRaises(ValueError):
            solve(make(1, 3), "v3")
        self.assertIsNone(solve({"task": "skewb", "scramble": ["X"]})["solution"])


def run_benchmark():
    """Fixed-seed run used verbatim by docs/skewb_notes.md."""
    rows = []
    for variant in SOLVE_VARIANTS:
        for length in (5, 8, 11):
            outcomes = []
            for seed in range(2400, 2424):
                instance = make(seed, length)
                if variant == "v0":
                    result = solve(instance, variant, time_limit=2.0, node_limit=200_000)
                else:
                    result = solve(instance, variant, time_limit=10.0, node_limit=2_000_000)
                outcomes.append(result)
                if result["solution"] is not None and not verify(instance, result["solution"]):
                    raise AssertionError((variant, seed, length, result))
            solved_count = sum(r["solution"] is not None for r in outcomes)
            nodes = sum(r["nodes"] for r in outcomes) / len(outcomes)
            seconds = sum(r["seconds"] for r in outcomes) / len(outcomes)
            lengths = [len(r["solution"]) for r in outcomes if r["solution"] is not None]
            rows.append((variant, length, solved_count, len(outcomes), nodes, seconds,
                         max(lengths) if lengths else "-"))
    print("variant length solved/total mean_nodes mean_seconds max_solution_len")
    for row in rows:
        print(f"{row[0]:7s} {row[1]:>6} {row[2]:>2}/{row[3]:<2} "
              f"{row[4]:10.1f} {row[5]:12.6f} {row[6]:>16}")


if __name__ == "__main__":
    if "--bench" in sys.argv:
        run_benchmark()
    else:
        unittest.main()
