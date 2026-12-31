'use strict';

// Independent reachable-state walk, including the site's omitted 5x5 size.
// Walk length is 80..400, with no immediate undo. This is not uniform over
// solvable boards and the witness length is not an optimal-distance claim.
const base = require('../../../puzzles/huarongdao');
const { makeRng } = require('../../../lib/rng');
function generate(seed) {
  const rng = makeRng(seed);
  const size = rng.pick([3, 4, 5]);
  const board = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
  let blank = board.length - 1;
  let previous = -1;
  const moves = [];
  for (let step = 0, count = rng.range(80, 400); step < count; step++) {
    const row = Math.floor(blank / size), col = blank % size;
    const choices = [];
    if (row) choices.push(blank - size);
    if (row + 1 < size) choices.push(blank + size);
    if (col) choices.push(blank - 1);
    if (col + 1 < size) choices.push(blank + 1);
    const target = rng.pick(choices.filter(i => i !== previous));
    const tile = board[target];
    [board[blank], board[target]] = [board[target], board[blank]];
    moves.push(tile);
    previous = blank;
    blank = target;
  }
  return { instance: { size, board }, solution: moves.reverse() };
}
module.exports = { ...base, generate };
