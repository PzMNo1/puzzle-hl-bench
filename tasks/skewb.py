"""A compact Skewb model and three search-based solver iterations.

State is a 14-int tuple: six center piece IDs, followed by eight corner
codes ``piece * 3 + orientation``. Center orientations are not represented.
Python scrambles use random.Random(seed), with consecutive turns on one face
excluded. No solver reads the scramble sequence after constructing the state.
"""
from __future__ import annotations

import random
import time
from collections import deque

SOLVE_VARIANTS = ("v0", "v1", "v2")
FACES = ("B", "L", "R", "U")
MOVES = ("B", "B'", "L", "L'", "R", "R'", "U", "U'")
SOLVED = tuple(range(6)) + tuple(i * 3 for i in range(8))

# For each move, these cycles list destination positions in clockwise order.
# The corner orientation increment is applied to each listed destination.
_MOVE_DATA = {
    "B":  (((5, 1, 3),), ((2, 4, 1),), (0, 1, 2, 4), 1),
    "L":  (((2, 1, 5),), ((6, 5, 0),), (0, 4, 6, 5), 2),
    "R":  (((4, 3, 1),), ((3, 0, 5),), (0, 1, 3, 5), 2),
    "U":  (((0, 5, 3),), ((6, 0, 3),), (0, 2, 3, 6), 2),
}
_FACE_INDEX = {face: i for i, face in enumerate(FACES)}
_INVERSE = {face: face + "'" for face in FACES}
_INVERSE.update({face + "'": face for face in FACES})
_MOVE_FACE = {move: move[0] for move in MOVES}


def _rotate_cycle(values, cycle, direction):
    out = list(values)
    if direction == 1:
        for i, dest in enumerate(cycle):
            out[dest] = values[cycle[i - 1]]
    else:
        for i, dest in enumerate(cycle):
            out[dest] = values[cycle[(i + 1) % len(cycle)]]
    return out


def apply_move(state, move):
    """Apply one of the eight quarter turns to an immutable state tuple."""
    if move not in MOVES:
        raise ValueError(f"invalid Skewb move: {move!r}")
    face = move[0]
    prime = move.endswith("'")
    center_cycles, corner_cycles, twisted, clockwise_twist = _MOVE_DATA[face]
    direction = -1 if prime else 1
    delta = (-clockwise_twist if prime else clockwise_twist) % 3
    out = list(state)
    for cycle in center_cycles:
        out = _rotate_cycle(out, cycle, direction)
    # Corner codes rotate as pieces, then receive the destination twist.
    corner_start = 6
    for cycle in corner_cycles:
        old = out[:]
        for i, dest in enumerate(cycle):
            src = cycle[i - 1] if direction == 1 else cycle[(i + 1) % len(cycle)]
            out[corner_start + dest] = old[corner_start + src]
    for pos in twisted:
        code = out[corner_start + pos]
        out[corner_start + pos] = (code // 3) * 3 + ((code % 3 + delta) % 3)
    return tuple(out)


def apply_solution(state, moves):
    """Apply a sequence of moves and return the resulting immutable state."""
    for move in moves:
        state = apply_move(state, move)
    return state


def solved(state):
    return tuple(state) == SOLVED


def make(seed, length):
    """Return a deterministic legal random walk with no adjacent same face."""
    if not isinstance(length, int) or length < 1:
        raise ValueError("length must be a positive integer")
    rng = random.Random(seed)
    while True:
        scramble = []
        last_face = None
        for _ in range(length):
            choices = [m for m in MOVES if _MOVE_FACE[m] != last_face]
            move = rng.choice(choices)
            scramble.append(move)
            last_face = _MOVE_FACE[move]
        if not solved(apply_solution(SOLVED, scramble)):
            return {"task": "skewb", "seed": seed, "length": length,
                    "scramble": scramble}


def verify(instance, solution):
    """Check that a string-move solution solves the supplied scramble."""
    try:
        if not isinstance(instance, dict):
            return False
        if instance.get("task") != "skewb":
            return False
        state = apply_solution(SOLVED, instance["scramble"])
        if not isinstance(solution, list):
            return False
        return solved(apply_solution(state, solution))
    except (KeyError, TypeError, ValueError):
        return False


def _inverse_path(path):
    return [_INVERSE[m] for m in reversed(path)]


def _start_state(instance):
    if not isinstance(instance, dict) or instance.get("task") != "skewb":
        raise ValueError("expected a Skewb instance")
    state = apply_solution(SOLVED, instance["scramble"])
    return state


def _result(solution, nodes, started, reason=None):
    answer = {"solution": solution, "nodes": nodes,
              "seconds": max(0.0, time.perf_counter() - started)}
    if reason is not None:
        answer["reason"] = reason
    return answer


def _expired(started, time_limit, nodes, node_limit):
    return nodes >= node_limit or time.perf_counter() - started >= time_limit


def _solve_v0(instance, time_limit=5.0, node_limit=2_000_000):
    """Naive iterative deepening with inverse-only pruning."""
    started = time.perf_counter()
    try:
        root = _start_state(instance)
    except (KeyError, TypeError, ValueError) as exc:
        return _result(None, 0, started, f"invalid instance: {exc}")
    if solved(root):
        return _result([], 0, started)
    nodes = 0
    path = []
    answer = None
    limited = False

    def visit(state, remaining, previous):
        nonlocal nodes, answer, limited
        if _expired(started, time_limit, nodes, node_limit):
            limited = True
            return False
        nodes += 1
        if solved(state):
            answer = list(path)
            return True
        if remaining == 0:
            return False
        for move in MOVES:
            if previous and move == _INVERSE[previous]:
                continue
            path.append(move)
            if visit(apply_move(state, move), remaining - 1, move):
                return True
            path.pop()
            if limited:
                return False
        return False

    # The standard Skewb diameter is 11, so this bound is independent of the
    # task's scramble and its declared length.
    for depth in range(12):
        if visit(root, depth, None):
            return _result(answer, nodes, started)
        if limited:
            return _result(None, nodes, started, "time_limit" if time.perf_counter() - started >= time_limit else "node_limit")
    return _result(None, nodes, started, "search_exhausted")


def _build_solved_table(max_depth, started, time_limit, node_limit):
    """BFS table mapping each nearby state to a path that solves it."""
    table = {SOLVED: ()}
    queue = deque([(SOLVED, None)])
    nodes = 0
    while queue:
        state, previous = queue.popleft()
        depth = len(table[state])
        if depth >= max_depth:
            continue
        if _expired(started, time_limit, nodes, node_limit):
            return None, nodes
        nodes += 1
        toward_solved = table[state]
        for move in MOVES:
            if previous and _MOVE_FACE[move] == _MOVE_FACE[previous]:
                continue
            child = apply_move(state, move)
            if child not in table:
                table[child] = (_INVERSE[move],) + toward_solved
                queue.append((child, move))
    return table, nodes


def _bidir_search(instance, time_limit, node_limit, table, count_table_nodes,
                  started=None, initial_nodes=0):
    if started is None:
        started = time.perf_counter()
    try:
        root = _start_state(instance)
    except (KeyError, TypeError, ValueError) as exc:
        return _result(None, 0, started, f"invalid instance: {exc}")
    if solved(root):
        return _result([], 0, started)
    nodes = initial_nodes
    if table is None:
        table, built = _build_solved_table(5, started, time_limit, node_limit)
        if table is None:
            why = "time_limit" if time.perf_counter() - started >= time_limit else "node_limit"
            return _result(None, built, started, why)
        if count_table_nodes:
            nodes += built
    direct = table.get(root)
    if direct is not None:
        return _result(list(direct), nodes, started)
    parents = {root: (None, None)}
    queue = deque([(root, None, 0)])
    while queue:
        state, previous, depth = queue.popleft()
        if depth >= 6:
            continue
        if _expired(started, time_limit, nodes, node_limit):
            why = "time_limit" if time.perf_counter() - started >= time_limit else "node_limit"
            return _result(None, nodes, started, why)
        nodes += 1
        for move in MOVES:
            if previous and _MOVE_FACE[move] == _MOVE_FACE[previous]:
                continue
            child = apply_move(state, move)
            if child in parents:
                continue
            parents[child] = (state, move)
            tail = table.get(child)
            if tail is not None:
                head = []
                cursor = child
                while parents[cursor][0] is not None:
                    parent, edge = parents[cursor]
                    head.append(edge)
                    cursor = parent
                head.reverse()
                return _result(head + list(tail), nodes, started)
            queue.append((child, move, depth + 1))
    return _result(None, nodes, started, "search_exhausted")


def _solve_v1(instance, time_limit=5.0, node_limit=2_000_000):
    """Bidirectional BFS that rebuilds its solved-side depth-5 table per call."""
    return _bidir_search(instance, time_limit, node_limit, None, True)


_V2_TABLE = None


def _solve_v2(instance, time_limit=5.0, node_limit=2_000_000):
    """Bidirectional BFS using a shared solved-side depth-5 transposition table."""
    started = time.perf_counter()
    try:
        root = _start_state(instance)
    except (KeyError, TypeError, ValueError) as exc:
        return _result(None, 0, started, f"invalid instance: {exc}")
    if solved(root):
        return _result([], 0, started)
    if time_limit <= 0 or node_limit <= 0:
        return _result(None, 0, started, "time_limit" if time_limit <= 0 else "node_limit")
    global _V2_TABLE
    nodes = 0
    if _V2_TABLE is None:
        _V2_TABLE, nodes = _build_solved_table(5, started, time_limit, node_limit)
        if _V2_TABLE is None:
            why = "time_limit" if time.perf_counter() - started >= time_limit else "node_limit"
            return _result(None, nodes, started, why)
    # The shared table is derived only from solved-state moves. Its cold-build
    # work is charged to the first call and then amortized across later calls.
    return _bidir_search(instance, time_limit, node_limit, _V2_TABLE, False,
                         started=started, initial_nodes=nodes)


def solve(instance, variant="v2", time_limit=5.0, node_limit=2_000_000):
    """Search from the scrambled state. Variants return honest limit failures."""
    if variant not in SOLVE_VARIANTS:
        raise ValueError(f"unknown solver variant {variant!r}")
    if variant == "v0":
        return _solve_v0(instance, time_limit, node_limit)
    if variant == "v1":
        return _solve_v1(instance, time_limit, node_limit)
    return _solve_v2(instance, time_limit, node_limit)
