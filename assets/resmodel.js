/* Auto mode logic model: entering an 80 km/h zone from 70, and RES within five seconds returns to 70.
   Built on the cluster render with the traffic removed; the lane markings, speed panel and message are live.
   Illustration only, not production logic. Mount: <div data-resmodel></div> */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'assets/';
  var VX = 1028, VY = 21, K = 629, SL = [-0.293, 0.3225], P = 0.42, L = 0.13;
  var GREEN = '#16EF0E', RED = '#F00A0A';
  var WINDOW = 5, SIGN_AT = 1.6;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function sign(parent, cx, cy, r, ring, fs) {
    var g = el('g', {}, parent);
    el('circle', { cx: cx, cy: cy, r: r - ring / 2, fill: '#fff', stroke: RED, 'stroke-width': ring }, g);
    var t = el('text', { x: cx, y: cy + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, fill: '#111' }, g);
    t.textContent = '70';
    return t;
  }

  function mount(root) {
    root.classList.add('rmod');
    root.innerHTML =
      '<div class="rmod-top"><p class="rmod-title"><span class="rmod-k">Auto mode</span>Entering an 80&nbsp;km/h zone from 70</p>' +
      '<div class="rmod-btns"><button type="button" class="cop-btn cop-res rmod-res" disabled>RES</button><button type="button" class="cop-btn rmod-play">Play</button></div></div>' +
      '<div class="rmod-stage"></div>' +
      '<div class="rmod-foot"><div class="rmod-win" aria-hidden="true"><span class="rmod-win-l">Message, 5&nbsp;s</span><span class="rmod-bar"><i></i></span></div>' +
      '<p class="rmod-msg" aria-live="polite"></p></div>';
    var stage = root.querySelector('.rmod-stage');
    var svg = el('svg', { viewBox: '0 0 2094 751', role: 'img', 'aria-label': 'Instrument cluster. The host car drives in the middle lane; the speed panel on the right shows the speed limit sign, the vehicle speed, the set speed and the telltale.' }, stage);
    var defs = el('defs', {}, svg);
    var lg = el('linearGradient', { id: 'rmFadeG', x1: 0, y1: 0, x2: 0, y2: 1, gradientUnits: 'userSpaceOnUse' }, defs);
    lg.setAttribute('y2', 751);
    [[0, 0], [148, 0], [190, 1], [585, 1], [648, 0]].forEach(function (s) { el('stop', { offset: (s[0] / 751).toFixed(3), 'stop-color': '#fff', 'stop-opacity': s[1] }, lg); });
    var mask = el('mask', { id: 'rmFade', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 2094, height: 751 }, defs);
    el('rect', { x: 0, y: 0, width: 2094, height: 751, fill: 'url(#rmFadeG)' }, mask);
    var pg = el('linearGradient', { id: 'rmPopG', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': '#34373D' }, pg); el('stop', { offset: 1, 'stop-color': '#1C1F24' }, pg);

    el('image', { href: BASE + 'icc/res-model-base.webp', width: 2094, height: 751 }, svg);
    var dashG = el('g', { mask: 'url(#rmFade)', fill: '#DCDFE4' }, svg);
    var dashes = [];
    for (var i = 0; i < 26; i++) dashes.push(el('polygon', { points: '0,0' }, dashG));

    // message in the popup area
    var pop = el('g', { class: 'rmod-pop' }, svg);
    el('rect', { x: 166, y: 346, width: 322, height: 218, rx: 30, fill: 'url(#rmPopG)', stroke: '#565A61', 'stroke-width': 2 }, pop);
    var popSign = sign(pop, 327, 397, 30, 7, 28); popSign.textContent = '80';
    ['To Resume Previous', 'Set Speed', 'Press RES'].forEach(function (t, k) {
      var tx = el('text', { x: 327, y: 472 + k * 35, 'text-anchor': 'middle', 'font-size': 26, fill: '#F1F2F4' }, pop); tx.textContent = t;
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

    var resB = root.querySelector('.rmod-res'), playB = root.querySelector('.rmod-play');
    var bar = root.querySelector('.rmod-bar i'), msgEl = root.querySelector('.rmod-msg');
    var S, raf = 0, last = 0, visible = true;

    function msg(k, t, tone) { msgEl.innerHTML = '<b' + (tone ? ' class="is-' + tone + '"' : '') + '>' + k + '</b> ' + t; }
    function ttColor(c) { ttRing.setAttribute('stroke', c); ttDot.setAttribute('fill', c); ttStem.setAttribute('fill', c); }
    function draw() {
      limT.textContent = S.limit; spdT.textContent = Math.round(S.v); setT.textContent = S.set;
      ttColor(S.set === S.limit ? GREEN : '#F4F4F4');
      pop.classList.toggle('is-on', S.phase === 'window');
      bar.style.transform = 'scaleX(' + (S.phase === 'window' ? Math.max(0, 1 - S.w / WINDOW) : 0).toFixed(3) + ')';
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
    }
    function reset() {
      S = { t: 0, d: 0, v: 70, set: 70, limit: 70, prev: 70, phase: 'ready', w: 0, end: 0, done: false };
      resB.disabled = true; resB.classList.remove('is-hot'); playB.textContent = 'Play';
      msg('Ready', 'Cruising at 70 in a 70 zone. The limit goes up to 80 ahead.');
      draw();
    }
    function finish() {
      S.done = true; resB.disabled = true; resB.classList.remove('is-hot'); playB.textContent = 'Replay';
    }
    function step(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      if (S.phase !== 'ready' && !S.done) {
        S.t += dt;
        if (S.phase === 'cruise' && S.t >= SIGN_AT) {
          S.phase = 'window'; S.limit = 80; S.prev = S.set; S.set = 80; S.w = 0;
          resB.disabled = false; resB.classList.add('is-hot');
          msg('New limit', 'The set speed follows it to 80, and the message shows for five seconds. Press RES to go back.', 'warn');
        } else if (S.phase === 'window') {
          S.w += dt;
          if (S.w >= WINDOW) {
            S.phase = 'kept'; S.end = S.t + 2.5; resB.disabled = true; resB.classList.remove('is-hot');
            msg('No press', 'The car stays at 80. From here, RES works as in Adaptive Cruise.', '');
          }
        } else if ((S.phase === 'kept' || S.phase === 'back') && S.t >= S.end && Math.abs(S.v - S.set) < 0.4) finish();
        var diff = S.set - S.v, acc = diff > 0 ? 2.2 : 3.2;
        S.v = reduce ? S.set : S.v + Math.sign(diff) * Math.min(Math.abs(diff), acc * dt);
      }
      if (!reduce) S.d += (S.v / 70) * 1.05 * dt;
      draw();
      if (!S.done || !reduce) loop();
    }
    function loop() { if (!raf && visible) raf = requestAnimationFrame(step); }
    function play() {
      if (S.done || S.phase !== 'ready') reset();
      S.phase = 'cruise'; playB.textContent = 'Playing';
      msg('Cruising', 'At 70 in a 70 zone, set speed 70. The telltale is green: the set speed matches the limit.');
      last = 0; loop();
    }
    resB.addEventListener('click', function () {
      if (S.phase !== 'window') return;
      S.phase = 'back'; S.set = S.prev; S.end = S.t + 1.5;
      resB.disabled = true; resB.classList.remove('is-hot');
      msg('RES pressed', 'Back to 70 within the five seconds. The telltale turns white: 70 is your own speed, not the limit.', 'ok');
      if (reduce) { S.v = S.set; }
    });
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
