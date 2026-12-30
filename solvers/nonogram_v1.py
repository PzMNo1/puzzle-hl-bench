"""Nonogram v1: row-pattern search with column-prefix feasibility pruning.

For every column we track the bits already fixed by the rows chosen so far and
ask whether the remaining cells can still complete the column clue. This is
the first improvement after seeing v0 time out: it uses the column clues
before the whole board is filled.
"""

from functools import lru_cache
import time

VARIANT = "v1"


def _patterns(clue, n):
    clue = tuple(clue)
    if not clue:
        return [0]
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
    return out


@lru_cache(maxsize=None)
def _feasible(clue, height, filled, prefix_len):
    """Can a partial column (top ``prefix_len`` cells = ``filled``) be completed?

    DP over (number of completed clue runs, current run length).
    """
    clue = tuple(clue)
    states = {(0, 0)}
    for r in range(prefix_len):
        bit = (filled >> r) & 1
        nxt = set()
        for j, run in states:
            if bit:
                if j < len(clue) and run < clue[j]:
                    nxt.add((j, run + 1))
            else:
                if run:
                    if j < len(clue) and run == clue[j]:
                        nxt.add((j + 1, 0))
                else:
                    nxt.add((j, run))
        states = nxt
        if not states:
            return False
    remaining = height - prefix_len
    for j, run in states:
        if run == 0:
            if j == len(clue):
                return True
            needed = sum(clue[j:]) + (len(clue) - j - 1)
        else:
            if j >= len(clue) or run > clue[j]:
                continue
            needed = (clue[j] - run) + sum(clue[j + 1:]) + (len(clue) - j - 1)
        if needed <= remaining:
            return True
    return False


def solve(instance, time_limit=2.0, node_limit=50_000):
    rows, cols = instance["size"]
    row_options = [_patterns(clue, cols) for clue in instance["row_clues"]]
    col_clues = [tuple(clue) for clue in instance["col_clues"]]
    chosen = []
    nodes = 0
    start = time.perf_counter()
    reason = None
    found = None

    def columns_ok(r):
        for c in range(cols):
            filled = 0
            for q in range(r + 1):
                filled |= ((chosen[q] >> c) & 1) << q
            if not _feasible(col_clues[c], rows, filled, r + 1):
                return False
        return True

    def dfs(r):
        nonlocal nodes, reason, found
        if time.perf_counter() - start > time_limit:
            reason = "time_limit"
            return False
        if nodes > node_limit:
            reason = "node_limit"
            return False
        if r == rows:
            found = [[(chosen[q] >> c) & 1 for c in range(cols)] for q in range(rows)]
            return True
        for mask in row_options[r]:
            nodes += 1
            chosen.append(mask)
            if columns_ok(r) and dfs(r + 1):
                return True
            chosen.pop()
            if reason is not None:
                return False
        return False

    ok = dfs(0)
    return {
        "solution": found if ok else None,
        "nodes": nodes,
        "seconds": round(time.perf_counter() - start, 4),
        "reason": None if ok else (reason or "unsat"),
    }
