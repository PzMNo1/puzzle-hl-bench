/* Small site data renderer: results tables and metric fields. */
(function () {
  'use strict';

  function get(obj, path) {
    return path.split('.').reduce(function (o, k) {
      return o == null ? undefined : o[k];
    }, obj);
  }

  function fmtPct(v) {
    if (v == null) return '—';
    return (Math.round(v * 1000) / 10) + '%';
  }

  function fmtNum(v, digits) {
    if (v == null) return '—';
    var n = Number(v);
    if (!isFinite(n)) return String(v);
    return digits == null ? String(Math.round(n)) : n.toFixed(digits);
  }

  function fmtPass(s) {
    if (!s) return '—';
    return s.solved + '/' + s.trials;
  }

  function pill(s) {
    if (!s) return '';
    var rate = s.pass_rate;
    var cls = rate >= 0.999 ? 'good' : (rate >= 0.5 ? 'mid' : 'bad');
    return '<span class="pill ' + cls + '">' + fmtPass(s) + '</span>';
  }

  function renderTable(data) {
    var tbody = document.getElementById('results-body');
    if (!tbody) return;
    var tasks = ['nonogram', 'skewb'];
    var html = '';
    tasks.forEach(function (task) {
      var td = data.tasks[task];
      if (!td) return;
      ['v0', 'v1', 'v2'].forEach(function (v, idx) {
        if (!td.splits.frozen || !td.splits.frozen[v]) return;
        var f = td.splits.frozen[v];
        var tr = idx === 2 ? '<tr class="best">' : '<tr>';
        if (idx === 0) {
          tr += '<td rowspan="3"><b>' + td.name + '</b><br><span class="sub">' + td.blurb + '</span></td>';
        }
        tr += '<td class="mono">' + v + '</td>' +
          '<td class="num">' + (td.solver_bytes[v] != null ? td.solver_bytes[v] : '—') + '</td>' +
          '<td>' + pill(td.splits.train && td.splits.train[v]) + '</td>' +
          '<td>' + pill(td.splits.val && td.splits.val[v]) + '</td>' +
          '<td>' + pill(f) + '</td>' +
          '<td class="num">' + fmtNum(f.mean_nodes, 1) + '</td>' +
          '<td class="num">' + fmtNum(f.mean_seconds, 3) + ' s</td></tr>';
        html += tr;
      });
    });
    tbody.innerHTML = html;
  }

  function fillFields(data) {
    document.querySelectorAll('[data-v]').forEach(function (el) {
      var value = get(data, el.getAttribute('data-v'));
      var fmt = el.getAttribute('data-fmt');
      if (value === undefined) { el.textContent = '—'; return; }
      if (fmt === 'pct') el.textContent = fmtPct(value);
      else if (fmt === 'f1') el.textContent = fmtNum(value, 1);
      else if (fmt === 'f2') el.textContent = fmtNum(value, 2);
      else if (fmt === 'f3') el.textContent = fmtNum(value, 3);
      else if (fmt === 'pass') el.textContent = fmtPass(value);
      else if (typeof value === 'object' && value.solved !== undefined) el.textContent = fmtPass(value);
      else el.textContent = String(value);
    });
    document.querySelectorAll('[data-split-pill]').forEach(function (el) {
      var val = get(data, el.getAttribute('data-split-pill'));
      if (val && val.solved !== undefined) el.innerHTML = pill(val);
    });
    var hash = document.getElementById('frozen-hash');
    if (hash && data.frozen_sha256) hash.textContent = data.frozen_sha256;
    var updated = document.getElementById('results-updated');
    if (updated && data.updated) updated.textContent = data.updated;
  }

  fetch('assets/results.json').then(function (r) { return r.json(); }).then(function (data) {
    renderTable(data);
    fillFields(data);
  }).catch(function (err) {
    console.error('results load failed', err);
  });
})();
