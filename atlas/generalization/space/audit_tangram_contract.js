'use strict';

// Read-only evidence for the Tangram exclusion. This is an audit of the
// existing module, not a generator or a replacement geometric verifier.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { createRequire } = require('node:module');

const modulePath = path.resolve(__dirname, '../../puzzles/tangram.js');
const source = fs.readFileSync(modulePath, 'utf8');
const puzzle = require(modulePath);
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const clone = value => JSON.parse(JSON.stringify(value));

// Inspect the module's own private geometry without changing its exports or
// rewriting a second copy of its coordinates. The geometry measurements
// below use the shoelace formula and squared Euclidean edge lengths.
const internals = JSON.parse(JSON.stringify(vm.runInNewContext(
  `${source}\n;({ PIECE_POINTS, TEMPLATES });`,
  { require: createRequire(modulePath), module: { exports: {} } },
  { filename: modulePath },
)));
const { PIECE_POINTS, TEMPLATES } = internals;
assert.deepEqual(Object.keys(TEMPLATES), ['square']);

const frozenText = fs.readFileSync(path.resolve(__dirname, '../../seeds.json'), 'utf8');
const spaceText = fs.readFileSync(path.join(__dirname, 'seeds.json'), 'utf8');
const frozen = JSON.parse(frozenText);
const generated = frozen.tasks.tangram.seeds.map(seed => puzzle.generate(seed));
const countDistinct = values => new Set(values.map(value => JSON.stringify(value))).size;
const square = generated[0];
assert.equal(puzzle.verify(square.instance, square.solution).ok, true);
assert.equal(countDistinct(generated.map(g => g.instance.target)), 1);
assert.equal(countDistinct(generated.map(g => g.solution)), 1);
assert.equal(countDistinct(generated.map(g => puzzle.solve(g.instance))), 1);

const unsupportedTargets = ['house', 'boat', 'rectangle', 'audit-new-silhouette'].map(target => {
  const instance = { ...clone(square.instance), target };
  const verification = puzzle.verify(instance, square.solution);
  assert.equal(verification.ok, false);
  assert.equal(verification.reason, 'unknown tangram template');
  let solveError;
  try { puzzle.solve(instance); } catch (error) { solveError = error.message; }
  assert.equal(solveError, `unknown tangram template ${target}`);
  return { target, verification, solve_error: solveError };
});

const scatterVariants = [
  { target: 'square' },
  { target: 'square', pieces: {} },
  { target: 'square', pieces: null },
];
for (const instance of scatterVariants) {
  assert.deepEqual(puzzle.solve(instance), square.solution);
  assert.equal(puzzle.verify(instance, square.solution).ok, true);
}
const extraGeometry = {
  ...clone(square.instance),
  targetPolygons: [[[0, 0], [10, 0], [0, 10]]],
};
assert.deepEqual(puzzle.solve(extraGeometry), square.solution);
assert.equal(puzzle.verify(extraGeometry, square.solution).ok, true);

const rotated = square.solution.map(piece => ({
  ...piece, x: 640 - piece.x, y: 540 - piece.y, rot: piece.rot + 180,
}));
const rotatedVerification = puzzle.verify(square.instance, rotated);
assert.equal(rotatedVerification.ok, true);
assert.notDeepEqual(rotated, square.solution);

const normalizedVertices = points => {
  const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  return points.map(([x, y]) => [x - cx, y - cy]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
function measurePolygon(points) {
  let twiceArea = 0;
  const squaredEdgeLengths = points.map(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    twiceArea += x * ny - y * nx;
    return (nx - x) ** 2 + (ny - y) ** 2;
  });
  return { area: Math.abs(twiceArea) / 2, squared_edge_lengths: squaredEdgeLengths };
}
const pieceMeasurements = Object.fromEntries(
  Object.entries(PIECE_POINTS).map(([id, points]) => [id, measurePolygon(points)]),
);
assert.deepEqual(normalizedVertices(PIECE_POINTS.square), normalizedVertices(PIECE_POINTS.parallelogram));
assert.deepEqual(pieceMeasurements.square, { area: 20000, squared_edge_lengths: [20000, 20000, 20000, 20000] });
assert.deepEqual(pieceMeasurements.parallelogram, pieceMeasurements.square);

const report = {
  module: 'atlas/puzzles/tangram.js',
  source_sha256: sha256(source),
  frozen_manifest_sha256: sha256(frozenText),
  space_manifest_sha256: sha256(spaceText),
  target_keys: Object.keys(TEMPLATES),
  frozen_seed_count: generated.length,
  distinct_serialized_instances: countDistinct(generated.map(g => g.instance)),
  distinct_targets: countDistinct(generated.map(g => g.instance.target)),
  distinct_reference_solutions: countDistinct(generated.map(g => g.solution)),
  distinct_solver_solutions: countDistinct(generated.map(g => puzzle.solve(g.instance))),
  unsupported_targets: unsupportedTargets,
  missing_empty_and_null_starting_scatter_ignored: true,
  added_target_polygons_ignored: true,
  alternative_square_rotation_180: rotatedVerification,
  piece_measurements: pieceMeasurements,
  square_and_parallelogram_equal_after_translation: true,
  unchanged_verifier_supports_distinct_silhouettes: false,
  limitation: 'The inherited verifier uses unit-spaced point sampling. This audit does not establish exact polygon coverage or import standard Tangram piece geometry.',
};
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
