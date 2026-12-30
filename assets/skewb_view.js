/* Skewb facelet mapping + demo UI on top of assets/skewb.js. */
(function (root) {
  'use strict';

  // Center-index -> face label (derived from the move cycles of the model).
  var FACES = ['U', 'D', 'R', 'L', 'F', 'B'];
  var COLORS = {
    U: '#f8fafc', D: '#facc15', R: '#dc2626',
    L: '#f97316', F: '#16a34a', B: '#2563eb'
  };
  // axis -> [bit 0 face index, bit 1 face index]
  var AXIS_FACE = [[3, 2], [1, 0], [5, 4]];
  // corners that make up each face, in row-major order of an unfolded net
  var FACE_ORDER = {
    U: [2, 3, 6, 7],
    D: [4, 5, 0, 1],
    F: [6, 7, 2, 3],
    B: [3, 2, 1, 0],
    L: [2, 6, 0, 4],
    R: [7, 3, 5, 1]
  };

  function bit(v, i) { return (v >> i) & 1; }
  function sgn(v, i) { return bit(v, i) ? 1 : -1; }

  function permutationParity(sig) {
    var inversions = 0;
    for (var i = 0; i < 3; i++) {
      for (var j = i + 1; j < 3; j++) if (sig[i] > sig[j]) inversions++;
    }
    return inversions % 2 ? -1 : 1;
  }

  /* Facelet colors for a 14-int state: {U:[4], D:[4], ...} in net order. */
  function faceletGrid(state) {
    var out = {};
    FACES.forEach(function (f) { out[f] = [null, null, null, null]; });
    // centers: center position i belongs to FACES[i]; piece id carries the color
    for (var i = 0; i < 6; i++) {
      var face = FACES[i];
      var color = COLORS[FACES[state[i]]];
      out[face] = [color, color, color, color];
      // remember center color separately via property
    }
    var centers = {};
    FACES.forEach(function (face, idx) { centers[face] = COLORS[FACES[state[idx]]]; });

    // corners: face position index p has bits x=bit0,y=bit1,z=bit2
    for (var p = 0; p < 8; p++) {
      var code = state[6 + p], piece = Math.floor(code / 3), orient = code % 3;
      var prod = 1;
      for (var a = 0; a < 3; a++) prod *= sgn(piece, a) * sgn(p, a);
      var sigma = prod === 1
        ? [orient, (orient + 1) % 3, (orient + 2) % 3]
        : [orient, (orient + 2) % 3, (orient + 1) % 3];
      for (var homeAxis = 0; homeAxis < 3; homeAxis++) {
        var curAxis = sigma[homeAxis];
        var curBit = bit(p, curAxis);
        var faceIdx = AXIS_FACE[curAxis][curBit];
        var faceName = FACES[faceIdx];
        var homeBit = bit(piece, homeAxis);
        var colorIdx = AXIS_FACE[homeAxis][homeBit];
        var color = COLORS[FACES[colorIdx]];
        var slot = FACE_ORDER[faceName].indexOf(p);
        if (slot >= 0) out[faceName][slot] = color;
      }
    }
    // replace all-unset entries (defensive)
    FACES.forEach(function (f) {
      out[f] = out[f].map(function (c) { return c || centers[f]; });
    });
    return { faces: out, centers: centers };
  }

  var api = { faceletGrid: faceletGrid, FACES: FACES, COLORS: COLORS, FACE_ORDER: FACE_ORDER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SkewbView = api;

  if (typeof document === 'undefined' || !root.Skewb) return;

  function initUI() {
    var app = document.getElementById('skewb-app');
    if (!app) return;
    var Skewb = root.Skewb;
    var net = document.getElementById('cube-net');
    var seedInput = document.getElementById('skewb-seed');
    var lenRange = document.getElementById('skewb-len');
    var lenVal = document.getElementById('skewb-len-val');
    var newBtn = document.getElementById('skewb-new');
    var solveBtn = document.getElementById('skewb-solve');
    var playBtn = document.getElementById('skewb-play');
    var scrambleEl = document.getElementById('skewb-scramble');
    var solutionEl = document.getElementById('skewb-solution');
    var statusEl = document.getElementById('skewb-status');
    var statsEl = document.getElementById('skewb-stats');
    var legend = document.getElementById('cube-legend');

    var scramble = [], solution = [], state = Skewb.applyMoves(Skewb.fromScramble([]), []);
    var playing = false, timer = null;

    function setStatus(text, cls) {
      statusEl.textContent = text || '';
      statusEl.className = 'status' + (cls ? ' ' + cls : '');
    }

    function renderLegend() {
      if (!legend) return;
      legend.innerHTML = '';
      FACES.forEach(function (f) {
        var span = document.createElement('span');
        var i = document.createElement('i');
        i.style.background = COLORS[f];
        span.appendChild(i);
        span.appendChild(document.createTextNode(f));
        legend.appendChild(span);
      });
    }

    function renderNet() {
      var grid = faceletGrid(state).faces;
      var centers = faceletGrid(state).centers;
      net.innerHTML = '';
      // layout order does not matter: CSS assigns positions by data-face
      FACES.forEach(function (fn) {
        var face = document.createElement('div');
        face.className = 'face';
        face.setAttribute('data-face', fn);
        for (var k = 0; k < 4; k++) {
          var st = document.createElement('div');
          st.className = 'st';
          st.style.background = grid[fn][k];
          face.appendChild(st);
        }
        var c = document.createElement('div');
        c.className = 'center';
        c.style.background = centers[fn];
        c.textContent = fn;
        c.style.color = (fn === 'U' || fn === 'D') ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.85)';
        face.appendChild(c);
        net.appendChild(face);
      });
    }

    function renderMoves(el, moves, activeIndex) {
      el.innerHTML = '';
      if (!moves.length) {
        el.textContent = '—';
        return;
      }
      moves.forEach(function (m, i) {
        var span = document.createElement('span');
        span.className = 'move-chip' + (i === activeIndex ? ' cur' : '');
        span.textContent = m;
        el.appendChild(span);
      });
    }

    function updateStats(result) {
      if (!statsEl) return;
      if (!result) { statsEl.textContent = ''; return; }
      statsEl.textContent = '解法长度 ' + result.solution.length + ' 步 · 搜索节点 ' + result.nodes +
        ' · ' + result.ms.toFixed(1) + ' ms（浏览器内 JS 求解）';
    }

    function randomSeed() {
      return Math.floor(Math.random() * 1e6) + 1000;
    }

    function regenerate() {
      if (playing) return;
      var seed = parseInt(seedInput.value, 10);
      if (!Number.isFinite(seed)) { seed = randomSeed(); seedInput.value = seed; }
      var length = parseInt(lenRange.value, 10);
      lenVal.textContent = length;
      scramble = Skewb.randomScramble(seed, length);
      state = Skewb.fromScramble(scramble);
      solution = [];
      playBtn.disabled = true;
      solveBtn.disabled = false;
      renderNet();
      renderMoves(scrambleEl, scramble, -1);
      solutionEl.textContent = '—';
      updateStats(null);
      setStatus('打乱已生成（seed ' + seed + '，长度 ' + length + '）。点“求解”让 JS 双向搜索找解法。');
    }

    function slowRender(net) { renderNet(); }

    function onSolve() {
      if (playing) return;
      setStatus('浏览器内搜索中（双向 BFS + 已解侧深度 5 表）…');
      solveBtn.disabled = true;
      setTimeout(function () {
        var result = Skewb.solve(scramble, { timeLimitMs: 4000, nodeLimit: 2000000 });
        solveBtn.disabled = false;
        if (!result) {
          setStatus('求解失败：超出预算。', 'err');
          return;
        }
        solution = result.solution;
        renderMoves(solutionEl, solution, -1);
        updateStats(result);
        playBtn.disabled = solution.length === 0;
        setStatus('找到 ' + solution.length + ' 步解法；点“回放”逐步施加。', 'ok');
      }, 30);
    }

    function onPlay() {
      if (playing || !solution.length) return;
      playing = true;
      playBtn.disabled = true;
      newBtn.disabled = true;
      solveBtn.disabled = true;
      state = Skewb.fromScramble(scramble);
      renderNet();
      var idx = 0;
      timer = setInterval(function () {
        if (idx >= solution.length) {
          clearInterval(timer);
          playing = false;
          newBtn.disabled = false;
          solveBtn.disabled = false;
          playBtn.disabled = false;
          renderMoves(solutionEl, solution, -1);
          if (Skewb.solved(state)) setStatus('已复原！' + solution.length + ' 步全部完成。', 'ok');
          else setStatus('回放结束，但状态未复原（请报告 bug）。', 'err');
          return;
        }
        state = Skewb.applyMove(state, solution[idx]);
        renderNet();
        renderMoves(solutionEl, solution, idx);
        idx++;
      }, 240);
    }

    renderLegend();
    lenRange.addEventListener('input', function () { lenVal.textContent = lenRange.value; });
    newBtn.addEventListener('click', regenerate);
    solveBtn.addEventListener('click', onSolve);
    playBtn.addEventListener('click', onPlay);
    seedInput.value = 9300;
    lenRange.value = 8;
    regenerate();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
  else initUI();
})(typeof window !== 'undefined' ? window : globalThis);
