"""Nonogram instances and the independent verifier for the HL benchmark.

A puzzle is a binary grid described only by row and column run-length clues.
A solution is any grid satisfying all clues. Solvers live in ``solvers/`` and
are intentionally separate from this generator/verifier code so that solver
code size and correctness can be measured independently.
"""

from functools import lru_cache
import random
import time


def runs(line):
    """Run lengths of the filled cells of a binary line."""
    out = []
    count = 0
    for value in line:
        if value:
            count += 1
        elif count:
            out.append(count)
            count = 0
    if count:
        out.append(count)
    return out


def make(seed, rows=10, cols=None, density=None, unique=False, max_attempts=100):
    """Deterministic seeded instance.

    When ``unique`` is true, instances with more than one solution are
    rejected (the demo site and frozen benchmark use unique instances).
    """
    cols = rows if cols is None else cols
    rng = random.Random(seed)
    for _ in range(max_attempts):
        p = density if density is not None else rng.uniform(0.42, 0.58)
        grid = [[1 if rng.random() < p else 0 for _ in range(cols)] for _ in range(rows)]
        instance = {
            "task": "nonogram",
            "seed": seed,
            "size": [rows, cols],
            "row_clues": [runs(row) for row in grid],
            "col_clues": [runs([grid[r][c] for r in range(rows)]) for c in range(cols)],
        }
        if not unique:
            return instance
        count, _ = count_solutions(instance, limit=2)
        if count == 1:
            instance["unique"] = True
            return instance
    raise RuntimeError("could not sample a unique puzzle inside max_attempts")


def verify(instance, solution):
    """True iff ``solution`` is a rows x cols 0/1 grid satisfying every clue."""
    if not isinstance(instance, dict) or solution is None:
        return False
    size = instance.get("size")
    row_clues = instance.get("row_clues")
    col_clues = instance.get("col_clues")
    if size is None or row_clues is None or col_clues is None:
        return False
    rows, cols = size
    if len(row_clues) != rows or len(col_clues) != cols:
        return False
    if not isinstance(solution, (list, tuple)) or len(solution) != rows:
        return False
    for row in solution:
        if not isinstance(row, (list, tuple)) or len(row) != cols:
            return False
        if any(value not in (0, 1, False, True) for value in row):
            return False
    for r in range(rows):
        if runs(solution[r]) != list(row_clues[r]):
            return False
    for c in range(cols):
        if runs([solution[r][c] for r in range(rows)]) != list(col_clues[c]):
            return False
    return True


# ---------------------------------------------------------------------------
# Solver used only for uniqueness checks while sampling instances.
# ---------------------------------------------------------------------------

@lru_cache(maxsize=None)
def _patterns(clue, n):
    clue = tuple(clue)
    if not clue:
        return (0,)
    out = []

    def rec(i, pos, mask):
        if i == len(clue):
            out.append(mask)
            return
        length = clue[i]
        tail = sum(clue[i + 1:]) + (len(clue) - i - 1)
        for start in range(pos, n - length - tail + 1):
            rec(i + 1, start + length + 1, mask | (((1 << length) - 1) << start))

    rec(0, 0, 0)
    return tuple(out)


def _propagate(row_sets, col_sets, rows, cols, todo=None):
    todo = list(todo) if todo is not None else (
        [(0, i) for i in range(rows)] + [(1, j) for j in range(cols)])
    while todo:
        kind, index = todo.pop()
        if kind == 0:
            sets, index_len = row_sets, cols
            other, other_len = col_sets, rows
        else:
            sets, index_len = col_sets, rows
            other, other_len = row_sets, cols
        candidates = sets[index]
        if not candidates:
            return False
        forced_one = (1 << index_len) - 1
        any_one = 0
        for mask in candidates:
            forced_one &= mask
            any_one |= mask
        forced_zero = ((1 << index_len) - 1) & ~any_one
        for k in range(other_len):
            bit = 1 << k
            if forced_one & bit or forced_zero & bit:
                want = 1 if forced_one & bit else 0
                new = {mask for mask in other[k] if ((mask >> index) & 1) == want}
                if not new:
                    return False
                if len(new) != len(other[k]):
                    other[k] = new
                    todo.append((1 - kind, k))
    return True


def _search(row_sets, col_sets, rows, cols, count, limit, deadline, node_cap, state):
    if state[1]:
        return 0, None
    state[0] += 1
    if state[0] > node_cap or time.perf_counter() > deadline:
        state[1] = True
        return 0, None
    if not _propagate(row_sets, col_sets, rows, cols):
        return 0, None
    best = None
    for r in range(rows):
        if len(row_sets[r]) > 1 and (best is None or len(row_sets[r]) < best[0]):
            best = (len(row_sets[r]), 0, r)
    for c in range(cols):
        if len(col_sets[c]) > 1 and (best is None or len(col_sets[c]) < best[0]):
            best = (len(col_sets[c]), 1, c)
    if best is None:
        grid = [[(next(iter(row_sets[r])) >> c) & 1 for c in range(cols)] for r in range(rows)]
        return 1, grid
    _, kind, index = best
    total, found = 0, None
    for mask in sorted((row_sets if kind == 0 else col_sets)[index]):
        if state[1]:
            break
        rs = [set(s) for s in row_sets]
        cs = [set(s) for s in col_sets]
        (rs if kind == 0 else cs)[index] = {mask}
        n, grid = _search(rs, cs, rows, cols, count, limit, deadline, node_cap, state)
        total += n
        if found is None and grid is not None:
            found = grid
        if not count:
            if found is not None:
                return 1, found
        elif total >= limit:
            return total, found
    return total, found


def count_solutions(instance, limit=2, node_cap=200_000, time_limit=10.0):
    """Count solutions up to ``limit`` (used for unique instance sampling)."""
    rows, cols = instance["size"]
    row_sets = [{*_patterns(tuple(clue), cols)} for clue in instance["row_clues"]]
    col_sets = [{*_patterns(tuple(clue), rows)} for clue in instance["col_clues"]]
    state = [0, False]
    deadline = time.perf_counter() + time_limit
    n, grid = _search(row_sets, col_sets, rows, cols, True, limit, deadline, node_cap, state)
    if state[1]:
        return limit, grid
    return n, grid
