'use strict';

// Independent unit replay, 1..80 slash rounds and an arbitrary final layer
// rotation. Final cuts may cross corners, unlike the old always-aligned
// generator. Reachability is witnessed solely by reversing these moves.
const base = require('../../../puzzles/square1full');
const { makeRng } = require('../../../lib/rng');
const COLORS = ['#19d27f', '#ff4d5e', '#2688ff', '#ff9f2e', '#48d6c8', '#9f7cff', '#ff6b8a', '#40e0ff'];
function layer(prefix, faceColor, offset) {
  return Array.from({ length: 8 }, (_, i) => {
    const size = i % 2 ? 1 : 2;
    return Array.from({ length: size }, (_, part) => ({
      id: prefix + (size === 2 ? 'C' : 'E') + (1 + Math.floor(i / 2)),
      type: size === 2 ? 'corner' : 'edge', part, size, faceColor,
      sideColor: COLORS[(offset + i) % 8], shapeAngle: 0,
    }));
  }).flat();
}
const normalize = n => (n % 12 + 12) % 12;
function spin(units, n) {
  return units.map((_, i) => ({ ...units[normalize(i - n)], shapeAngle: normalize((units[normalize(i - n)].shapeAngle / 30) + n) * 30 }));
}
function clearCut(units) { return units[0].id !== units[11].id && units[5].id !== units[6].id; }
function options(units) { return Array.from({ length: 12 }, (_, i) => i - 5).filter(n => clearCut(spin(units, n))); }
function generate(seed) {
  const rng = makeRng(seed);
  let top = layer('U', '#f4f7fb', 0), bottom = layer('D', '#ffd84a', 4);
  const moves = [];
  for (let i = 0, count = rng.range(1, 80); i < count; i++) {
    const a = rng.pick(options(top)), b = rng.pick(options(bottom));
    top = spin(top, a);
    bottom = spin(bottom, b);
    moves.push({ type: 'turn', top: a, bottom: b });
    const front = units => units.slice(0, 6).reverse().map(u => ({ ...u, shapeAngle: (540 - u.shapeAngle) % 360 }));
    [top, bottom] = [front(bottom).concat(top.slice(6)), front(top).concat(bottom.slice(6))];
    moves.push({ type: 'slash' });
  }
  const a = rng.range(-5, 6), b = rng.range(-5, 6);
  top = spin(top, a);
  bottom = spin(bottom, b);
  moves.push({ type: 'turn', top: a, bottom: b });
  const solution = moves.reverse().map(m => m.type === 'slash' ? { type: 'slash' } : { type: 'turn', top: -m.top, bottom: -m.bottom });
  return { instance: { top, bottom }, solution };
}
module.exports = { ...base, generate };
