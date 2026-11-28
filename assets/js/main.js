/* Portfolio behaviour. No dependencies.
   Components are opt-in through data attributes, so new pages only need markup:
     [data-theme-toggle]        theme switch
     [data-menu-toggle]         mobile navigation
     .reveal                    fade-in on scroll
     [data-filter-group]        project filters; items use data-cats="a b"
     [data-filter-link]         jump to projects with a filter applied
     [data-optional-file]       link shown only if the file exists (CV, reports)
     [data-stepper]             step-by-step workflow
     [data-chart]               chart rendered from a child <script type="application/json">
     [data-weibull-demo]        illustrative survival-curve demo
     [data-waffle]              "n out of 100" grids from inline JSON
     [data-wave]                waveform player for an <audio> sample, peaks from inline JSON
*/
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function readJSON(host) {
    var s = host.querySelector('script[type="application/json"]');
    try { return s ? JSON.parse(s.textContent) : null; } catch (e) { return null; }
  }
  function onVisible(node, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { fn(); io.disconnect(); } });
    }, { threshold: 0.2 });
    io.observe(node);
  }

  /* ---------- Theme ---------- */
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  $all('[data-theme-toggle]').forEach(function (btn) {
    function label() {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      btn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
      btn.setAttribute('title', 'Switch to ' + next + ' theme');
    }
    label();
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
      label();
    });
  });

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('[data-menu-toggle]');
  var menu = menuBtn && document.getElementById(menuBtn.getAttribute('aria-controls'));
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!open));
      menu.classList.toggle('is-open', !open);
    });
    $all('a', menu).forEach(function (a) {
      a.addEventListener('click', function () {
        menuBtn.setAttribute('aria-expanded', 'false');
        menu.classList.remove('is-open');
      });
    });
  }

  /* ---------- Current section in the nav ---------- */
  var navLinks = $all('.nav-links a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && byId[e.target.id]) {
          navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
          byId[e.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $all('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (n) { n.classList.add('is-visible'); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); ro.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (n) { ro.observe(n); });
  }

  /* ---------- Project filters ---------- */
  function applyFilter(group, value) {
    $all('[data-filter]', group).forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === value));
    });
    var scope = document.getElementById(group.getAttribute('data-filter-group'));
    var shown = 0;
    $all('[data-cats]', scope).forEach(function (item) {
      var match = value === 'all' || (' ' + item.getAttribute('data-cats') + ' ').indexOf(' ' + value + ' ') > -1;
      item.hidden = !match;
      if (match) { shown++; item.classList.add('is-visible'); }
    });
    var status = document.getElementById(group.getAttribute('data-status'));
    if (status) status.textContent = shown + (shown === 1 ? ' project' : ' projects') + ' shown';
  }
  $all('[data-filter-group]').forEach(function (group) {
    $all('[data-filter]', group).forEach(function (b) {
      b.addEventListener('click', function () { applyFilter(group, b.getAttribute('data-filter')); });
    });
  });
  $all('[data-filter-link]').forEach(function (link) {
    link.addEventListener('click', function () {
      var group = $('[data-filter-group]');
      if (!group) return;
      applyFilter(group, link.getAttribute('data-filter-link'));
      var target = document.getElementById('projects');
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Optional files (CV, reports): show only when present ---------- */
  $all('[data-optional-file]').forEach(function (a) {
    var url = a.getAttribute('data-optional-file');
    function missing() {
      var fb = a.getAttribute('data-fallback-href');
      if (fb) {
        a.setAttribute('href', fb);
        a.removeAttribute('download');
        var t = a.querySelector('[data-fallback-text]');
        if (t) t.textContent = t.getAttribute('data-fallback-text');
      } else {
        a.hidden = true;
      }
    }
    if (location.protocol === 'file:' || !window.fetch) { missing(); return; }
    fetch(url, { method: 'HEAD' }).then(function (r) {
      if (r.ok) a.setAttribute('href', url); else missing();
    }).catch(missing);
  });

  /* ---------- Stepper ---------- */
  $all('[data-stepper]').forEach(function (st) {
    var tabs = $all('[role="tab"]', st);
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length;
        if (k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); select((i + 1) % n, true); }
        if (k === 'ArrowUp' || k === 'ArrowLeft') { e.preventDefault(); select((i - 1 + n) % n, true); }
        if (k === 'Home') { e.preventDefault(); select(0, true); }
        if (k === 'End') { e.preventDefault(); select(n - 1, true); }
      });
    });
    select(0);
  });

  /* ---------- Charts ---------- */
  function fmt(v, spec) {
    var d = spec.decimals == null ? 1 : spec.decimals;
    return (spec.prefix || '') + Number(v).toFixed(d) + (spec.unit || '');
  }

  function renderLegend(host, series) {
    var ul = el('ul', 'legend');
    series.forEach(function (s) {
      var li = el('li');
      var sw = el('i');
      sw.className = s.cls || '';
      sw.style.background = 'var(--' + (s.color || 'series-1') + ')';
      li.appendChild(sw);
      li.appendChild(document.createTextNode(s.name));
      ul.appendChild(li);
    });
    host.appendChild(ul);
  }

  // Grouped horizontal bars: groups of rows, each row one bar.
  function renderBars(host, spec) {
    if (spec.legend) renderLegend(host, spec.legend);
    var wrap = el('div', 'bars');
    var max = spec.max || 0;
    if (!max) spec.groups.forEach(function (g) { g.rows.forEach(function (r) { max = Math.max(max, r.value); }); });
    var bars = [];
    spec.groups.forEach(function (g) {
      var gEl = el('div', 'bar-group');
      if (g.label) gEl.appendChild(el('div', 'bar-group-label', g.label));
      g.rows.forEach(function (r) {
        var row = el('div', 'bar-row' + (r.hl ? ' hl' : ''));
        row.appendChild(el('span', 'name', r.name));
        var track = el('div', 'bar-track');
        var bar = el('div', 'bar ' + (r.cls || ''));
        var val = el('span', 'bar-val', r.label || fmt(r.value, spec));
        track.appendChild(bar); track.appendChild(val);
        row.appendChild(track);
        row.setAttribute('role', 'img');
        row.setAttribute('aria-label', (g.label ? g.label + ', ' : '') + r.name + ': ' + (r.label || fmt(r.value, spec)));
        gEl.appendChild(row);
        bars.push({ bar: bar, val: val, pct: Math.max(0, r.value / max) * 100 });
      });
      wrap.appendChild(gEl);
    });
    host.appendChild(wrap);
    function grow() {
      bars.forEach(function (b) {
        // leave room for the value label on the longest bar
        var w = b.pct * 0.82;
        b.bar.style.width = w + '%';
        b.val.style.left = w + '%';
      });
    }
    if (reduceMotion) grow(); else onVisible(host, function () { requestAnimationFrame(grow); });
  }

  // Dumbbell: two values per row on a shared axis.
  function renderDumbbell(host, spec) {
    if (spec.legend) renderLegend(host, spec.legend);
    var lo = spec.domain[0], hi = spec.domain[1];
    function pos(v) { return ((v - lo) / (hi - lo) * 100) + '%'; }
    var wrap = el('div', 'dumbbell');
    spec.rows.forEach(function (r) {
      var row = el('div', 'db-row' + (r.final ? ' final' : ''));
      var name = el('span', 'name', r.name);
      if (r.sub) name.appendChild(el('small', null, r.sub));
      row.appendChild(name);
      var track = el('div', 'db-track');
      var grid = el('div', 'grid-lines');
      spec.ticks.forEach(function (t) { var i = el('i'); i.style.left = pos(t); grid.appendChild(i); });
      track.appendChild(grid);
      if (r.base != null && r.main != null) {
        var line = el('div', 'db-line');
        line.style.left = pos(Math.min(r.base, r.main));
        line.style.width = 'calc(' + pos(Math.max(r.base, r.main)) + ' - ' + pos(Math.min(r.base, r.main)) + ')';
        track.appendChild(line);
      }
      if (r.base != null) { var b = el('span', 'db-dot base'); b.style.left = pos(r.base); b.title = spec.legend[0].name + ': ' + fmt(r.base, spec); track.appendChild(b); }
      if (r.main != null) { var m = el('span', 'db-dot main'); m.style.left = pos(r.main); m.title = spec.legend[1].name + ': ' + fmt(r.main, spec); track.appendChild(m); }
      row.appendChild(track);
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', r.name + (r.sub ? ' (' + r.sub + ')' : '') + ': ' +
        (r.base != null ? spec.legend[0].name + ' ' + fmt(r.base, spec) : '') +
        (r.main != null ? ', ' + spec.legend[1].name + ' ' + fmt(r.main, spec) : ''));
      wrap.appendChild(row);
    });
    var axis = el('div', 'axis');
    axis.appendChild(el('span'));
    var at = el('div', 'axis-track');
    var tickSpec = { decimals: spec.tickDecimals != null ? spec.tickDecimals : spec.decimals, unit: spec.unit, prefix: spec.prefix };
    spec.ticks.forEach(function (t) { var s = el('span', null, fmt(t, tickSpec)); s.style.left = pos(t); at.appendChild(s); });
    axis.appendChild(at);
    axis.setAttribute('aria-hidden', 'true');
    wrap.appendChild(axis);
    host.appendChild(wrap);
  }

  // 100% segmented bar with a legend.
  function renderSegbar(host, spec) {
    var total = spec.parts.reduce(function (s, p) { return s + p.value; }, 0);
    var bar = el('div', 'segbar');
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', spec.parts.map(function (p) { return p.name + ' ' + p.value.toLocaleString(); }).join(', '));
    spec.parts.forEach(function (p) {
      var share = p.value / total * 100;
      var d = el('div', null, share >= 9 ? Math.round(share) + '%' : '');
      d.style.flex = String(p.value);
      d.style.background = p.color;
      d.title = p.name + ': ' + p.value.toLocaleString() + ' (' + share.toFixed(1) + '%)';
      bar.appendChild(d);
    });
    host.appendChild(bar);
    var ul = el('ul', 'legend');
    spec.parts.forEach(function (p) {
      var li = el('li'); var i = el('i'); i.style.background = p.color;
      li.appendChild(i);
      li.appendChild(document.createTextNode(p.name + ' · ' + p.value.toLocaleString()));
      ul.appendChild(li);
    });
    host.appendChild(ul);
  }

  // Confusion matrix with a before/after toggle.
  function renderCM(host, spec) {
    var names = Object.keys(spec.states);
    var seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Model');
    var wrap = el('div', 'cm-wrap');
    var grid = el('div', 'cm');
    grid.setAttribute('role', 'table');
    var cells = {};
    function h(t) { var d = el('div', 'h', t); grid.appendChild(d); }
    h(''); h('Predicted ' + spec.labels[0]); h('Predicted ' + spec.labels[1]);
    [['tp', 'fn', 0], ['fp', 'tn', 1]].forEach(function (r) {
      h('Actually ' + spec.labels[r[2]]);
      [r[0], r[1]].forEach(function (k) {
        var c = el('div', 'cell'); var b = el('b'); var s = el('span', null, spec.cellNames[k]);
        c.appendChild(b); c.appendChild(s); grid.appendChild(c); cells[k] = { c: c, b: b };
      });
    });
    var notes = el('div', 'cm-notes');
    var n1 = el('p'), n2 = el('p'), n3 = el('p');
    notes.appendChild(n1); notes.appendChild(n2); notes.appendChild(n3);
    wrap.appendChild(grid); wrap.appendChild(notes);
    function show(name) {
      var s = spec.states[name];
      var total = s.tp + s.fn + s.fp + s.tn;
      var maxv = Math.max(s.tp, s.fn, s.fp, s.tn);
      ['tp', 'fn', 'fp', 'tn'].forEach(function (k) {
        cells[k].b.textContent = s[k].toLocaleString();
        var good = k === 'tp' || k === 'tn';
        var a = 0.12 + 0.55 * (s[k] / maxv);
        cells[k].c.style.background = good ? 'color-mix(in srgb, var(--series-1) ' + Math.round(a * 100) + '%, transparent)'
                                           : 'color-mix(in srgb, var(--warm) ' + Math.round(a * 100) + '%, transparent)';
      });
      n1.textContent = ''; n2.textContent = ''; n3.textContent = '';
      var b1 = el('b', null, ((s.tp + s.tn) / total * 100).toFixed(2) + '%'); n1.appendChild(b1); n1.appendChild(document.createTextNode(' of ' + total.toLocaleString() + ' test images classified correctly.'));
      var b2 = el('b', null, s.fp.toLocaleString()); n2.appendChild(b2); n2.appendChild(document.createTextNode(' real photos wrongly flagged as AI-generated.'));
      var b3 = el('b', null, s.fn.toLocaleString()); n3.appendChild(b3); n3.appendChild(document.createTextNode(' AI-generated images missed.'));
      $all('button', seg).forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === name)); });
    }
    names.forEach(function (n) {
      var b = el('button', null, n); b.type = 'button';
      b.addEventListener('click', function () { show(n); });
      seg.appendChild(b);
    });
    host.appendChild(seg);
    host.appendChild(el('div')).style.height = '14px';
    host.appendChild(wrap);
    show(names[0]);
  }

  $all('[data-chart]').forEach(function (host) {
    var spec = readJSON(host);
    var target = host.querySelector('[data-chart-body]') || host;
    if (!spec) return;
    var type = host.getAttribute('data-chart');
    if (type === 'bars') renderBars(target, spec);
    else if (type === 'dumbbell') renderDumbbell(target, spec);
    else if (type === 'segbar') renderSegbar(target, spec);
    else if (type === 'cm') renderCM(target, spec);
  });

  /* ---------- Illustrative Weibull demo ---------- */
  $all('[data-weibull-demo]').forEach(function (demo) {
    var svg = demo.querySelector('svg');
    var input = demo.querySelector('input[type="range"]');
    var out = demo.querySelector('output');
    var popPath = svg.querySelector('[data-pop]');
    var locPath = svg.querySelector('[data-loc]');
    var popRead = demo.querySelector('[data-read-pop]');
    var locRead = demo.querySelector('[data-read-loc]');
    var k = 2.6, lam = 45, age = 35, horizon = 10;
    var X0 = 46, X1 = 584, Y0 = 18, Y1 = 262, T = 80;
    function S(t, m) { return Math.exp(-Math.pow(t / lam, k) * m); }
    // Cumulative probability of failure F(t) = 1 - S(t), plotted upwards from the x-axis.
    function path(m) {
      var d = '';
      for (var t = 0; t <= T; t += 1) {
        var x = X0 + t / T * (X1 - X0);
        var y = Y1 - (1 - S(t, m)) * (Y1 - Y0);
        d += (t ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      return d;
    }
    function pof(m) { return 1 - S(age + horizon, m) / S(age, m); }
    function update() {
      var m = Math.pow(2, Number(input.value));
      out.textContent = '×' + m.toFixed(2);
      locPath.setAttribute('d', path(m));
      popRead.textContent = (pof(1) * 100).toFixed(1) + '%';
      locRead.textContent = (pof(m) * 100).toFixed(1) + '%';
    }
    popPath.setAttribute('d', path(1));
    input.addEventListener('input', update);
    update();
  });

  /* ---------- Waffle: "n out of 100", filled in when scrolled into view ---------- */
  $all('[data-waffle]').forEach(function (host) {
    var spec = readJSON(host);
    if (!spec) return;
    var waffles = [];
    spec.groups.forEach(function (g) {
      var w = el('div', 'waffle');
      w.appendChild(el('h3', null, g.label));
      var cells = el('div', 'cells');
      cells.setAttribute('role', 'img');
      cells.setAttribute('aria-label', g.label + ': ' + g.value + ' out of 100. ' + (g.detail || ''));
      for (var i = 0; i < 100; i++) {
        var c = el('i');
        c.style.setProperty('--i', String(i));
        if (i < g.value) c.className = 'flag';
        cells.appendChild(c);
      }
      w.appendChild(cells);
      var big = el('span', 'big', g.value + ' ');
      big.appendChild(el('small', null, 'of 100'));
      w.appendChild(big);
      host.insertBefore(w, host.querySelector('.waffle-key'));
      waffles.push(w);
    });
    function on() { waffles.forEach(function (w) { w.classList.add('is-on'); }); }
    if (reduceMotion) on(); else onVisible(host, on);
  });

  /* ---------- Waveform player for a real audio sample ---------- */
  $all('[data-wave]').forEach(function (host) {
    var spec = readJSON(host);
    var audio = host.querySelector('audio');
    var btn = host.querySelector('.wave-btn');
    var barsHost = host.querySelector('.wave-bars');
    if (!spec || !audio || !btn || !barsHost) return;
    var bars = spec.peaks.map(function (p) {
      var b = el('i');
      b.style.height = Math.round(p * 100) + '%';
      barsHost.appendChild(b);
      return b;
    });
    function paint() {
      var f = audio.duration ? audio.currentTime / audio.duration : 0;
      var n = Math.round(f * bars.length);
      bars.forEach(function (b, i) { b.classList.toggle('on', i < n); });
    }
    btn.addEventListener('click', function () {
      if (audio.paused) audio.play(); else audio.pause();
    });
    audio.addEventListener('play', function () { host.classList.add('is-playing'); btn.setAttribute('aria-label', 'Pause sample'); });
    audio.addEventListener('pause', function () { host.classList.remove('is-playing'); btn.setAttribute('aria-label', 'Play sample'); });
    audio.addEventListener('ended', function () { audio.currentTime = 0; paint(); });
    audio.addEventListener('timeupdate', paint);
    barsHost.addEventListener('click', function (e) {
      var r = barsHost.getBoundingClientRect();
      var f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      if (audio.duration) { audio.currentTime = f * audio.duration; paint(); }
      else { audio.addEventListener('loadedmetadata', function once() { audio.currentTime = f * audio.duration; audio.removeEventListener('loadedmetadata', once); }); audio.play(); }
    });
  });

  /* ---------- Footer year ---------- */
  $all('[data-year]').forEach(function (n) { n.textContent = String(new Date().getFullYear()); });
})();
