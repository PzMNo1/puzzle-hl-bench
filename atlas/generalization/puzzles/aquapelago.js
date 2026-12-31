'use strict';

// Generalization generator for Aquapelago. The frozen task used a fixed 8x8
// parity lattice with every island of size one and a clue on every shaded
// cell. Here the board size is random, one parity class is shaded (which
// guarantees that every 2x2 square contains a shaded cell), and random cells
// of the opposite parity are added as diagonal connectors. Connectors merge
// the mandatory shaded cells into larger islands; a connector is kept only
// when the water cells stay orthogonally connected. One numbered clue is
// placed on each resulting island.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/aquapelago');
const H = require('../lib/helpers');

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const rowShift = rng.int(2), colShift = rng.int(2);
    const shaded = H.zeros(rows, cols, false);

    // The mandatory parity class hits every 2x2 square exactly once.
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if ((r + rowShift) % 2 === 0 && (c + colShift) % 2 === 0) shaded[r][c] = true;
    }

    // Optional diagonal connectors. Adding one never creates orthogonal
    // adjacency, and we only retain it while the water stays connected.
    const connectors = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if ((r + rowShift) % 2 === 1 && (c + colShift) % 2 === 1) connectors.push([r, c]);
    }
    for (const [r, c] of rng.shuffle(connectors)) {
      if (!rng.bool(rng.float(0.2, 0.75))) continue;
      if (shaded[r][c]) continue;
      shaded[r][c] = true;
      const water = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!shaded[y][x]) water.push([y, x]);
      if (!water.length || !H.isConnected(water, rows, cols)) shaded[r][c] = false;
    }

    // Islands are connected through diagonal adjacency only.
    const seen = H.zeros(rows, cols, false);
    const islands = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!shaded[r][c] || seen[r][c]) continue;
      const cells = [[r, c]], q = [[r, c]];
      seen[r][c] = true;
      for (let i = 0; i < q.length; i++) {
        const [y, x] = q[i];
        for (const [yy, xx] of [[y - 1, x - 1], [y - 1, x + 1], [y + 1, x - 1], [y + 1, x + 1]]) {
          if (yy < 0 || yy >= rows || xx < 0 || xx >= cols || !shaded[yy][xx] || seen[yy][xx]) continue;
          seen[yy][xx] = true;
          cells.push([yy, xx]);
          q.push([yy, xx]);
        }
      }
      islands.push(cells);
    }
    if (!islands.length) continue;

    const clues = {};
    for (const island of islands) {
      const [r, c] = rng.pick(island);
      clues[`${r},${c}`] = island.length;
    }
    const solution = shaded.map((row) => row.map((v) => (v ? 1 : 0)));
    return { instance: { rows, cols, clues, shadedBlocks: {} }, solution };
  }
  throw new Error('could not construct an Aquapelago board');
}

module.exports = { ...base, generate };
