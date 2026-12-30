/* Code-size page renderer. */
(function () {
  'use strict';

  function fmtBytes(n) {
    if (n == null) return '—';
    var b = Number(n);
    if (!isFinite(b)) return '—';
    var exact = b.toLocaleString('en-US') + ' B';
    if (b >= 1024 * 1024) return exact + '（' + (b / 1048576).toFixed(2) + ' MB）';
    if (b >= 1024) return exact + '（' + (b / 1024).toFixed(1) + ' KB）';
    return exact;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function get(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  function row(cells) {
    return '<tr>' + cells.map(function (c) { return '<td' + (c.num ? ' class="num"' : '') + '>' + c.html + '</td>'; }).join('') + '</tr>';
  }

  fetch('assets/atlas.json').then(function (r) { if (!r.ok) throw new Error('atlas.json ' + r.status); return r.json(); }).then(function (data) {
    var cs = data.code_size || {};
    var atlas = cs.atlas || {};
    var main = cs.main_site || {};
    document.querySelectorAll('[data-cs]').forEach(function (el) {
      var v = get(cs, el.getAttribute('data-cs'));
      el.textContent = fmtBytes(v);
    });

    var a = atlas;
    var arows = [
      ['谜题模块 · 逻辑', a.puzzles_logic, '60 题的确定性生成器 + 独立 verifier + 主站求解器适配器（不含原求解器本身）。'],
      ['谜题模块 · 空间', a.puzzles_space, '7 题的空间求解器/状态模型 + 生成器 + verifier。'],
      ['共享库', a.lib, 'seed PRNG、站点求解器加载器、接口校验、独立魔方贴纸模型等。'],
      ['原站逻辑求解器副本', a.vendor_site_logic, 'Atlas 逻辑题直接调用的 61 个主站求解器（与主站 logic/js 文件相同）。'],
      ['第三方求解器依赖', a.vendor_other, 'MIT rubik-solver 的 CJS bundle（3x3 Cube）。'],
      ['测试', a.tests, '每题的生成/求解/错误解拒绝测试。'],
      ['工具', a.tooling, 'harness、子进程 trial runner、seeds 生成、站点构建与主站体积测量。'],
      ['站点', a.site, '本分站的 HTML/CSS/JS（含原有 Nonogram / Skewb 页面与本次 Atlas 页面）。'],
      ['<b>Atlas 运行时</b>', { bytes: a.runtime_bytes, files: '' }, '谜题模块 + 共享库 + 求解器依赖；这是真正会被求解器 import 的代码。'],
      ['<b>仓库代码合计</b>', { bytes: a.repo_code_bytes, files: '' }, '运行时 + 测试 + 工具（不含站点静态文件与结果 JSON）。'],
      ['<b>全部代码</b>', { bytes: a.total_code_bytes, files: '' }, '仓库代码 + 站点静态文件。'],
    ];
    document.getElementById('atlas-components').innerHTML = arows.map(function (r) {
      return row([
        { html: r[0] },
        { html: fmtBytes(r[1] && r[1].bytes), num: true },
        { html: r[1] && r[1].files != null ? r[1].files : '—', num: true },
        { html: esc(r[2]) },
      ]);
    }).join('');

    if (main && main.logic) {
      var mrows = [
        ['逻辑求解器（<code>logic/js/*.js</code>）', main.logic.solver_files, main.logic.solver_bytes, '61 个谜题的求解/规则算法文件。'],
        ['逻辑 UI（<code>logic/logicdiv/*_ui.js</code>）', main.logic.ui_files, main.logic.ui_bytes, '界面、渲染、输入解析与求解器调用，含 0_logic_ui 通用框架。'],
        ['逻辑区全部 JS', main.logic.all_js_files, main.logic.all_js_bytes, '求解器 + UI 的合计。'],
        ['空间类全部 JS', main.space.js_files, main.space.js_bytes, '10 个 JS 文件，含 8 个空间谜题、公共 UI 与批量加载器；含 UI/渲染/CSS 字符串。'],
      ];
      document.getElementById('main-components').innerHTML = mrows.map(function (r) {
        return row([
          { html: r[0] },
          { html: fmtBytes(r[2]), num: true },
          { html: r[1] != null ? r[1] : '—', num: true },
          { html: esc(r[3]) },
        ]);
      }).join('');
    } else {
      document.getElementById('main-components').innerHTML = '<tr><td colspan="4" class="sub">没有主站测量数据；运行 scripts/measure_main_site.js 后重新构建。</td></tr>';
    }

    var tasks = data.tasks.slice().sort(function (a, b) {
      if (a.group !== b.group) return a.group === 'logic' ? -1 : 1;
      return a.id.localeCompare(b.id);
    });
    document.getElementById('per-task-body').innerHTML = tasks.map(function (t) {
      var note = t.group === 'space'
        ? (t.notes || '')
        : (t.siteSolver ? '调用原站 ' + t.siteSolver + '；模块只加生成器/verifier/适配器。' : (t.notes || ''));
      var origSolver = t.group === 'logic' && t.site_solver_bytes != null ? fmtBytes(t.site_solver_bytes) : '—';
      var mainFile = t.main_source_bytes != null ? fmtBytes(t.main_source_bytes) : '—';
      return row([
        { html: '<b>' + esc(t.name) + '</b><br><span class="sub mono">' + esc(t.id) + '</span>' },
        { html: t.group === 'logic' ? '逻辑' : '空间' },
        { html: fmtBytes(t.module_bytes), num: true },
        { html: origSolver, num: true },
        { html: mainFile, num: true },
        { html: '<span class="sub">' + esc(note.length > 220 ? note.slice(0, 220) + '…' : note) + '</span>' },
      ]);
    }).join('');
  }).catch(function (err) {
    console.error('code size page failed', err);
    ['atlas-components', 'main-components', 'per-task-body'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = '<tr><td colspan="4" class="sub">atlas.json 加载失败：' + esc(err.message) + '</td></tr>';
    });
  });

  // Recompute the summary numbers in the static copy from the fetched values
  // (also works for the plain <b data-cs> elements handled above).
})();
