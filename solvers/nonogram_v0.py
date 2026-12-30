"""Nonogram v0: naive row-pattern search, column clues checked only at the end."""

import time

VARIANT = "v0"


def _runs(line):
    out, n = [], 0
    for v in line:
        if v:
            n += 1
        elif n:
            out.append(n)
            n = 0
    if n:
        out.append(n)
    return out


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


def solve(instance, time_limit=2.0, node_limit=50_000):
    rows, cols = instance["size"]
    row_options = [_patterns(clue, cols) for clue in instance["row_clues"]]
    col_clues = [list(clue) for clue in instance["col_clues"]]
    chosen = []
    nodes = 0
    start = time.perf_counter()
    reason = None
    found = None

    def dfs(r):
        nonlocal nodes, reason, found
        if time.perf_counter() - start > time_limit:
            reason = "time_limit"
            return False
        if nodes > node_limit:
            reason = "node_limit"
            return False
        if r == rows:
            for c in range(cols):
                line = [(chosen[q] >> c) & 1 for q in range(rows)]
                if _runs(line) != col_clues[c]:
                    return False
            found = [[(chosen[q] >> c) & 1 for c in range(cols)] for q in range(rows)]
            return True
        for mask in row_options[r]:
            nodes += 1
            chosen.append(mask)
            if dfs(r + 1):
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
