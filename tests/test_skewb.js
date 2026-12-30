const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Skewb = require("../site/assets/skewb.js");

const browserContext = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../site/assets/skewb.js"), "utf8"), browserContext);
assert.ok(browserContext.window.Skewb);
assert.equal(browserContext.window.Skewb.solved(browserContext.window.Skewb.fromScramble([])), true);

const solved = [0, 1, 2, 3, 4, 5, 0, 3, 6, 9, 12, 15, 18, 21];
assert.deepEqual(Skewb.moves, ["B", "B'", "L", "L'", "R", "R'", "U", "U'"]);
const reference = {
  B: [{5: 3, 1: 5, 3: 1}, {2: 1, 4: 2, 1: 4}, [0, 1, 2, 4], 1],
  L: [{2: 5, 1: 2, 5: 1}, {6: 0, 5: 6, 0: 5}, [0, 4, 6, 5], 2],
  R: [{4: 1, 3: 4, 1: 3}, {3: 5, 0: 3, 5: 0}, [0, 1, 3, 5], 2],
  U: [{0: 3, 5: 0, 3: 5}, {6: 3, 0: 6, 3: 0}, [0, 2, 3, 6], 2]
};
for (const face of ["B", "L", "R", "U"]) {
  assert.deepEqual(Skewb.applyMoves(solved, [face, face, face]), solved);
  assert.deepEqual(Skewb.applyMoves(solved, [face + "'", face + "'", face + "'"]), solved);
  assert.deepEqual(Skewb.applyMoves(solved, [face, face + "'"]), solved);
  for (const prime of [false, true]) {
    const [centers, corners, twistPositions, delta0] = reference[face];
    const cm = prime ? Object.fromEntries(Object.entries(centers).map(([d, s]) => [s, Number(d)])) : centers;
    const km = prime ? Object.fromEntries(Object.entries(corners).map(([d, s]) => [s, Number(d)])) : corners;
    const expected = solved.slice();
    for (const [dest, src] of Object.entries(cm)) expected[Number(dest)] = solved[src];
    for (const [dest, src] of Object.entries(km)) expected[6 + Number(dest)] = solved[6 + src];
    const delta = prime ? -delta0 : delta0;
    for (const pos of twistPositions) {
      const code = expected[6 + pos];
      expected[6 + pos] = Math.floor(code / 3) * 3 + (((code % 3 + delta) % 3) + 3) % 3;
    }
    assert.deepEqual(Skewb.applyMove(solved, prime ? face + "'" : face), expected);
  }
}
const encoded = Skewb.encode(Skewb.applyMoves(solved, ["B", "L'", "U"]));
assert.deepEqual(Skewb.decode(encoded), Skewb.applyMoves(solved, ["B", "L'", "U"]));
assert.throws(() => Skewb.applyMove(solved, "X"));
assert.throws(() => Skewb.randomScramble(1, 0));

const timings = [];
for (let seed = 0; seed < 20; seed++) {
  const length = 5 + (seed % 7);
  const scramble = Skewb.randomScramble(seed * 7919 + 3, length);
  assert.deepEqual(scramble, Skewb.randomScramble(seed * 7919 + 3, length));
  assert.equal(scramble.length, length);
  for (let i = 1; i < scramble.length; i++) assert.notEqual(scramble[i][0], scramble[i - 1][0]);
  assert.equal(Skewb.solved(Skewb.fromScramble(scramble)), false);
  const result = Skewb.solve(scramble, { timeLimitMs: 2000, nodeLimit: 200000 });
  assert.ok(result, `solver timed out for seed ${seed}, length ${length}`);
  assert.ok(Array.isArray(result.solution));
  assert.equal(Skewb.solved(Skewb.applyMoves(Skewb.fromScramble(scramble), result.solution)), true);
  timings.push(result.ms);
}

const mean = timings.reduce((a, b) => a + b, 0) / timings.length;
const maximum = Math.max(...timings);
const warm = timings.slice(1);
const warmMean = warm.reduce((a, b) => a + b, 0) / warm.length;
const warmMaximum = Math.max(...warm);
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "../site/assets/skewb_cases.json"), "utf8"));
for (const item of cases) {
  const state = Skewb.fromScramble(item.scramble);
  assert.equal(Skewb.solved(Skewb.applyMoves(state, item.solution)), true, `fixture seed ${item.seed}`);
  const result = Skewb.solve(item.scramble, { timeLimitMs: 2000, nodeLimit: 200000 });
  assert.ok(result, `fixture solver seed ${item.seed}`);
  assert.equal(Skewb.solved(Skewb.applyMoves(state, result.solution)), true, `fixture solver seed ${item.seed}`);
}
console.log(`PASS: 20 random scrambles (lengths 5–11), move order/inverse/reference actions, deterministic generation, state codec`);
console.log(`PASS: ${cases.length} Python-generated demo cases cross-checked in JavaScript`);
console.log(`JS solve timing over 20 cases: mean ${mean.toFixed(3)} ms, max ${maximum.toFixed(3)} ms`);
console.log(`JS warm timing over remaining 19 cases: mean ${warmMean.toFixed(3)} ms, max ${warmMaximum.toFixed(3)} ms`);
