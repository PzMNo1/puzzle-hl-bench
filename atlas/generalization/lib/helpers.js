'use strict';

// Shared construction helpers for the generalization generators.
// Nothing here calls a puzzle solver; constructors are independent of the
// solver under test.

const DIRS = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };

function neighbors(r, c, rows, cols) {
  const out = [];
  if (r > 0) out.push([r - 1, c]);
  if (r + 1 < rows) out.push([r + 1, c]);
  if (c > 0) out.push([r, c - 1]);
  if (c + 1 < cols) out.push([r, c + 1]);
  return out;
}

function zeros(rows, cols, value = 0) {
  return Array.from({ length: rows }, () => Array(cols).fill(value));
}

function blankGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(null));
}

// Flood fill over cells for which pred(r,c) is true. Returns a list of
// components, each an array of [r,c].
function components(rows, cols, pred) {
  const seen = zeros(rows, cols, false);
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (seen[r][c] || !pred(r, c)) continue;
    const cells = [[r, c]], q = [[r, c]];
    seen[r][c] = true;
    for (let i = 0; i < q.length; i++) {
      const [y, x] = q[i];
      for (const [yy, xx] of neighbors(y, x, rows, cols)) {
        if (seen[yy][xx] || !pred(yy, xx)) continue;
        seen[yy][xx] = true;
        q.push([yy, xx]);
        cells.push([yy, xx]);
      }
    }
    out.push(cells);
  }
  return out;
}

function isConnected(cells, rows, cols) {
  if (!cells.length) return false;
  const set = new Set(cells.map(([r, c]) => r * cols + c));
  const start = cells[0];
  const seen = new Set([start[0] * cols + start[1]]);
  const q = [start];
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    for (const [rr, cc] of neighbors(r, c, rows, cols)) {
      const k = rr * cols + cc;
      if (set.has(k) && !seen.has(k)) { seen.add(k); q.push([rr, cc]); }
    }
  }
  return seen.size === set.size;
}

// Random rectangle partition by recursive guillotine cuts.
function splitRectangles(rng, rows, cols, target) {
  const boxes = [{ r: 0, c: 0, h: rows, w: cols }];
  let guard = 0;
  while (boxes.length < target && guard++ < target * 20) {
    const cuts = [];
    boxes.forEach((b, bi) => {
      for (let i = 1; i < b.h; i++) cuts.push({ bi, axis: 'h', at: b.r + i });
      for (let j = 1; j < b.w; j++) cuts.push({ bi, axis: 'v', at: b.c + j });
    });
    if (!cuts.length) break;
    const cut = rng.pick(cuts);
    const b = boxes[cut.bi];
    boxes.splice(cut.bi, 1);
    if (cut.axis === 'h') {
      const top = cut.at - b.r;
      boxes.push({ r: b.r, c: b.c, h: top, w: b.w });
      boxes.push({ r: cut.at, c: b.c, h: b.h - top, w: b.w });
    } else {
      const left = cut.at - b.c;
      boxes.push({ r: b.r, c: b.c, h: b.h, w: left });
      boxes.push({ r: b.r, c: cut.at, h: b.h, w: b.w - left });
    }
  }
  return boxes;
}

function ownerFromRects(boxes, rows, cols) {
  const owner = Array(rows * cols).fill(-1);
  boxes.forEach((b, id) => {
    for (let r = b.r; r < b.r + b.h; r++) for (let c = b.c; c < b.c + b.w; c++) owner[r * cols + c] = id;
  });
  return owner;
}

// Multi-source growth. `seedGroups` is an array of arrays of flat cell
// indices; each group becomes one connected region containing its seeds.
function growRegions(rng, rows, cols, seedGroups) {
  const owner = Array(rows * cols).fill(-1);
  const groups = seedGroups.map((g) => g.slice());
  const frontiers = groups.map(() => new Set());
  groups.forEach((cells, gid) => {
    for (const cell of cells) {
      if (owner[cell] !== -1) throw new Error('seed groups overlap');
      owner[cell] = gid;
    }
  });
  function refresh(gid) {
    for (const cell of groups[gid]) {
      const r = Math.floor(cell / cols), c = cell % cols;
      for (const [rr, cc] of neighbors(r, c, rows, cols)) {
        const k = rr * cols + cc;
        if (owner[k] === -1) frontiers[gid].add(k);
      }
    }
  }
  groups.forEach((_, gid) => refresh(gid));
  const total = rows * cols;
  let assigned = groups.reduce((n, g) => n + g.length, 0);
  function viable(gid) {
    const live = [];
    for (const cell of frontiers[gid]) if (owner[cell] === -1) live.push(cell);
    frontiers[gid] = new Set(live);
    return live;
  }
  while (assigned < total) {
    const live = groups.map((_, gid) => viable(gid));
    const options = [];
    for (let gid = 0; gid < groups.length; gid++) if (live[gid].length) options.push(gid);
    if (!options.length) break;
    const gid = rng.pick(options);
    const cell = rng.pick(live[gid]);
    owner[cell] = gid;
    groups[gid].push(cell);
    assigned++;
    const r = Math.floor(cell / cols), c = cell % cols;
    for (const [rr, cc] of neighbors(r, c, rows, cols)) {
      const k = rr * cols + cc;
      if (owner[k] === -1) frontiers[gid].add(k);
    }
  }
  if (assigned !== total) throw new Error('region growth could not cover the board');
  return { owner, groups };
}

// Border convention used by border-below puzzles (Nanro, LITS, Norinori,
// Magnets, Moonsun, Ncells): h[r][c] separates (r,c) from (r+1,c);
// v[r][c] separates (r,c) from (r,c+1). Arrays are padded to rows x cols.
function bordersBelow(owner, rows, cols) {
  const h = zeros(rows, cols, false), v = zeros(rows, cols, false);
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c < cols; c++) h[r][c] = owner[r * cols + c] !== owner[(r + 1) * cols + c];
  for (let r = 0; r < rows; r++) for (let c = 0; c + 1 < cols; c++) v[r][c] = owner[r * cols + c] !== owner[r * cols + c + 1];
  return { hBorders: h, vBorders: v };
}

// Edge objects follow two conventions in the site code.
// - Heyawake: h_{r}_{c} is the border above (r,c), v_{r}_{c} the border left.
// - Chocona / Country Road: h_{r}_{c} is again the border above (r,c), but
//   v_{r}_{c} is the border to the right of (r,c) (i.e. between c and c+1).
function edgeObjectLeft(owner, rows, cols) {
  const edges = {};
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r > 0 && owner[r * cols + c] !== owner[(r - 1) * cols + c]) edges[`h_${r}_${c}`] = true;
    if (c > 0 && owner[r * cols + c] !== owner[r * cols + c - 1]) edges[`v_${r}_${c}`] = true;
  }
  return edges;
}
function edgeObjectRight(owner, rows, cols) {
  const edges = {};
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r > 0 && owner[r * cols + c] !== owner[(r - 1) * cols + c]) edges[`h_${r}_${c}`] = true;
    if (c + 1 < cols && owner[r * cols + c] !== owner[r * cols + c + 1]) edges[`v_${r}_${c}`] = true;
  }
  return edges;
}

// Random simple loop through grid cells (cell centres), built from a 2x2
// square by repeatedly replacing an edge with a two-cell detour. Returns the
// cycle as an array of [r,c] in cyclic order.
function cellLoop(rng, rows, cols, opts = {}) {
  const minCells = opts.minCells || 6;
  const maxCells = Math.min(opts.maxCells || rows * cols, rows * cols);
  const attempts = opts.attempts || 80;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const r = rng.int(rows - 1), c = rng.int(cols - 1);
    let path = [[r, c], [r, c + 1], [r + 1, c + 1], [r + 1, c]];
    let used = new Set(path.map(([y, x]) => y * cols + x));
    for (let guard = 0; guard < rows * cols * 4 && path.length + 2 <= maxCells; guard++) {
      const options = [];
      for (let i = 0; i < path.length; i++) {
        const [r1, c1] = path[i], [r2, c2] = path[(i + 1) % path.length];
        if (r1 === r2) {
          for (const dr of [-1, 1]) {
            // u -> w1 -> w2 -> v, where w1 touches u and w2 touches v.
            const w1 = [r1 + dr, c1], w2 = [r1 + dr, c2];
            if (w1[0] < 0 || w1[0] >= rows) continue;
            const k1 = w1[0] * cols + w1[1], k2 = w2[0] * cols + w2[1];
            if (used.has(k1) || used.has(k2)) continue;
            options.push({ i, w1, w2 });
          }
        } else {
          for (const dc of [-1, 1]) {
            const w1 = [r1, c1 + dc], w2 = [r2, c1 + dc];
            if (w1[1] < 0 || w1[1] >= cols) continue;
            const k1 = w1[0] * cols + w1[1], k2 = w2[0] * cols + w2[1];
            if (used.has(k1) || used.has(k2)) continue;
            options.push({ i, w1, w2 });
          }
        }
      }
      if (!options.length) break;
      const { i, w1, w2 } = rng.pick(options);
      path = path.slice(0, i + 1).concat([w1, w2], path.slice(i + 1));
      used.add(w1[0] * cols + w1[1]);
      used.add(w2[0] * cols + w2[1]);
    }
    if (path.length >= minCells) return path;
  }
  throw new Error('could not build a cell loop');
}

// Edge arrays of a cell loop (the convention used by Masyu/Moonsun).
function loopEdges(path, rows, cols) {
  const h = zeros(rows, Math.max(0, cols - 1), false);
  const v = zeros(Math.max(0, rows - 1), cols, false);
  for (let i = 0; i < path.length; i++) {
    const [r1, c1] = path[i], [r2, c2] = path[(i + 1) % path.length];
    if (r1 === r2) h[r1][Math.min(c1, c2)] = true;
    else v[Math.min(r1, r2)][c1] = true;
  }
  return { h, v };
}

// Direction (u,d,l,r) from one adjacent cell to another.
function directionBetween([r1, c1], [r2, c2]) {
  if (r2 === r1 - 1) return 'u';
  if (r2 === r1 + 1) return 'd';
  if (c2 === c1 - 1) return 'l';
  if (c2 === c1 + 1) return 'r';
  throw new Error('cells are not adjacent');
}

// Port mask (u=1,d=2,l=4,r=8) - the same encoding as the site's loop tiles.
const PORTS = { u: 1, d: 2, l: 4, r: 8 };
const TILES = [
  [null, 0],
  [['u', 'd'], 1],
  [['r', 'l'], 2],
  [['u', 'r'], 3],
  [['u', 'l'], 4],
  [['d', 'l'], 5],
  [['d', 'r'], 6],
];
function tileForDirs(a, b) {
  const key = [a, b].slice().sort().join('');
  for (const [dirs, type] of TILES.slice(1)) {
    if (dirs.slice().sort().join('') === key) return type;
  }
  throw new Error(`invalid loop pair ${a},${b}`);
}
function tileMask(type) {
  return [0, 3, 12, 9, 5, 6, 10][type];
}

function loopTiles(path, rows, cols) {
  const grid = zeros(rows, cols, 0);
  for (let i = 0; i < path.length; i++) {
    const cur = path[i], prev = path[(i + path.length - 1) % path.length], next = path[(i + 1) % path.length];
    grid[cur[0]][cur[1]] = tileForDirs(directionBetween(cur, prev), directionBetween(cur, next));
  }
  return grid;
}

function shuffleCells(rng, rows, cols) {
  return rng.shuffle(Array.from({ length: rows * cols }, (_, i) => [Math.floor(i / cols), i % cols]));
}

// Random connected set with no orthogonally adjacent black cells, keeping
// the white cells connected. Returns a boolean black grid.
function independentBlack(rng, rows, cols, target, opts = {}) {
  const black = zeros(rows, cols, false);
  const whiteConnected = () => {
    const whites = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!black[r][c]) whites.push([r, c]);
    return isConnected(whites, rows, cols);
  };
  const cells = shuffleCells(rng, rows, cols);
  let count = 0;
  for (const [r, c] of cells) {
    if (count >= target) break;
    if (neighbors(r, c, rows, cols).some(([rr, cc]) => black[rr][cc])) continue;
    black[r][c] = true;
    if (!whiteConnected()) black[r][c] = false;
    else count++;
  }
  return { black, count };
}

module.exports = {
  PORTS, DIRS, neighbors, zeros, blankGrid, components, isConnected, splitRectangles,
  ownerFromRects, growRegions, bordersBelow, edgeObjectLeft, edgeObjectRight, cellLoop, loopEdges,
  directionBetween, tileForDirs, tileMask, loopTiles, shuffleCells, independentBlack,
};
