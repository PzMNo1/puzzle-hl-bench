"""Nonogram v2: line-candidate propagation + MRV backtracking (compact).

Each row/column keeps the set of bitmask patterns still compatible with its
clue. Forced cells are propagated across lines until stable; if lines remain
ambiguous we branch on the one with the fewest candidates. This is the final
hand-written solver of the iteration log.
"""

import time

VARIANT = "v2"


def _patterns(clue, n, cache):
    key = (tuple(clue), n)
    if key in cache:
        return cache[key]
    clue = key[0]
    if not clue:
        out = (0,)
    else:
        out = []
        stack = [(0, 0, 0)]
        # explicit stack keeps the compact generator cheap and readable
        while stack:
            i, pos, mask = stack.pop()
            if i == len(clue):
                out.append(mask)
                continue
            length = clue[i]
            tail = sum(clue[i + 1:]) + (len(clue) - i - 1)
            for start in range(pos, n - length - tail + 1):
                stack.append((i + 1, start + length + 1,
                              mask | (((1 << length) - 1) << start)))
        out = tuple(out)
    cache[key] = out
    return out


def _prop(row, col, rows, cols, todo):
    while todo:
        kind, i = todo.pop()
        sets, width, other, other_width = (row, cols, col, rows) if kind == 0 else (col, rows, row, cols)
        cand = sets[i]
        if not cand:
            return False
        one = (1 << width) - 1
        anyb = 0
        for m in cand:
            one &= m
            anyb |= m
        zero = ((1 << width) - 1) & ~anyb
        for k in range(other_width):
            bit = 1 << k
            if one & bit or zero & bit:
                want = 1 if one & bit else 0
                new = {m for m in other[k] if ((m >> i) & 1) == want}
                if not new:
                    return False
                if len(new) != len(other[k]):
                    other[k] = new
                    todo.append((1 - kind, k))
    return True


def solve(instance, time_limit=2.0, node_limit=50_000):
    rows, cols = instance["size"]
    cache = {}
    row = [{*_patterns(clue, cols, cache)} for clue in instance["row_clues"]]
    col = [{*_patterns(clue, rows, cache)} for clue in instance["col_clues"]]
    start = time.perf_counter()
    nodes = 0
    aborted = None

    def rec(r_sets, c_sets):
        nonlocal nodes, aborted
        nodes += 1
        if nodes > node_limit:
            aborted = "node_limit"
            return None
        if time.perf_counter() - start > time_limit:
            aborted = "time_limit"
            return None
        todo = [(0, i) for i in range(rows)] + [(1, j) for j in range(cols)]
        if not _prop(r_sets, c_sets, rows, cols, todo):
            return None
        best = None
        for i in range(rows):
            if len(r_sets[i]) > 1 and (best is None or len(r_sets[i]) < best[0]):
                best = (len(r_sets[i]), 0, i)
        for j in range(cols):
            if len(c_sets[j]) > 1 and (best is None or len(c_sets[j]) < best[0]):
                best = (len(c_sets[j]), 1, j)
        if best is None:
            return [[(next(iter(r_sets[i])) >> j) & 1 for j in range(cols)] for i in range(rows)]
        _, kind, index = best
        source = r_sets if kind == 0 else c_sets
        for mask in sorted(source[index]):
            r2 = [set(s) for s in r_sets]
            c2 = [set(s) for s in c_sets]
            (r2 if kind == 0 else c2)[index] = {mask}
            grid = rec(r2, c2)
            if grid is not None:
                return grid
            if aborted:
                return None
        return None

    grid = rec(row, col)
    return {
        "solution": grid,
        "nodes": nodes,
        "seconds": round(time.perf_counter() - start, 4),
        "reason": None if grid is not None else (aborted or "unsat"),
    }
