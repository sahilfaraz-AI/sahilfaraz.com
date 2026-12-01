/* Cluster models for Intelligent Cruise Control, built on the hi-fi cluster render.
   One engine, four uses:
     data-clustersim="intro"  Adaptive Cruise and Intelligent Cruise Control side by side, consecutive limit changes
     data-clustersim="home"   the same comparison as one cluster with a toggle (homepage card)
     data-clustersim="tobe"   the to-be journey: as briefed vs one press back, in mph
     data-clustersim="swc"    interactive steering wheel controls, following the Auto mode logic and flow
   Illustration of the logic, not production code. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'assets/';
  var VX = 1028, VY = 21, K = 629, SL = [-0.293, 0.3225], P = 0.42, L = 0.13;
  var GREEN = '#16EF0E', RED = '#F00A0A', GREY = '#9A9DA3', WHITE = '#F4F4F4';
  var WINDOW = 5;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  var dl = function (y) { return VX + SL[0] * (y - VY); }, dr = function (y) { return VX + SL[1] * (y - VY); };

  /* ---------------------------------------------------------------- one cluster */
  function Cluster(host, opt) {
    var id = 'cs' + (++uid), units = opt.units || 'km/h', iacc = opt.iacc !== false;
    var svg = el('svg', { viewBox: '0 0 2094 751', role: 'img', 'aria-label': opt.label || 'Instrument cluster' }, host);
    var defs = el('defs', {}, svg);
    var lg = el('linearGradient', { id: id + 'f', x1: 0, y1: 0, x2: 0, y2: 751, gradientUnits: 'userSpaceOnUse' }, defs);
    [[0, 0], [148, 0], [190, 1], [585, 1], [648, 0]].forEach(function (s) { el('stop', { offset: (s[0] / 751).toFixed(3), 'stop-color': '#fff', 'stop-opacity': s[1] }, lg); });
    var mask = el('mask', { id: id + 'm', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 2094, height: 751 }, defs);
    el('rect', { x: 0, y: 0, width: 2094, height: 751, fill: 'url(#' + id + 'f)' }, mask);
    var pg = el('linearGradient', { id: id + 'p', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': '#34373D' }, pg); el('stop', { offset: 1, 'stop-color': '#1C1F24' }, pg);
    var glow = el('filter', { id: id + 'g', x: '-20%', y: '-60%', width: '140%', height: '220%' }, defs);
    el('feGaussianBlur', { stdDeviation: 5, result: 'b' }, glow);
    var fm = el('feMerge', {}, glow); el('feMergeNode', { in: 'b' }, fm); el('feMergeNode', { in: 'SourceGraphic' }, fm);

    el('image', { href: BASE + 'icc/res-model-base.webp', width: 2094, height: 751 }, svg);
    var dashG = el('g', { mask: 'url(#' + id + 'm)', fill: '#DCDFE4' }, svg), dashes = [];
    for (var i = 0; i < 26; i++) dashes.push(el('polygon', { points: '0,0' }, dashG));
    var bars = el('g', { filter: 'url(#' + id + 'g)' }, svg), barEls = [];
    [[318, 333], [293, 309], [268, 283], [246, 259]].forEach(function (b) {
      var y1 = b[0], y2 = b[1], w1 = dr(y1) - dl(y1), w2 = dr(y2) - dl(y2);
      barEls.push(el('polygon', { points: [dl(y1) + w1 * 0.15, y1, dr(y1) - w1 * 0.15, y1, dr(y2) - w2 * 0.15, y2, dl(y2) + w2 * 0.15, y2].map(function (v) { return v.toFixed(1); }).join(' ') }, bars));
    });
    var road = el('g', { opacity: 0 }, svg);
    var pole = el('rect', { fill: '#7D8189' }, road);
    var rsC = el('circle', { fill: '#fff', stroke: RED }, road);
    var rsT = el('text', { 'text-anchor': 'middle', 'font-weight': 600, fill: '#111' }, road);

    function sign(parent, cx, cy, r, ring, fs) {
      var g = el('g', {}, parent);
      var c = el('circle', { cx: cx, cy: cy, r: r - ring / 2, fill: '#fff', stroke: RED, 'stroke-width': ring }, g);
      var t = el('text', { x: cx, y: cy + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, fill: '#111' }, g);
      return { c: c, t: t, set: function (v) {
        t.textContent = v == null ? '--' : v;
        c.setAttribute('fill', v == null ? '#C4C6CA' : '#fff'); c.setAttribute('stroke', v == null ? '#7E8187' : RED);
      } };
    }
    var pop = el('g', { class: 'csim-pop' }, svg);
    el('rect', { x: 188, y: 220, width: 470, height: 288, rx: 36, fill: 'url(#' + id + 'p)', stroke: '#565A61', 'stroke-width': 2 }, pop);
    var popSign = sign(pop, 423, 272, 44, 9, 40);
    ['To Resume Previous', 'Set Speed', 'Press RES'].forEach(function (t, k) {
      el('text', { x: 423, y: 376 + k * 45, 'text-anchor': 'middle', 'font-size': 36, fill: '#F1F2F4' }, pop).textContent = t;
    });
    var pan = el('g', {}, svg);
    var lim = sign(pan, 1683, 232, 48, 11, 44);
    var spdT = el('text', { x: 1683, y: 412, 'text-anchor': 'middle', 'font-size': 172, 'font-weight': 500, fill: '#fff' }, pan);
    var tt = el('g', { transform: 'translate(1574 428)' }, pan);
    var ttRing = el('circle', { cx: 17, cy: 17, r: 14, fill: 'none', 'stroke-width': 5 }, tt);
    var ttDot = el('circle', { cx: 17, cy: 17, r: 7.5 }, tt);
    var ttStem = el('rect', { x: 14.5, y: 33, width: 5, height: 30, rx: 2.5 }, tt);
    var setT = el('text', { x: 1622, y: 488, 'font-size': 58, 'font-weight': 500 }, pan);
    var strike = el('rect', { y: 462, height: 5, rx: 2, fill: WHITE }, pan);
    var unitT = el('text', { y: 488, 'font-size': 36, fill: '#8C8C8E' }, pan); unitT.textContent = units === 'mph' ? 'mph' : 'km/h';

    var S = { v: 70, drive: 70, limit: 70, acc: 'off', set: null, prev: null, struck: null, pop: null, popW: 0, gaps: 3, d: 0, rs: null, iacc: iacc };

    function draw() {
      lim.set(S.limit); spdT.textContent = Math.round(S.v);
      var on = S.acc === 'on', setTxt = '', setCol = WHITE, showTT = false, ttCol = WHITE, struckOn = false;
      if (S.acc === 'standby') {
        if (S.iacc && S.limit != null) { setTxt = S.limit; struckOn = true; showTT = true; }
        else setTxt = '--';
      } else if (on) {
        setTxt = S.set; setCol = GREEN;
        if (S.iacc && S.limit != null) { showTT = true; ttCol = S.set === S.limit ? GREEN : WHITE; }
      } else if (S.acc === 'cancel') {
        setTxt = S.struck; struckOn = true; showTT = S.iacc && S.limit != null;
      }
      var hasSet = S.acc !== 'off';
      setT.style.display = hasSet ? '' : 'none'; setT.textContent = setTxt; setT.setAttribute('fill', setCol);
      var sx = showTT ? 1622 : 1600;
      setT.setAttribute('x', sx);
      var sw = String(setTxt).length * 33;
      strike.style.display = struckOn ? '' : 'none'; strike.setAttribute('x', sx - 4); strike.setAttribute('width', sw + 8);
      unitT.setAttribute('x', hasSet ? sx + sw + 14 : 1700);
      tt.style.display = showTT ? '' : 'none';
      ttRing.setAttribute('stroke', ttCol); ttDot.setAttribute('fill', ttCol); ttStem.setAttribute('fill', ttCol);
      bars.style.display = S.acc === 'off' ? 'none' : '';
      bars.setAttribute('fill', on ? GREEN : GREY); bars.setAttribute('opacity', on ? 0.95 : 0.55);
      barEls.forEach(function (b, k) { b.style.display = k < S.gaps ? '' : 'none'; });
      if (S.pop != null) popSign.set(S.pop);
      pop.classList.toggle('is-on', S.pop != null);
      var ph = S.d % P, n = 0;
      for (var side = 0; side < 2; side++) {
        for (var k = 0; k < 13; k++) {
          var z1 = 1 + k * P - ph, z2 = z1 + L, poly = dashes[n++];
          if (z1 < 0.9 || z1 > 5.2) { poly.setAttribute('points', '0,0'); continue; }
          var y1 = VY + K / z1, y2 = VY + K / z2, s = SL[side];
          var h1 = 0.018 * (y1 - VY), h2 = 0.018 * (y2 - VY), x1 = VX + s * (y1 - VY), x2 = VX + s * (y2 - VY);
          poly.setAttribute('points', (x1 - h1).toFixed(1) + ',' + y1.toFixed(1) + ' ' + (x1 + h1).toFixed(1) + ',' + y1.toFixed(1) + ' ' +
            (x2 + h2).toFixed(1) + ',' + y2.toFixed(1) + ' ' + (x2 - h2).toFixed(1) + ',' + y2.toFixed(1));
        }
      }
      if (S.rs) {
        var yb = VY + K / S.rs.z, m = 0.1664 * (yb - VY), xb = VX + 1.12 * (yb - VY), r = 0.5 * m, hy = yb - 2.4 * m;
        pole.setAttribute('x', (xb - 0.04 * m).toFixed(1)); pole.setAttribute('y', hy.toFixed(1));
        pole.setAttribute('width', (0.08 * m).toFixed(1)); pole.setAttribute('height', (yb - hy).toFixed(1));
        rsC.setAttribute('cx', xb.toFixed(1)); rsC.setAttribute('cy', hy.toFixed(1)); rsC.setAttribute('r', (r * 0.9).toFixed(1)); rsC.setAttribute('stroke-width', (r * 0.2).toFixed(1));
        rsT.textContent = S.rs.val;
        rsT.setAttribute('x', xb.toFixed(1)); rsT.setAttribute('y', (hy + r * 0.34).toFixed(1)); rsT.setAttribute('font-size', (r * 0.95).toFixed(1));
        var fin = Math.min(1, (4.3 - S.rs.z) / 0.5), fout = Math.min(1, (S.rs.z - 1.5) / 0.3);
        road.setAttribute('opacity', Math.max(0, Math.min(fin, fout)).toFixed(2));
      } else road.setAttribute('opacity', 0);
    }
    function tick(dt) {
      if (S.rs) { S.rs.z -= (reduce ? 3 : 1.25) * dt * (S.v / 70); if (S.rs.z <= 1.5) { var cb = S.rs.cb, val = S.rs.val; S.rs = null; if (cb) cb(val); } }
      if (S.pop != null) { S.popW += dt; if (S.popW >= WINDOW) { S.pop = null; if (S.onTimeout) S.onTimeout(); } }
      var target = S.acc === 'on' ? S.set : S.drive, diff = target - S.v;
      if (target !== S.tgt) { S.tgt = target; S.rate = Math.max(Math.abs(diff) / 4, 0.5); }
      S.v = reduce ? target : S.v + Math.sign(diff) * Math.min(Math.abs(diff), S.rate * dt);
      if (!reduce) S.d += (S.v / 70) * 1.05 * dt;
      draw();
    }
    /* ---- the logic and flow, Auto mode */
    var api = {
      S: S, draw: draw, tick: tick,
      sign: function (val, cb) { S.rs = { z: 4.3, val: val, cb: cb }; },
      acc: function () {
        if (S.acc === 'off') { S.acc = 'standby'; return 'standby'; }
        S.acc = 'off'; S.pop = null; S.drive = S.v; return 'off';
      },
      setStep: function (d) {
        if (S.acc === 'standby' || S.acc === 'cancel') { S.acc = 'on'; S.set = Math.round(S.v); S.pop = null; return 'engage'; }
        if (S.acc === 'on') { S.set += d; S.pop = null; return 'adjust'; }
        return null;
      },
      res: function () {
        if (S.acc === 'standby') {
          if (S.iacc && S.limit != null) { S.acc = 'on'; S.set = S.limit; return 'engage-limit'; }
          return null;
        }
        if (S.acc === 'cancel') {
          if (S.struck == null) return null;
          S.acc = 'on'; S.set = S.struck; S.pop = null; return 'resume';
        }
        if (S.acc === 'on') {
          if (S.pop != null && S.prev != null) { S.set = S.prev; S.pop = null; return 'back'; }
          if (S.iacc && S.limit != null && S.set !== S.limit) { S.set = S.limit; return 'match'; }
        }
        return null;
      },
      canc: function () {
        if (S.acc !== 'on') return null;
        S.acc = 'cancel'; S.struck = S.set; S.pop = null; S.drive = S.v; return 'cancel';
      },
      gap: function (d) { if (S.acc === 'off') return null; S.gaps = Math.max(1, Math.min(4, S.gaps + d)); return 'gap'; },
      newLimit: function (val) {
        var was = S.limit; S.limit = val;
        if (val == null) { S.pop = null; return 'nosli'; }
        if (S.acc === 'on' && S.iacc) {
          if (S.set === val) { S.pop = null; return 'match-quiet'; }
          S.prev = S.set; S.set = val; S.pop = val; S.popW = 0; return 'follow';
        }
        if (S.acc === 'cancel' && S.iacc) { S.struck = val; return 'cancel-update'; }
        if (S.acc === 'on') return was != null && S.set > val ? 'acc-over' : 'acc-under';
        return 'info';
      }
    };
    draw();
    return api;
  }

  /* ---------------------------------------------------------------- shared loop */
  function Runner(root, frame) {
    var raf = 0, last = 0, visible = true, onSeen = null, seen = false;
    function loop() { if (!raf && visible) raf = requestAnimationFrame(t); }
    function t(now) { raf = 0; var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; frame(dt); loop(); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) { last = 0; loop(); if (!seen && onSeen) { seen = true; setTimeout(onSeen, 400); } }
      }, { threshold: 0.35 }).observe(root);
    } else loop();
    return { loop: loop, whenSeen: function (fn) { onSeen = fn; } };
  }
  function Timeline() {
    var ts = [];
    return { at: function (ms, fn) { ts.push(setTimeout(fn, ms)); }, clear: function () { ts.forEach(clearTimeout); ts = []; } };
  }
  function msgTo(node) { return function (k, t, tone) { node.innerHTML = '<b' + (tone ? ' class="is-' + tone + '"' : '') + '>' + k + '</b> ' + t; }; }

  /* ---------------------------------------------------------------- intro: side by side */
  function intro(root) {
    root.classList.add('csim', 'csim--pair');
    root.innerHTML =
      '<div class="csim-bar"><p class="csim-title"><span class="csim-k">Same road, three limit changes</span>Adaptive Cruise and Intelligent Cruise Control</p>' +
      '<button type="button" class="cop-btn csim-play">Play</button></div>' +
      '<div class="csim-pair"><figure class="csim-one"><figcaption><span class="mono">Today</span>Adaptive Cruise</figcaption><div class="csim-stage"></div><p class="csim-msg" aria-live="polite"></p></figure>' +
      '<figure class="csim-one"><figcaption><span class="mono">This project</span>Intelligent Cruise Control, Auto mode</figcaption><div class="csim-stage"></div><p class="csim-msg" aria-live="polite"></p></figure></div>';
    var st = root.querySelectorAll('.csim-stage'), ms = root.querySelectorAll('.csim-msg');
    var A = Cluster(st[0], { iacc: false, label: 'Adaptive Cruise cluster' }), B = Cluster(st[1], { iacc: true, label: 'Intelligent Cruise Control cluster' });
    var mA = msgTo(ms[0]), mB = msgTo(ms[1]), play = root.querySelector('.csim-play'), tl = Timeline();
    var run = Runner(root, function (dt) { A.tick(dt); B.tick(dt); });
    var seq = [80, 60, 100], idx = 0;
    function reset() {
      tl.clear(); idx = 0;
      [A, B].forEach(function (c) { var s = c.S; s.v = 70; s.drive = 70; s.limit = 70; s.acc = 'off'; s.set = null; s.prev = null; s.pop = null; s.rs = null; c.draw(); });
      mA('Off', 'Driving at 70 in a 70 zone.'); mB('Off', 'Driving at 70 in a 70 zone.');
      play.textContent = 'Play';
    }
    function next() {
      if (idx >= seq.length) {
        tl.at(1800, function () {
          mA('Result', 'Still at 70 after three limit changes. Every change was the driver’s job.', 'warn');
          mB('Result', 'It followed every limit. Each time, the message offered a way back.', 'ok');
          play.textContent = 'Replay';
        });
        return;
      }
      var v = seq[idx++];
      A.sign(v, function () {
        var r = A.newLimit(v);
        mA('New limit, ' + v, r === 'acc-over' ? 'The set speed stays at ' + A.S.set + ', above the limit. The driver has to change it.' : 'The set speed stays at ' + A.S.set + '. The driver has to change it.', 'warn');
      });
      B.sign(v, function () {
        B.newLimit(v);
        mB('New limit, ' + v, 'The set speed follows it to ' + v + '. A message shows for five seconds.', 'ok');
        tl.at(6200, next);
      });
    }
    function start() {
      reset(); play.textContent = 'Playing';
      tl.at(900, function () { A.acc(); B.acc(); mA('Cruise on', 'Standby.'); mB('Cruise on', 'Standby.'); });
      tl.at(2100, function () { A.setStep(0); B.setStep(0); mA('Engaged', 'Cruising at 70.', 'ok'); mB('Engaged', 'Cruising at 70, following the limit.', 'ok'); });
      tl.at(3200, next);
      run.loop();
    }
    play.addEventListener('click', start);
    reset(); run.whenSeen(function () { if (!reduce) start(); });
  }

  /* ---------------------------------------------------------------- homepage: one cluster, two modes */
  function home(root) {
    root.classList.add('csim', 'csim--home');
    root.innerHTML =
      '<div class="csim-bar"><div class="csim-seg" role="group" aria-label="Cruise mode"><button type="button" class="cop-btn" aria-pressed="false" data-m="acc">Adaptive Cruise</button><button type="button" class="cop-btn" aria-pressed="true" data-m="iacc">Intelligent Cruise</button></div></div>' +
      '<div class="csim-stage"></div><p class="csim-msg" aria-live="polite"></p>';
    var C = Cluster(root.querySelector('.csim-stage'), { iacc: true, label: 'Instrument cluster' }), m = msgTo(root.querySelector('.csim-msg')), tl = Timeline();
    var run = Runner(root, function (dt) { C.tick(dt); }), btns = root.querySelectorAll('.csim-seg button');
    function start(mode) {
      tl.clear();
      [].forEach.call(btns, function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === mode)); });
      var s = C.S; s.iacc = mode === 'iacc'; s.v = 70; s.drive = 70; s.limit = 70; s.acc = 'on'; s.set = 70; s.pop = null; s.rs = null; C.draw();
      m('Ready', 'Cruising at 70 in a 70 zone. The limit goes up to 80 ahead.');
      tl.at(900, function () {
        C.sign(80, function () {
          var r = C.newLimit(80);
          if (r === 'follow') m('New limit', 'The set speed follows it to 80. A message offers RES as a way back for five seconds.', 'ok');
          else m('New limit', 'The set speed stays at 70. The driver has to change it.', 'warn');
        });
      });
      run.loop();
    }
    [].forEach.call(btns, function (b) { b.addEventListener('click', function () { start(b.dataset.m); }); });
    C.S.acc = 'on'; C.S.set = 70; C.draw(); m('Ready', 'Cruising at 70 in a 70 zone. The limit goes up to 80 ahead.');
    run.whenSeen(function () { if (!reduce) start('iacc'); });
  }

  /* ---------------------------------------------------------------- to-be journey */
  function tobe(root) {
    root.classList.add('csim', 'csim--tobe');
    root.innerHTML =
      '<div class="csim-bar"><div class="csim-seg" role="group" aria-label="Design"><button type="button" class="cop-btn" aria-pressed="false" data-m="brief">As briefed</button><button type="button" class="cop-btn" aria-pressed="true" data-m="tobe">One press back</button></div>' +
      '<span class="csim-chip" aria-hidden="true"><b>RES</b><i></i></span></div>' +
      '<div class="csim-stage"></div><p class="csim-msg" aria-live="polite"></p>';
    var C = Cluster(root.querySelector('.csim-stage'), { iacc: true, units: 'mph', label: 'Instrument cluster on the Detroit commute' });
    var m = msgTo(root.querySelector('.csim-msg')), tl = Timeline(), chip = root.querySelector('.csim-chip'), btns = root.querySelectorAll('.csim-seg button');
    var run = Runner(root, function (dt) {
      C.tick(dt);
      var live = C.S.pop != null;
      chip.classList.toggle('is-live', live);
      chip.style.setProperty('--w', live ? Math.max(0, 1 - C.S.popW / WINDOW).toFixed(3) : 0);
    });
    function start(mode) {
      tl.clear(); chip.classList.remove('is-on');
      [].forEach.call(btns, function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === mode)); });
      var s = C.S; s.v = 70; s.drive = 70; s.limit = 70; s.acc = 'on'; s.set = 70; s.prev = null; s.pop = null; s.rs = null; C.draw();
      m('Detroit commute', 'Cruising at 70 mph with traffic. The posted limit drops to 55 ahead.');
      tl.at(900, function () {
        C.sign(55, function () {
          if (mode === 'brief') {
            s.limit = 55; s.prev = 70; s.set = 55;
            m('As briefed', 'The set speed drops to 55 with no message. Traffic keeps going at 70, and there is no quick way back.', 'warn');
          } else {
            C.newLimit(55);
            m('One press back', 'The set speed drops to 55. For five seconds, the message is up and RES is live as a way back.', 'warn');
            tl.at(2200, function () {
              chip.classList.add('is-on'); C.res();
              m('RES pressed', 'Back to 70 with traffic, in one press.', 'ok');
              tl.at(600, function () { chip.classList.remove('is-on'); });
            });
          }
        });
      });
      run.loop();
    }
    [].forEach.call(btns, function (b) { b.addEventListener('click', function () { start(b.dataset.m); }); });
    C.S.acc = 'on'; C.S.set = 70; C.draw(); m('Detroit commute', 'Cruising at 70 mph with traffic. The posted limit drops to 55 ahead.');
    run.whenSeen(function () { if (!reduce) start('tobe'); });
  }

  /* ---------------------------------------------------------------- steering wheel controls */
  var HOT = [ // regions on the steering wheel control image, in % of 1585 x 1101
    ['gapUp', 'Increase following distance', 2, 2, 27, 29, 'gap'],
    ['setPlus', 'SET plus', 29, 2, 63, 29, 'set'],
    ['acc', 'ACC on or off', 4, 34.5, 25, 30.5, 'acc'],
    ['canc', 'CANC, cancel', 31, 34, 19, 31, 'canc'],
    ['res', 'RES, resume', 74, 34, 25.5, 31, 'res'],
    ['gapDown', 'Decrease following distance', 2, 68, 27, 29, 'gap'],
    ['setMinus', 'SET minus', 29, 68, 63, 29, 'set']
  ];
  function swc(root) {
    root.classList.add('csim', 'csim--swc');
    var hot = HOT.map(function (hh) {
      return '<button type="button" class="csim-hot" data-k="' + hh[0] + '" aria-label="' + hh[1] + '" style="left:' + hh[2] + '%;top:' + hh[3] + '%;width:' + hh[4] + '%;height:' + hh[5] + '%"></button>';
    }).join('');
    root.innerHTML =
      '<div class="csim-bar"><p class="csim-title"><span class="csim-k">Auto mode, try it</span>Drive through consecutive limit changes</p>' +
      '<button type="button" class="cop-btn csim-play">Play the happy path</button></div>' +
      '<div class="csim-swc-grid"><div class="csim-stage"></div>' +
      '<div class="csim-wheel"><p class="csim-wheel-l">Steering wheel controls</p><div class="csim-wheel-in"><img src="' + BASE + 'icc/swc.webp" alt="Steering wheel cruise controls: following distance buttons, SET plus, SET minus, ACC, CANC and RES" width="1585" height="1101" draggable="false">' + hot + '</div></div></div>' +
      '<div class="csim-foot"><p class="csim-msg" aria-live="polite"></p><ol class="csim-log" aria-label="What happened"></ol></div>';
    var C = Cluster(root.querySelector('.csim-stage'), { iacc: true, label: 'Instrument cluster, Auto mode' });
    var m = msgTo(root.querySelector('.csim-msg')), log = root.querySelector('.csim-log'), play = root.querySelector('.csim-play'), tl = Timeline();
    var road = [50, 30, 80, 60, 100], ri = 0, gapT = 0, cruising = false, resHot = root.querySelector('.csim-hot[data-k="res"]');
    var run = Runner(root, function (dt) {
      C.tick(dt);
      if (cruising && !C.S.rs) { gapT += dt; if (gapT > 7.5) { gapT = 0; drive(); } }
      resHot.classList.toggle('is-live', C.S.pop != null);
      resHot.style.setProperty('--w', C.S.pop != null ? Math.max(0, 1 - C.S.popW / WINDOW).toFixed(3) : 0);
    });
    function note(t) { var li = document.createElement('li'); li.textContent = t; log.insertBefore(li, log.firstChild); while (log.children.length > 4) log.removeChild(log.lastChild); }
    function say() {
      var s = C.S;
      if (s.acc === 'off') return m('Off', 'Driving at ' + Math.round(s.drive) + '. Press ACC to switch cruise on.');
      if (s.acc === 'standby') return m('Standby', 'Cruise is on but not engaged. RES engages at the limit; SET engages at the current speed.');
      if (s.acc === 'cancel') return m('Cancelled', 'The set speed is kept, crossed out. RES resumes it.');
      if (s.pop != null) return m('New limit', 'The set speed followed it. RES within five seconds returns to ' + s.prev + '.', 'warn');
      if (s.limit == null) return m('No limit detected', 'The set speed stays at ' + s.set + '. The telltale hides until a limit is detected again.');
      if (s.set === s.limit) return m('Following the limit', 'Set speed ' + s.set + ', green telltale.', 'ok');
      return m('Your own speed', 'Set speed ' + s.set + ', white telltale. RES matches the limit, ' + s.limit + '.');
    }
    C.S.onTimeout = function () { note('No press in five seconds: kept ' + C.S.set); say(); };
    var labels = { standby: 'ACC: cruise on, standby', off: 'ACC: cruise off', engage: 'SET: engaged at the current speed', adjust: 'SET: set speed changed', 'engage-limit': 'RES: engaged at the limit',
      resume: 'RES: resumed the set speed', back: 'RES: back to the previous set speed', match: 'RES: set speed matches the limit', cancel: 'CANC: cancelled', gap: 'Following distance changed' };
    function press(k, scripted) {
      var r = null;
      if (k === 'acc') r = C.acc(); else if (k === 'setPlus') r = C.setStep(1); else if (k === 'setMinus') r = C.setStep(-1);
      else if (k === 'res') r = C.res(); else if (k === 'canc') r = C.canc(); else if (k === 'gapUp') r = C.gap(1); else if (k === 'gapDown') r = C.gap(-1);
      var b = root.querySelector('.csim-hot[data-k="' + k + '"]'); b.classList.add('is-press'); setTimeout(function () { b.classList.remove('is-press'); }, 240);
      if (r) { note(labels[r] + (r === 'adjust' ? ', ' + C.S.set : '')); if (!scripted) cruising = true; }
      say(); run.loop();
    }
    function drive() {
      var v = road[ri++ % road.length];
      if (v == null) { var r0 = C.newLimit(null); note('No limit detected: set speed kept'); say(); return; }
      C.sign(v, function () {
        var r = C.newLimit(v);
        note(r === 'follow' ? 'New limit ' + v + ': set speed followed' : r === 'match-quiet' ? 'New limit ' + v + ': already matched, no message' : 'New limit ' + v);
        say();
      });
    }
    [].forEach.call(root.querySelectorAll('.csim-hot'), function (b) { b.addEventListener('click', function () { if (play.textContent !== 'Play the happy path') { tl.clear(); play.textContent = 'Play the happy path'; } press(b.dataset.k); }); });
    function reset() {
      tl.clear(); ri = 0; gapT = 0; cruising = false; log.innerHTML = '';
      var s = C.S; s.v = 80; s.drive = 80; s.limit = 70; s.acc = 'off'; s.set = null; s.prev = null; s.struck = null; s.pop = null; s.rs = null; s.gaps = 3; C.draw();
      m('Off', 'Driving at 80 in a 70 zone. Press ACC to switch cruise on, or play the happy path.');
    }
    play.addEventListener('click', function () {
      reset(); cruising = false; play.textContent = 'Playing';
      tl.at(800, function () { press('acc', 1); });
      tl.at(2200, function () { press('res', 1); });
      tl.at(3600, function () { C.sign(50, function () { C.newLimit(50); note('New limit 50: set speed followed'); say(); }); });
      tl.at(12000, function () { C.sign(30, function () { C.newLimit(30); note('New limit 30: set speed followed'); say(); tl.at(1800, function () { press('res', 1); }); }); });
      tl.at(19000, function () { press('res', 1); });
      tl.at(23000, function () { play.textContent = 'Play the happy path'; ri = 2; gapT = 0; cruising = true; m('Your turn', 'The road keeps going with new limits. Try SET, CANC, RES and the distance buttons.'); });
      run.loop();
    });
    reset();
  }


  /* ---------------------------------------------------------------- locked document */
  function b64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function locked(fig) {
    var form = fig.querySelector('form'), input = fig.querySelector('input'), err = fig.querySelector('.lf-lock-err'), img = fig.querySelector('img');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!window.crypto || !crypto.subtle) { err.textContent = 'This browser cannot unlock it. Ask me for the file.'; return; }
      err.textContent = 'Unlocking…';
      var enc = new TextEncoder();
      Promise.all([fetch(fig.dataset.locked).then(function (r) { return r.arrayBuffer(); }),
        crypto.subtle.importKey('raw', enc.encode(input.value), 'PBKDF2', false, ['deriveKey'])])
        .then(function (r) {
          return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(fig.dataset.salt), iterations: 250000, hash: 'SHA-256' }, r[1], { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
            .then(function (key) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(fig.dataset.iv) }, key, r[0]); });
        })
        .then(function (buf) {
          var url = URL.createObjectURL(new Blob([buf], { type: fig.dataset.type || 'image/webp' }));
          var btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'zoom-img'; btn.dataset.zoomSrc = url; btn.dataset.zoomLight = '';
          btn.setAttribute('aria-label', 'View the Auto mode logic and flow full size');
          img.src = url; img.alt = 'The Auto mode logic and flow: cluster states connected by steering wheel presses, limit changes and timeouts'; img.width = 1831; img.height = 1085;
          img.parentNode.replaceChild(btn, img); btn.appendChild(img);
          fig.classList.add('is-open'); form.remove();
        })
        .catch(function () { err.textContent = 'That password did not work.'; input.select(); });
    });
  }

  function init() {
    [].forEach.call(document.querySelectorAll('[data-locked]'), locked);
    [].forEach.call(document.querySelectorAll('[data-clustersim]'), function (n) {
      var k = n.getAttribute('data-clustersim');
      if (k === 'intro') intro(n); else if (k === 'home') home(n); else if (k === 'tobe') tobe(n); else if (k === 'swc') swc(n);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
