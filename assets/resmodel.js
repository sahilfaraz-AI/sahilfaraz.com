/* Auto mode demo on the cluster render: activation from off, engagement, then a new limit.
   Follows the logic and flow: ACC on gives standby with a set speed of --, SET engages at the
   current speed, and in Auto mode the set speed follows a new limit, with RES as the way back
   for five seconds. Illustration only, not production logic. Mount: <div data-resmodel></div> */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'assets/';
  var VX = 1028, VY = 21, K = 629, SL = [-0.293, 0.3225], P = 0.42, L = 0.13;
  var GREEN = '#16EF0E', RED = '#F00A0A', GREY = '#9A9DA3';
  var WINDOW = 5;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function sign(parent, cx, cy, r, ring, fs, val) {
    var g = el('g', {}, parent);
    el('circle', { cx: cx, cy: cy, r: r - ring / 2, fill: '#fff', stroke: RED, 'stroke-width': ring }, g);
    var t = el('text', { x: cx, y: cy + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, fill: '#111' }, g);
    t.textContent = val || '70';
    return t;
  }
  var dl = function (y) { return VX + SL[0] * (y - VY); }, dr = function (y) { return VX + SL[1] * (y - VY); };

  function mount(root) {
    root.classList.add('rmod');
    root.innerHTML =
      '<div class="rmod-top"><p class="rmod-title"><span class="rmod-k">Auto mode, happy path</span>From cruise off to an 80&nbsp;km/h zone</p>' +
      '<div class="rmod-btns" role="group" aria-label="Steering wheel controls">' +
      '<button type="button" class="cop-btn rmod-acc">ACC</button><button type="button" class="cop-btn rmod-set" disabled>SET</button>' +
      '<button type="button" class="cop-btn cop-res rmod-res" disabled>RES</button><button type="button" class="cop-btn rmod-play">Play</button></div></div>' +
      '<div class="rmod-stage"></div>' +
      '<div class="rmod-foot"><ol class="rmod-steps" aria-hidden="true"><li data-st="off">Off</li><li data-st="standby">Standby</li><li data-st="on">Engaged</li><li data-st="window">New limit</li></ol>' +
      '<div class="rmod-win" aria-hidden="true"><span class="rmod-win-l">Message, 5&nbsp;s</span><span class="rmod-bar"><i></i></span></div>' +
      '<p class="rmod-msg" aria-live="polite"></p></div>';
    var stage = root.querySelector('.rmod-stage');
    var svg = el('svg', { viewBox: '0 0 2094 751', role: 'img', 'aria-label': 'Instrument cluster. The host car drives in the middle lane with three ACC gap bars ahead; speed limit signs pass on the right of the road. The speed panel shows the detected limit, the vehicle speed, the set speed and the telltale.' }, stage);
    var defs = el('defs', {}, svg);
    var lg = el('linearGradient', { id: 'rmFadeG', x1: 0, y1: 0, x2: 0, y2: 751, gradientUnits: 'userSpaceOnUse' }, defs);
    [[0, 0], [148, 0], [190, 1], [585, 1], [648, 0]].forEach(function (s) { el('stop', { offset: (s[0] / 751).toFixed(3), 'stop-color': '#fff', 'stop-opacity': s[1] }, lg); });
    var mask = el('mask', { id: 'rmFade', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 2094, height: 751 }, defs);
    el('rect', { x: 0, y: 0, width: 2094, height: 751, fill: 'url(#rmFadeG)' }, mask);
    var pg = el('linearGradient', { id: 'rmPopG', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': '#34373D' }, pg); el('stop', { offset: 1, 'stop-color': '#1C1F24' }, pg);
    var glow = el('filter', { id: 'rmGlow', x: '-20%', y: '-60%', width: '140%', height: '220%' }, defs);
    el('feGaussianBlur', { stdDeviation: 5, result: 'b' }, glow);
    var fm = el('feMerge', {}, glow); el('feMergeNode', { in: 'b' }, fm); el('feMergeNode', { in: 'SourceGraphic' }, fm);

    el('image', { href: BASE + 'icc/res-model-base.webp', width: 2094, height: 751 }, svg);
    var dashG = el('g', { mask: 'url(#rmFade)', fill: '#DCDFE4' }, svg);
    var dashes = [];
    for (var i = 0; i < 26; i++) dashes.push(el('polygon', { points: '0,0' }, dashG));

    // three ACC gap bars ahead of the host car
    var bars = el('g', { class: 'rmod-gap', filter: 'url(#rmGlow)' }, svg);
    [[268, 283], [293, 309], [318, 333]].forEach(function (b) {
      var y1 = b[0], y2 = b[1], w1 = dr(y1) - dl(y1), w2 = dr(y2) - dl(y2);
      el('polygon', { points: [dl(y1) + w1 * 0.15, y1, dr(y1) - w1 * 0.15, y1, dr(y2) - w2 * 0.15, y2, dl(y2) + w2 * 0.15, y2].map(function (v) { return v.toFixed(1); }).join(' ') }, bars);
    });

    // the 80 sign on the right of the road
    var road = el('g', { class: 'rmod-roadsign', opacity: 0 }, svg);
    var pole = el('rect', { fill: '#7D8189' }, road);
    var rsC = el('circle', { fill: '#fff', stroke: RED }, road);
    var rsT = el('text', { 'text-anchor': 'middle', 'font-weight': 600, fill: '#111' }, road); rsT.textContent = '80';

    // message in the popup area
    var pop = el('g', { class: 'rmod-pop' }, svg);
    el('rect', { x: 166, y: 346, width: 322, height: 218, rx: 30, fill: 'url(#rmPopG)', stroke: '#565A61', 'stroke-width': 2 }, pop);
    sign(pop, 327, 397, 30, 7, 28, '80');
    ['To Resume Previous', 'Set Speed', 'Press RES'].forEach(function (t, k) {
      el('text', { x: 327, y: 472 + k * 35, 'text-anchor': 'middle', 'font-size': 26, fill: '#F1F2F4' }, pop).textContent = t;
    });

    // speed panel
    var pan = el('g', { class: 'rmod-panel' }, svg);
    var limT = sign(pan, 1683, 232, 48, 11, 44);
    var spdT = el('text', { x: 1683, y: 412, 'text-anchor': 'middle', 'font-size': 172, 'font-weight': 500, fill: '#fff' }, pan);
    var tt = el('g', { transform: 'translate(1574 428)' }, pan);
    var ttRing = el('circle', { cx: 17, cy: 17, r: 14, fill: 'none', 'stroke-width': 5 }, tt);
    var ttDot = el('circle', { cx: 17, cy: 17, r: 7.5 }, tt);
    var ttStem = el('rect', { x: 14.5, y: 33, width: 5, height: 30, rx: 2.5 }, tt);
    var setT = el('text', { x: 1622, y: 488, 'font-size': 58, 'font-weight': 500, fill: GREEN }, pan);
    var kmh = el('text', { x: 1700, y: 488, 'font-size': 36, fill: '#8C8C8E' }, pan); kmh.textContent = 'km/h';

    var accB = root.querySelector('.rmod-acc'), setB = root.querySelector('.rmod-set'), resB = root.querySelector('.rmod-res'), playB = root.querySelector('.rmod-play');
    var bar = root.querySelector('.rmod-bar i'), msgEl = root.querySelector('.rmod-msg'), steps = root.querySelectorAll('.rmod-steps li');
    var S, raf = 0, last = 0, visible = true, timers = [];

    function msg(k, t, tone) { msgEl.innerHTML = '<b' + (tone ? ' class="is-' + tone + '"' : '') + '>' + k + '</b> ' + t; }
    function ttColor(c) { ttRing.setAttribute('stroke', c); ttDot.setAttribute('fill', c); ttStem.setAttribute('fill', c); }
    function hot(b, on) { b.classList.toggle('is-hot', !!on); }
    function flash(b) { b.classList.add('is-press'); setTimeout(function () { b.classList.remove('is-press'); }, 220); }
    function controls() {
      accB.disabled = S.mode !== 'off'; setB.disabled = S.mode !== 'standby'; resB.disabled = S.phase !== 'window';
      hot(accB, S.mode === 'off' && S.started); hot(setB, S.mode === 'standby'); hot(resB, S.phase === 'window');
    }
    function step(name) {
      var order = ['off', 'standby', 'on', 'window'], idx = order.indexOf(name);
      [].forEach.call(steps, function (li, k) { li.classList.toggle('is-now', k === idx); li.classList.toggle('is-done', k < idx); });
    }
    function draw() {
      limT.textContent = S.limit; spdT.textContent = Math.round(S.v);
      var engaged = S.mode === 'on';
      setT.textContent = S.mode === 'standby' ? '--' : (engaged ? S.set : '');
      setT.setAttribute('fill', engaged ? GREEN : '#F4F4F4');
      setT.style.display = S.mode === 'off' ? 'none' : '';
      tt.style.display = engaged ? '' : 'none';
      ttColor(S.set === S.limit ? GREEN : '#F4F4F4');
      bars.style.display = S.mode === 'off' ? 'none' : '';
      bars.setAttribute('fill', engaged ? GREEN : GREY);
      bars.setAttribute('opacity', engaged ? 0.95 : 0.55);
      pop.classList.toggle('is-on', S.phase === 'window');
      bar.style.transform = 'scaleX(' + (S.phase === 'window' ? Math.max(0, 1 - S.w / WINDOW) : 0).toFixed(3) + ')';
      // lane markings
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
      // roadside sign, in the same perspective as the lane markings
      if (S.sz > 0) {
        var yb = VY + K / S.sz, m = 0.1664 * (yb - VY), xb = VX + 1.12 * (yb - VY), r = 0.5 * m, hy = yb - 2.4 * m;
        pole.setAttribute('x', (xb - 0.04 * m).toFixed(1)); pole.setAttribute('y', hy.toFixed(1));
        pole.setAttribute('width', (0.08 * m).toFixed(1)); pole.setAttribute('height', (yb - hy).toFixed(1));
        rsC.setAttribute('cx', xb.toFixed(1)); rsC.setAttribute('cy', hy.toFixed(1)); rsC.setAttribute('r', (r * 0.9).toFixed(1)); rsC.setAttribute('stroke-width', (r * 0.2).toFixed(1));
        rsT.setAttribute('x', xb.toFixed(1)); rsT.setAttribute('y', (hy + r * 0.34).toFixed(1)); rsT.setAttribute('font-size', (r * 0.95).toFixed(1));
        var fin = Math.min(1, (4.3 - S.sz) / 0.5), fout = Math.min(1, (S.sz - 1.5) / 0.3);
        road.setAttribute('opacity', Math.max(0, Math.min(fin, fout)).toFixed(2));
      } else road.setAttribute('opacity', 0);
    }
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      S = { v: 70, set: 70, limit: 70, prev: 70, mode: 'off', phase: 'idle', w: 0, d: 0, sz: 0, done: false, started: false, t: 0 };
      playB.textContent = 'Play'; step('off');
      msg('Off', 'Driving at 70 in a 70 zone with cruise off. Press ACC, or Play to watch the happy path.');
      controls(); draw();
    }
    function pressAcc() {
      if (S.mode !== 'off') return;
      flash(accB); S.started = true; S.mode = 'standby'; step('standby');
      msg('ACC on', 'Cruise is in standby: the set speed shows --, and the gap bars appear. Press SET to engage.');
      controls();
    }
    function pressSet() {
      if (S.mode !== 'standby') return;
      flash(setB); S.mode = 'on'; S.set = Math.round(S.v); S.phase = 'cruise'; step('on');
      msg('Engaged', 'SET engages at the current speed, 70. The telltale is green: the set speed matches the limit.', 'ok');
      S.sz = 0; later(function () { if (S.phase === 'cruise') { S.sz = 4.3; S.phase = 'sign'; } }, reduce ? 1400 : 1000);
      controls();
    }
    function newLimit() {
      S.phase = 'window'; S.limit = 80; S.prev = S.set; S.set = 80; S.w = 0; S.sz = 0; step('window');
      msg('New limit', 'In Auto mode the set speed follows it to 80, and the message shows for five seconds. RES would go back to 70.', 'warn');
      controls();
    }
    function pressRes() {
      if (S.phase !== 'window') return;
      flash(resB); S.phase = 'back'; S.set = S.prev; S.end = S.t + 2;
      msg('RES pressed', 'Back to 70 within the five seconds. The telltale turns white: 70 is your own speed, not the limit.', 'ok');
      controls();
    }
    function finish(k, t) { S.done = true; S.phase = 'done'; playB.textContent = 'Replay'; msg(k, t, 'ok'); controls(); }
    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      S.t += dt;
      if (S.phase === 'sign') {
        S.sz -= (reduce ? 3 : 1.25) * dt * (S.v / 70);
        if (S.sz <= 1.5) newLimit();
      } else if (S.phase === 'window') {
        S.w += dt;
        if (S.w >= WINDOW) finish('Happy path', 'No press needed. The message times out, and the car cruises at 80, following the limit.');
      } else if (S.phase === 'back' && S.t >= S.end && Math.abs(S.v - S.set) < 0.4) {
        finish('Rejected', 'The car holds 70 in the 80 zone. One press on RES later follows the limit again.');
      }
      if (S.mode === 'on') {
        var diff = S.set - S.v, acc = diff > 0 ? 2.2 : 3.2;
        S.v = reduce ? S.set : S.v + Math.sign(diff) * Math.min(Math.abs(diff), acc * dt);
      }
      if (!reduce) S.d += (S.v / 70) * 1.05 * dt;
      draw();
      loop();
    }
    function loop() { if (!raf && visible) raf = requestAnimationFrame(tick); }
    function play() {
      reset(); S.started = true; playB.textContent = 'Playing'; controls();
      later(pressAcc, 1200);
      later(pressSet, 3000);
      last = 0; loop();
    }
    accB.addEventListener('click', function () { pressAcc(); loop(); });
    setB.addEventListener('click', function () { pressSet(); loop(); });
    resB.addEventListener('click', pressRes);
    playB.addEventListener('click', play);
    reset();
    if ('IntersectionObserver' in window) {
      var seen = false;
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) { last = 0; loop(); if (!seen && !reduce) { seen = true; setTimeout(play, 500); } }
      }, { threshold: 0.4 }).observe(root);
    } else loop();
  }
  function init() { [].forEach.call(document.querySelectorAll('[data-resmodel]'), mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
