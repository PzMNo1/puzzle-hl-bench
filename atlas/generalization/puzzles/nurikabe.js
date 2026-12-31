'use strict';

// Generalization generator for Nurikabe. The frozen module returned a fixed
// 4x4 board. Here a random connected black region (no 2x2 black block) is
// grown on 5x5..9x9 boards, then every white island is given exactly one
// clue equal to its size.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/nurikabe');
const H = require('../lib/helpers');

function growBlack(rng, rows, cols, target) {
  const black = H.zeros(rows, cols, false);
  const start = [rng.int(rows), rng.int(cols)];
  black[start[0]][start[1]] = true;
  const frontier = new Set([start[0] * cols + start[1]]);
  let count = 1;
  while (count < target) {
    const options = [];
    for (const cell of frontier) {
      const r = Math.floor(cell / cols), c = cell % cols;
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
        if (black[rr][cc]) continue;
        let ok = true;
        for (let y = rr - 1; y <= rr && ok; y++) {
          for (let x = cc - 1; x <= cc && ok; x++) {
            if (y < 0 || x < 0 || y + 1 >= rows || x + 1 >= cols) continue;
            let all = true;
            for (let yy = y; yy <= y + 1 && all; yy++) for (let xx = x; xx <= x + 1 && all; xx++) {
              if (!(black[yy][xx] || (yy === rr && xx === cc))) all = false;
            }
            if (all) ok = false;
          }
        }
        if (ok) options.push([rr, cc]);
      }
    }
    if (!options.length) break;
    const [r, c] = rng.pick(options);
    black[r][c] = true;
    frontier.add(r * cols + c);
    count++;
  }
  return black;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const target = Math.round(rows * cols * rng.float(0.25, 0.5));
    const black = growBlack(rng, rows, cols, target);
    const blackCount = black.flat().filter(Boolean).length;
    if (blackCount < 3 || blackCount >= rows * cols) continue;
    const whites = H.components(rows, cols, (r, c) => !black[r][c]);
    if (!whites.length) continue;
    const clues = {};
    for (const cells of whites) {
      const [r, c] = rng.pick(cells);
      clues[`${r},${c}`] = cells.length;
    }
    return {
      instance: { rows, cols, clues },
      solution: black.map((row) => row.map((v) => (v ? 1 : 0))),
    };
  }
  throw new Error('could not construct a Nurikabe board');
}

module.exports = { ...base, generate };
