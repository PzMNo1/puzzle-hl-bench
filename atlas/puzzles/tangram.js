'use strict';

// Tangram template fit (site qiqiaoban). The site provides three target
// silhouettes (square, house, boat). Seven standard tangram pieces start at
// scrambled positions; the task is to return transforms that place all seven
// pieces so their union is exactly the target silhouette. The site's own
// "solve" is the template snap; the verifier here is geometric (it samples
// the union of the piece polygons against the target polygon union), so
// alternative valid placements of congruent pieces are accepted.

const { makeRng } = require('../lib/rng');

const PIECE_POINTS = {
  largeA: [[0, 0], [400, 0], [200, 200]],
  largeB: [[0, 0], [0, 400], [200, 200]],
  smallA: [[400, 0], [400, 200], [300, 100]],
  square: [[300, 100], [400, 200], [300, 300], [200, 200]],
  parallelogram: [[200, 200], [300, 300], [200, 400], [100, 300]],
  smallB: [[0, 400], [200, 400], [100, 300]],
  medium: [[400, 400], [200, 400], [400, 200]],
};
const PIECE_IDS = ['largeA', 'largeB', 'medium', 'smallA', 'smallB', 'square', 'parallelogram'];
const OFFSET_X = 120, OFFSET_Y = 70;

function centroid(points) {
  return {
    x: points.reduce((s, p) => s + p[0], 0) / points.length,
    y: points.reduce((s, p) => s + p[1], 0) / points.length,
  };
}
const LOCAL = {};
const HOME = {};
for (const id of PIECE_IDS) {
  const c = centroid(PIECE_POINTS[id]);
  LOCAL[id] = PIECE_POINTS[id].map((p) => [p[0] - c.x, p[1] - c.y]);
  HOME[id] = { x: OFFSET_X + c.x, y: OFFSET_Y + c.y, rot: 0, flip: false };
}
const TEMPLATES = {
  square: Object.fromEntries(PIECE_IDS.map((id) => [id, { ...HOME[id] }])),
};

function piecePolygon(id, state) {
  if (!LOCAL[id]) throw new Error(`unknown piece ${id}`);
  if (!state || !Number.isFinite(state.x) || !Number.isFinite(state.y) || !Number.isFinite(state.rot)) {
    throw new Error(`invalid transform for ${id}`);
  }
  const rad = state.rot * Math.PI / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const sx = state.flip ? -1 : 1;
  return LOCAL[id].map(([lx, ly]) => {
    const x0 = lx * sx;
    return [state.x + x0 * cos - ly * sin, state.y + x0 * sin + ly * cos];
  });
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function templatePolygons(key) {
  const target = TEMPLATES[key];
  if (!target) throw new Error(`unknown tangram template ${key}`);
  return PIECE_IDS.map((id) => piecePolygon(id, target[id]));
}

function sampleCompare(targetPolys, candidatePolys) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const poly of targetPolys.concat(candidatePolys)) for (const [x, y] of poly) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const step = 1;
  // Offsets avoid sampling points exactly on typical polygon edges.
  const ox = 0.371, oy = 0.613;
  let mismatches = 0;
  for (let y = Math.floor(minY) - 1 + oy; y <= Math.ceil(maxY) + 1; y += step) {
    for (let x = Math.floor(minX) - 1 + ox; x <= Math.ceil(maxX) + 1; x += step) {
      let tCount = 0, cCount = 0;
      for (const poly of targetPolys) if (pointInPolygon(x, y, poly)) tCount++;
      for (const poly of candidatePolys) if (pointInPolygon(x, y, poly)) cCount++;
      const t = tCount > 0 ? 1 : 0;
      if (tCount > 1 || cCount > 1 || t !== (cCount > 0 ? 1 : 0)) {
        mismatches++;
        if (mismatches > 40) return { ok: false, reason: 'piece union does not cover the target silhouette exactly' };
      }
    }
  }
  return { ok: mismatches === 0, reason: mismatches ? `${mismatches} sampled points differ` : undefined };
}

function makeScatter(rng) {
  const out = {};
  for (const id of PIECE_IDS) {
    out[id] = {
      x: Math.round(rng.range(70, 570)),
      y: Math.round(rng.range(60, 500)),
      rot: rng.int(8) * 45,
      flip: id === 'parallelogram' && rng.bool(),
    };
  }
  return out;
}

function generate(seed) {
  const rng = makeRng(seed);
  const target = 'square';
  return {
    instance: { target, pieces: makeScatter(rng) },
    solution: PIECE_IDS.map((id) => ({ id, ...TEMPLATES[target][id] })),
  };
}

function solve(instance) {
  if (!TEMPLATES[instance.target]) throw new Error(`unknown tangram template ${instance.target}`);
  return PIECE_IDS.map((id) => ({ id, ...TEMPLATES[instance.target][id] }));
}

function verify(instance, solution) {
  if (!TEMPLATES[instance.target]) return { ok: false, reason: 'unknown tangram template' };
  if (!Array.isArray(solution) || solution.length !== PIECE_IDS.length) {
    return { ok: false, reason: 'solution must contain all seven tangram pieces' };
  }
  const seen = new Set();
  const candidatePolys = [];
  for (const item of solution) {
    if (!item || !PIECE_IDS.includes(item.id)) return { ok: false, reason: 'unknown tangram piece' };
    if (seen.has(item.id)) return { ok: false, reason: `piece ${item.id} appears twice` };
    seen.add(item.id);
    try {
      candidatePolys.push(piecePolygon(item.id, item));
    } catch (e) {
      return { ok: false, reason: e.message };
    }
  }
  if (seen.size !== PIECE_IDS.length) return { ok: false, reason: 'missing tangram pieces' };
  let targetPolys;
  try { targetPolys = templatePolygons(instance.target); } catch (e) { return { ok: false, reason: e.message }; }
  return sampleCompare(targetPolys, candidatePolys);
}

module.exports = {
  id: 'tangram',
  name: 'Tangram (template fit)',
  group: 'space',
  siteSolver: null,
  source: 'spacepuzzle/qiqiaoban/qiqiaoban.js',
  rules: 'Place the seven tangram pieces so their union exactly covers the square silhouette of the site square template. Some pieces are congruent; any valid arrangement of all seven is accepted.',
  rulesZh: '七巧板：把 7 块拼图摆成主站“方形”模板的轮廓，允许旋转/翻转；验证器用几何采样检查 7 块是否恰好铺满目标且不重叠，接受同形块互换等其它合法摆法。',
  generate,
  solve,
  verify,
  timeoutMs: 10000,
  notes: 'The main-site "solve" for tangram is a template snap, not a general search; this task uses its square template (the only one of the three whose pieces actually tile the silhouette: the site house and boat templates overlap/gap, measured by our geometric verifier) and accepts any exact geometric covering. The site file was not modified.',
};
