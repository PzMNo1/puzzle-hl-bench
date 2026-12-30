/* Nonogram line solver (JS port of the Python v2 solver) and demo UI. */
(function (root) {
  'use strict';

  function runs(line) {
    var out = [], n = 0;
    for (var i = 0; i < line.length; i++) {
      if (line[i]) n++;
      else if (n) { out.push(n); n = 0; }
    }
    if (n) out.push(n);
    return out;
  }

  function verify(instance, grid) {
    if (!grid || grid.length !== instance.size[0]) return false;
    var rows = instance.size[0], cols = instance.size[1];
    for (var r = 0; r < rows; r++) {
      if (!grid[r] || grid[r].length !== cols) return false;
      for (var c = 0; c < cols; c++) if (grid[r][c] !== 0 && grid[r][c] !== 1) return false;
    }
    for (r = 0; r < rows; r++) {
      if (JSON.stringify(runs(grid[r])) !== JSON.stringify(instance.row_clues[r])) return false;
    }
    for (c = 0; c < cols; c++) {
      var col = [];
      for (r = 0; r < rows; r++) col.push(grid[r][c]);
      if (JSON.stringify(runs(col)) !== JSON.stringify(instance.col_clues[c])) return false;
    }
    return true;
  }

  function patterns(clue, n) {
    if (!clue || clue.length === 0) return [0];
    var out = [];
    function rec(i, pos, mask) {
      if (i === clue.length) { out.push(mask); return; }
      var len = clue[i], tail = 0;
      for (var k = i + 1; k < clue.length; k++) tail += clue[k];
      tail += clue.length - i - 1;
      for (var start = pos; start <= n - len - tail; start++) {
        rec(i + 1, start + len + 1, mask | (((1 << len) - 1) << start));
      }
    }
    rec(0, 0, 0);
    return out;
  }

  function popcount(x) { var n = 0; while (x) { x &= x - 1; n++; } return n; }

  function propagate(rSets, cSets, rows, cols, todo) {
    while (todo.length) {
      var item = todo.pop(), kind = item[0], idx = item[1];
      var sets = kind === 0 ? rSets : cSets;
      var width = kind === 0 ? cols : rows;
      var other = kind === 0 ? cSets : rSets;
      var otherWidth = kind === 0 ? rows : cols;
      var cand = sets[idx];
      if (!cand || cand.size === 0) return false;
      var one = (1 << width) - 1, any = 0;
      cand.forEach(function (m) { one &= m; any |= m; });
      var zero = ((1 << width) - 1) & ~any;
      for (var k = 0; k < otherWidth; k++) {
        var bit = 1 << k;
        if ((one & bit) || (zero & bit)) {
          var want = one & bit ? 1 : 0;
          var next = new Set();
          other[k].forEach(function (m) { if (((m >> idx) & 1) === want) next.add(m); });
          if (next.size === 0) return false;
          if (next.size !== other[k].size) {
            other[k] = next;
            todo.push([1 - kind, k]);
          }
        }
      }
    }
    return true;
  }

  function solve(instance, options) {
    options = options || {};
    var rows = instance.size[0], cols = instance.size[1];
    var maxNodes = options.maxNodes || 200000;
    var maxMs = options.maxMs || 8000;
    var start = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    var nodes = 0, aborted = null;

    var rowSets = instance.row_clues.map(function (c) { return new Set(patterns(c, cols)); });
    var colSets = instance.col_clues.map(function (c) { return new Set(patterns(c, rows)); });

    function now() { return (typeof performance !== 'undefined' ? performance.now() : Date.now()); }

    function rec(rs, cs) {
      nodes++;
      if (nodes > maxNodes) { aborted = 'node_limit'; return null; }
      if (now() - start > maxMs) { aborted = 'time_limit'; return null; }
      var todo = [];
      for (var i = 0; i < rows; i++) todo.push([0, i]);
      for (var j = 0; j < cols; j++) todo.push([1, j]);
      if (!propagate(rs, cs, rows, cols, todo)) return null;
      var best = null;
      for (i = 0; i < rows; i++) {
        if (rs[i].size > 1 && (!best || rs[i].size < best.size)) best = { size: rs[i].size, kind: 0, idx: i };
      }
      for (j = 0; j < cols; j++) {
        if (cs[j].size > 1 && (!best || cs[j].size < best.size)) best = { size: cs[j].size, kind: 1, idx: j };
      }
      if (!best) {
        var grid = [];
        for (i = 0; i < rows; i++) {
          var mask = rs[i].values().next().value, row = [];
          for (j = 0; j < cols; j++) row.push((mask >> j) & 1);
          grid.push(row);
        }
        return grid;
      }
      var source = best.kind === 0 ? rs[best.idx] : cs[best.idx];
      var list = Array.from(source).sort(function (a, b) { return a - b; });
      for (var t = 0; t < list.length; t++) {
        var r2 = rs.map(function (s) { return new Set(s); });
        var c2 = cs.map(function (s) { return new Set(s); });
        (best.kind === 0 ? r2 : c2)[best.idx] = new Set([list[t]]);
        var g = rec(r2, c2);
        if (g) return g;
        if (aborted) return null;
      }
      return null;
    }

    var grid = rec(rowSets, colSets);
    return {
      grid: grid,
      nodes: nodes,
      ms: Math.round((now() - start) * 100) / 100,
      reason: grid ? null : (aborted || 'unsat')
    };
  }

  var api = { runs: runs, verify: verify, patterns: patterns, solve: solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') root.Nonogram = api;

  // ------------------------------------------------------------------ UI
  if (typeof document === 'undefined') return;

  function initUI() {
    var app = document.getElementById('ng-app');
    if (!app) return;
    var stage = document.getElementById('ng-stage');
    var status = document.getElementById('ng-status');
    var select = document.getElementById('ng-case');
    var solveBtn = document.getElementById('ng-solve');
    var checkBtn = document.getElementById('ng-check');
    var clearBtn = document.getElementById('ng-clear');
    var nextBtn = document.getElementById('ng-next');
    var cases = [], current = 0, puzzle = null, grid = null, solving = false;

    function setStatus(text, cls) {
      status.textContent = text || '';
      status.className = 'status' + (cls ? ' ' + cls : '');
    }

    function makeCell(r, c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ng-cell';
      b.dataset.r = r; b.dataset.c = c;
      b.setAttribute('aria-label', 'row ' + (r + 1) + ' col ' + (c + 1));
      b.addEventListener('click', function () {
        if (solving || !grid) return;
        grid[r][c] = grid[r][c] ? 0 : 1;
        paint();
      });
      return b;
    }

    function paint() {
      var cells = stage.querySelectorAll('.ng-cell');
      cells.forEach(function (el) {
        var r = +el.dataset.r, c = +el.dataset.c, v = grid[r][c];
        el.classList.toggle('filled', v === 1);
      });
    }

    function render() {
      if (!puzzle) return;
      var rows = puzzle.size[0], cols = puzzle.size[1];
      stage.innerHTML = '';
      var board = document.createElement('div');
      board.className = 'ng-board';
      board.style.gridTemplateColumns = '84px repeat(' + cols + ', var(--cell))';
      var corner = document.createElement('div');
      corner.className = 'ng-corner';
      board.appendChild(corner);
      puzzle.col_clues.forEach(function (clue) {
        var d = document.createElement('div');
        d.className = 'ng-col-clue';
        (clue.length ? clue : [0]).forEach(function (n) {
          var s = document.createElement('span'); s.textContent = n; d.appendChild(s);
        });
        board.appendChild(d);
      });
      for (var r = 0; r < rows; r++) {
        var rc = document.createElement('div');
        rc.className = 'ng-row-clue';
        (puzzle.row_clues[r].length ? puzzle.row_clues[r] : [0]).forEach(function (n) {
          var s = document.createElement('span'); s.textContent = n; rc.appendChild(s);
        });
        board.appendChild(rc);
        for (var c = 0; c < cols; c++) board.appendChild(makeCell(r, c));
      }
      stage.appendChild(board);
    }

    function load(idx) {
      current = idx;
      puzzle = cases[idx];
      var rows = puzzle.size[0], cols = puzzle.size[1];
      grid = [];
      for (var r = 0; r < rows; r++) {
        var row = [];
        for (var c = 0; c < cols; c++) row.push(0);
        grid.push(row);
      }
      select.value = String(idx);
      render();
      setStatus('点格子填色；或直接点“求解”。');
    }

    function selectOptions() {
      select.innerHTML = '';
      cases.forEach(function (cs, i) {
        var opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent = cs.size[0] + '×' + cs.size[1] + ' · seed ' + cs.seed;
        select.appendChild(opt);
      });
      select.addEventListener('change', function () { if (!solving) load(+select.value); });
    }

    function onSolve() {
      if (solving || !puzzle) return;
      solving = true;
      solveBtn.disabled = true;
      setStatus('浏览器内求解中（line propagation + MRV）…');
      setTimeout(function () {
        var result = solve(puzzle);
        solving = false;
        solveBtn.disabled = false;
        if (!result.grid) {
          setStatus('求解失败：' + result.reason + '（nodes=' + result.nodes + '）', 'err');
          return;
        }
        grid = result.grid.map(function (row) { return row.slice(); });
        // animate filled cells
        var cells = stage.querySelectorAll('.ng-cell');
        cells.forEach(function (el) {
          var r = +el.dataset.r, c = +el.dataset.c;
          el.classList.remove('anim');
          if (grid[r][c]) {
            setTimeout(function () {
              el.classList.add('filled');
              el.classList.add('anim');
            }, 12 * (r + c));
          } else {
            el.classList.remove('filled');
          }
        });
        setStatus('求解完成：' + result.nodes + ' 个搜索节点 · ' + result.ms + ' ms · 已通过线索校验',
          'ok');
      }, 30);
    }

    function onCheck() {
      if (!grid || !puzzle) return;
      if (verify(puzzle, grid)) {
        setStatus('正确：所有行、列线索都满足。', 'ok');
      } else {
        setStatus('还不正确：至少一行或一列不满足线索。', 'err');
      }
    }

    function onClear() {
      if (!grid) return;
      grid = grid.map(function (row) { return row.map(function () { return 0; }); });
      paint();
      setStatus('已清空。');
    }

    solveBtn.addEventListener('click', onSolve);
    checkBtn.addEventListener('click', onCheck);
    clearBtn.addEventListener('click', onClear);
    nextBtn.addEventListener('click', function () {
      if (!solving && cases.length) load((current + 1) % cases.length);
    });

    fetch('assets/nonogram_cases.json').then(function (r) { return r.json(); }).then(function (data) {
      cases = data;
      selectOptions();
      load(Math.floor(Math.random() * cases.length));
    }).catch(function (err) {
      setStatus('加载题目失败：' + err, 'err');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
  else initUI();
})(typeof window !== 'undefined' ? window : globalThis);
