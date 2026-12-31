'use strict';

// Generalization generator for Tapa. The frozen generator used 5x5..7x7
// boards with a narrow shading/clue density range. Here boards are
// 5x5..9x9 and both densities vary more widely; the constructor still grows
// a connected shaded wall without a 2x2 shaded block.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/tapa');

const ring = [[-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1]];
const sides = [[-1, 0], [0, 1], [1, 0], [0, -1]];

function runs(board, r, c) {
  const bits = ring.map(([dr, dc]) => board[r + dr]?.[c + dc] ?? 0).join('');
  const cut = bits.indexOf('0');
  if (cut < 0) return [8];
  const blocks = (bits.slice(cut) + bits.slice(0, cut)).match(/1+/g);
  return blocks ? blocks.map((block) => block.length).sort((a, b) => a - b) : [0];
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const size = rng.range(5, 9);
    const solution = Array.from({ length: size }, () => Array(size).fill(0));
    const cells = Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size]);
    const [startRow, startCol] = rng.pick(cells);
    solution[startRow][startCol] = 1;
    const target = Math.round(cells.length * rng.float(0.25, 0.65));
    for (let count = 1; count < target; count++) {
      const frontier = cells.filter(([r, c]) => {
        if (solution[r][c] || !sides.some(([dr, dc]) => solution[r + dr]?.[c + dc])) return false;
        for (const dr of [-1, 1]) for (const dc of [-1, 1]) {
          if (solution[r + dr]?.[c] && solution[r][c + dc] && solution[r + dr][c + dc]) return false;
        }
        return true;
      });
      if (!frontier.length) break;
      const [r, c] = rng.pick(frontier);
      solution[r][c] = 1;
    }
    const whites = cells.filter(([r, c]) => !solution[r][c]);
    const clueCount = Math.round(cells.length * rng.float(0.15, 0.45));
    const clues = {};
    for (const [r, c] of rng.shuffle(whites).slice(0, clueCount)) clues[r + ',' + c] = runs(solution, r, c);
    return { instance: { rows: size, cols: size, clues }, solution };
  }
  throw new Error('could not construct a Tapa board');
}

module.exports = { ...base, generate };
