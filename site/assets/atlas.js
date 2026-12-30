/* Atlas page renderer: filters, expandable task details, metrics. */
(function () {
  'use strict';
  var state = { group: 'all', failOnly: false, q: '' };
  var DATA = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtBytes(n) {
    if (n == null) return '—';
    var b = Number(n);
    if (!isFinite(b)) return '—';
    if (b >= 1024 * 1024) return (b / 1048576).toFixed(2) + ' MB';
    if (b >= 1024) return (b / 1024).toFixed(1) + ' KB';
    return b + ' B';
  }
  function fmtBytesExact(n) {
    if (n == null) return '—';
    return Number(n).toLocaleString('en-US') + ' B';
  }
  function fmtPct(v) {
    if (v == null) return '—';
    return (Math.round(v * 1000) / 10) + '%';
  }
  function fmtMs(v) {
    if (v == null || !isFinite(v)) return '—';
    return v >= 100 ? String(Math.round(v)) : v.toFixed(v < 10 ? 2 : 1);
  }
  function passPill(frozen) {
    if (!frozen) return '<span class="pill mid">未评测</span>';
    var rate = frozen.pass_rate;
    var cls = rate >= 0.999 ? 'good' : (rate >= 0.5 ? 'mid' : 'bad');
    return '<span class="pill ' + cls + '">' + frozen.passed + '/' + frozen.trials + '</span>';
  }
  function matches(t) {
    if (state.group !== 'all' && t.group !== state.group) return false;
    if (state.failOnly && !(t.frozen && t.frozen.passed < t.frozen.trials)) return false;
    if (!state.q) return true;
    var hay = [t.id, t.name, t.rules, t.rulesZh, t.notes, t.source, t.siteSolver].join(' ').toLowerCase();
    return hay.indexOf(state.q.toLowerCase()) !== -1;
  }
  function sampleHtml(t) {
    if (!t.sample || t.sample.error) return '<p class="sub">（示例生成失败：' + esc(t.sample && t.sample.error) + '）</p>';
    var inst = JSON.stringify(t.sample.instance, null, 2);
    var sol = JSON.stringify(t.sample.solution, null, 2);
    var max = 18000;
    if (inst.length > max) inst = inst.slice(0, max) + '\n… (截断)';
    if (sol.length > max) sol = sol.slice(0, max) + '\n… (截断)';
    return '<details class="sample"><summary>示例（seed ' + esc(t.sample.seed) + '）</summary>' +
      '<div class="sample-grid"><div><b>instance</b><pre>' + esc(inst) + '</pre></div>' +
      '<div><b>reference solution</b><pre>' + esc(sol) + '</pre></div></div></details>';
  }
  function detailHtml(t) {
    var failures = t.frozen && t.frozen.failures ? Object.keys(t.frozen.failures) : [];
    var failText = failures.length
      ? '<p><b>冻结失败原因：</b>' + failures.map(function (k) { return esc(k) + ' × ' + t.frozen.failures[k]; }).join('；') + '</p>'
      : '<p class="sub">冻结评测没有失败。</p>';
    var solver = t.siteSolver
      ? '<code>' + esc(t.siteSolver) + '</code>（主站求解器，原样复制在 <code>vendor/site-logic/js/</code>）'
      : '<span class="sub">Atlas 自建/移植求解器（见模块源码）</span>';
    var links = '<a href="https://github.com/PzMNo1/puzzle-hl-bench/blob/main/atlas/puzzles/' + encodeURIComponent(t.id) + '.js" rel="noopener">atlas/puzzles/' + esc(t.id) + '.js</a>';
    if (t.source) links += ' · 主站来源 <code>' + esc(t.source) + '</code>';
    var bits = [];
    bits.push('<p><b>English rules.</b> ' + esc(t.rules || '—') + '</p>');
    bits.push('<p><b>中文规则.</b> ' + esc(t.rulesZh || '—') + '</p>');
    bits.push('<p><b>Solver.</b> ' + solver + '</p>');
    bits.push('<p><b>Source.</b> ' + links + '</p>');
    if (t.notes) bits.push('<p><b>Notes / limitations.</b> ' + esc(t.notes) + '</p>');
    bits.push('<p><b>Code.</b> 模块 <span class="mono">' + fmtBytesExact(t.module_bytes) + '</span>' +
      (t.site_solver_bytes != null ? ' · 原求解器文件 <span class="mono">' + fmtBytesExact(t.site_solver_bytes) + '</span>' : '') +
      ' · 主站来源文件 <span class="mono">' + (t.main_source_bytes != null ? fmtBytesExact(t.main_source_bytes) : '—') + '</span>' +
      ' · 预算 <span class="mono">' + esc(t.timeout_ms) + ' ms</span></p>');
    bits.push(failText);
    bits.push(sampleHtml(t));
    return bits.join('');
  }

  function render() {
    var body = document.getElementById('atlas-body');
    if (!body || !DATA) return;
    var tasks = DATA.tasks.slice().sort(function (a, b) {
      if (a.group !== b.group) return a.group === 'logic' ? -1 : 1;
      return a.id.localeCompare(b.id);
    }).filter(matches);
    var html = '';
    tasks.forEach(function (t) {
      var groupLabel = t.group === 'logic' ? '逻辑' : '空间';
      var rule = t.rulesZh || t.rules || '';
      html += '<tr class="atlas-row" data-id="' + esc(t.id) + '">' +
        '<td><b>' + esc(t.name) + '</b><br><span class="sub mono">' + esc(t.id) + '</span></td>' +
        '<td><span class="cat-badge ' + esc(t.group) + '">' + groupLabel + '</span></td>' +
        '<td class="pass-cell">' + passPill(t.frozen) + '</td>' +
        '<td class="num">' + fmtMs(t.frozen && t.frozen.solve_mean_ms) + '</td>' +
        '<td class="num">' + fmtBytes(t.module_bytes) + '</td>' +
        '<td class="wrap-rule">' + esc(rule.length > 150 ? rule.slice(0, 150) + '…' : rule) + '</td>' +
        '</tr>' +
        '<tr class="detail" data-detail="' + esc(t.id) + '" hidden><td colspan="6">' + detailHtml(t) + '</td></tr>';
    });
    if (!tasks.length) html = '<tr><td colspan="6" class="sub">没有匹配的任务。</td></tr>';
    body.innerHTML = html;
    var count = document.getElementById('atlas-count');
    if (count) count.textContent = tasks.length + ' / ' + DATA.tasks.length + ' 个任务';
  }

  function fillMetrics() {
    var total = DATA.totals || {};
    var cs = (DATA.code_size && DATA.code_size.atlas) || {};
    var set = function (id, val) { var el = document.getElementById(id); if (el) el.textContent = val; };
    set('m-tasks', total.tasks != null ? total.tasks + '（' + (total.logic || 0) + ' / ' + (total.space || 0) + '）' : '—');
    set('m-pass', total.trials ? total.passed + '/' + total.trials : '—');
    set('m-rate', total.pass_rate == null ? '—' : fmtPct(total.pass_rate));
    set('m-bytes', fmtBytes(cs.runtime_bytes));
    var badge = document.getElementById('atlas-badge-tasks');
    if (badge && total.tasks) badge.textContent = total.tasks + ' tasks';
    var hash = document.getElementById('atlas-seed-hash');
    if (hash && DATA.seed_sha256) hash.textContent = DATA.seed_sha256;
    var upd = document.getElementById('atlas-updated');
    if (upd && DATA.generated_at) upd.textContent = DATA.generated_at;
    document.querySelectorAll('[data-cs]').forEach(function (el) {
      var p = el.getAttribute('data-cs').split('.');
      var v = DATA.code_size || {};
      for (var i = 0; i < p.length; i++) v = v == null ? undefined : v[p[i]];
      el.textContent = v == null ? '—' : fmtBytesExact(v);
    });
  }

  function bind() {
    var search = document.getElementById('atlas-search');
    if (search) search.addEventListener('input', function () { state.q = search.value.trim(); render(); });
    document.querySelectorAll('#atlas-group-chips [data-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.group = btn.getAttribute('data-group');
        document.querySelectorAll('#atlas-group-chips [data-group]').forEach(function (b) { b.classList.toggle('active', b === btn); });
        render();
      });
    });
    var fail = document.getElementById('atlas-fail-filter');
    if (fail) fail.addEventListener('click', function () {
      state.failOnly = !state.failOnly;
      fail.classList.toggle('active', state.failOnly);
      render();
    });
    document.getElementById('atlas-body').addEventListener('click', function (ev) {
      var row = ev.target.closest && ev.target.closest('tr.atlas-row');
      if (!row) return;
      var detail = document.querySelector('tr[data-detail="' + row.getAttribute('data-id') + '"]');
      if (detail) detail.hidden = !detail.hidden;
    });
  }

  fetch('assets/atlas.json').then(function (r) { if (!r.ok) throw new Error('atlas.json ' + r.status); return r.json(); })
    .then(function (data) {
      DATA = data;
      fillMetrics();
      render();
      bind();
    }).catch(function (err) {
      console.error('atlas load failed', err);
      var body = document.getElementById('atlas-body');
      if (body) body.innerHTML = '<tr><td colspan="6" class="sub">atlas.json 加载失败：' + esc(err.message) + '</td></tr>';
    });
})();
