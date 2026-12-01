/* Auto mode, on the road: the limit goes up from 70 to 80 km/h.
   Adaptive Cruise holds 70 and traffic pulls out to pass; Auto mode follows the new limit, and RES takes it back.
   Illustration only, not production logic. Mount: <div data-copdemo></div> */
(function () {
  'use strict';
  var TT = '<svg viewBox="0 0 14 26" aria-hidden="true"><circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="7" r="3.3" fill="currentColor"/><rect x="6" y="13" width="2" height="12" rx="1" fill="currentColor"/></svg>';
  var SIM = 1.5, PPM = 7, CAR_X = 150, CAR_W = 120, CAR_H = 65, COP_W = 150, COP_H = 62, CAR_MID = CAR_X + CAR_W / 2, LANE_Y = 192 - CAR_H, SHOULDER_Y = 74 - CAR_H, COP_Y = 74 - COP_H;
  var BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'assets/';
  /* the other car: a generic silver hatchback, facing the same way as the host, so it never reads as a second host vehicle */
  var SEDAN = '<svg width="' + CAR_W + '" height="' + CAR_H + '" viewBox="0 0 120 65" aria-hidden="true">' +
    '<ellipse cx="60" cy="60" rx="54" ry="3.5" fill="rgba(0,0,0,.45)"/><g transform="translate(120 0) scale(-1 1)">' +
    '<path d="M6 50 L6 40 Q7 33 16 31 L36 28 L50 17 Q54 14 60 14 L84 14 Q91 14 96 19 L106 29 Q114 31 115 38 L115 50 Z" fill="#9AA6B2"/>' +
    '<path d="M53 19 Q56 17 60 17 L71 17 L71 29 L41 29 Z" fill="#20262C"/><path d="M75 17 L84 17 Q89 17 93 21 L101 29 L75 29 Z" fill="#20262C"/>' +
    '<rect x="6" y="40" width="109" height="4" fill="#7D8995"/><rect x="108" y="34" width="7" height="4" rx="1.5" fill="#D62E2E"/><rect x="6" y="34" width="5" height="4" rx="1.5" fill="#F4F3E8"/>' +
    '<circle cx="28" cy="51" r="10" fill="#111"/><circle cx="28" cy="51" r="4.5" fill="#6B737B"/><circle cx="93" cy="51" r="10" fill="#111"/><circle cx="93" cy="51" r="4.5" fill="#6B737B"/></g></svg>';
  var SIGN_AT = 70, END_AT = 190;

  function tpl(fixed) {
    var top = fixed
      ? '<div class="cop-top"><p class="cop-title"><span class="cop-k">' + (fixed === 'off' ? 'Today' : 'This project') + '</span>' + (fixed === 'off' ? 'Adaptive Cruise' : 'Intelligent Cruise Control, Auto mode') + '</p>' +
        '<div class="cop-btns">' + (fixed === 'auto' ? '<button type="button" class="cop-btn cop-res" disabled>RES</button>' : '<button type="button" class="cop-btn cop-res" disabled hidden>RES</button>') + '<button type="button" class="cop-btn cop-play">Play</button></div></div>'
      : '<div class="cop-top"><div class="cop-seg" role="group" aria-label="Cruise mode">' +
        '<button type="button" data-m="off" aria-pressed="false">Adaptive Cruise</button>' +
        '<button type="button" data-m="auto" aria-pressed="true">Intelligent Cruise, Auto</button></div>' +
        '<div class="cop-btns"><button type="button" class="cop-btn cop-res" disabled>RES</button><button type="button" class="cop-btn cop-play">Play</button></div></div>';
    return '' + top +
      '<div class="cop-scene"><svg viewBox="0 -40 800 250" role="img" aria-label="Side view of a two-lane road. A speed sign raises the limit from 70 to 80 km/h, with another car behind.">' +
      '<rect y="-40" width="800" height="250" fill="#0D0E09"/><rect y="-40" width="800" height="116" fill="#15170f"/>' +
      '<rect y="76" width="800" height="126" fill="#202219"/><rect y="76" width="800" height="3" fill="rgba(244,243,232,.35)"/><rect y="199" width="800" height="3" fill="rgba(244,243,232,.35)"/>' +
      '<line class="cop-lane" x1="0" y1="138" x2="800" y2="138"/>' +
      '<g class="cop-sign-g"><rect x="-2" y="20" width="4" height="56" fill="#8a8a80"/><circle r="19" cy="22" fill="#fff" stroke="#D62E2E" stroke-width="6"/><text y="29" text-anchor="middle" font-family="Cabinet Grotesk,Switzer,sans-serif" font-weight="800" font-size="19" fill="#111">80</text></g>' +
      '<g class="cop-traffic">' + SEDAN + '</g>' +
      '<g class="cop-car" transform="translate(' + CAR_X + ' ' + LANE_Y + ')"><image href="' + BASE + 'copdemo-jeep.webp" width="' + CAR_W + '" height="' + CAR_H + '"/></g>' +
      '</svg></div>' +
      '<div class="cop-row"><div class="cop-hud" aria-hidden="true">' +
      '<div class="cop-toast"><span class="cop-sign">80</span><span class="cop-pt">To resume previous<br>set speed, press RES</span></div>' +
      '<div class="cop-panel"><span class="cop-sign cop-lim">70</span><b class="cop-spd">70</b><span class="cop-set">' + TT + '<span class="cop-setv">70</span><small>km/h</small></span></div></div>' +
      '<p class="cop-say" aria-live="polite"></p></div>' +
      '<p class="cop-note">Illustration, not production graphics. Press Play, then try RES while the message is up.</p>';
  }

  function mount(root) {
    if (root.classList.contains('cop')) return;
    var fixed = root.getAttribute('data-copdemo'); fixed = (fixed === 'off' || fixed === 'auto') ? fixed : '';
    var pair = root.closest('.cop-pair');
    root.classList.add('cop'); if (fixed) root.classList.add('cop--fixed'); root.innerHTML = tpl(fixed);
    var q = function (s) { return root.querySelector(s); };
    var lane = q('.cop-lane'), sign = q('.cop-sign-g'), traffic = q('.cop-traffic');
    var toast = q('.cop-toast'), lim = q('.cop-lim'), spd = q('.cop-spd'), setv = q('.cop-setv'), say = q('.cop-say');
    var resB = q('.cop-res'), playB = q('.cop-play');
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var S, raf = 0, last = 0, TOP_Y = 136 - CAR_H;

    function msg(tag, text, cls) { say.className = 'cop-say' + (cls ? ' ' + cls : ''); say.innerHTML = '<span class="cop-tag">' + tag + '</span><span>' + text + '</span>'; }
    function reset() {
      cancelAnimationFrame(raf); raf = 0;
      S = { mode: root.dataset.mode || 'auto', t: 0, dist: 0, v: 70, tv: 70, limit: 70, set: 70, prev: 70, passed: false, until: 0, end: 0, running: false,
            td: -30, tvv: 70, ty: LANE_Y, pass: false, said: false };
      toast.classList.remove('on'); root.classList.remove('is-slow');
      resB.disabled = true; resB.classList.remove('is-hot'); playB.textContent = 'Play';
      msg('Ready', 'Cruising at 70 in a 70 zone. The limit goes up to 80 ahead.');
      draw();
    }
    function draw() {
      lane.style.strokeDashoffset = (S.dist * PPM % 48).toFixed(1);
      var sx = CAR_MID + (SIGN_AT - S.dist) * PPM;
      sign.setAttribute('transform', 'translate(' + sx.toFixed(1) + ' 0)');
      var tx = CAR_MID + (S.td - S.dist) * PPM - CAR_W / 2;
      traffic.setAttribute('transform', 'translate(' + tx.toFixed(1) + ' ' + S.ty.toFixed(1) + ')');
      lim.textContent = S.limit; spd.textContent = Math.round(S.v); setv.textContent = S.set;
    }
    function step(now) {
      var dt = Math.min(0.05, (now - last) / 1000) * SIM; last = now; S.t += dt;
      if (S.v < S.tv) S.v = Math.min(S.tv, S.v + 6 * dt); else if (S.v > S.tv) S.v = Math.max(S.tv, S.v - 6 * dt);
      S.dist += S.v / 3.6 * dt;
      /* the car behind drives the limit */
      if (S.td >= SIGN_AT - 6) S.tvv = S.pass ? 92 : 80;
      var tv = S.tvv;
      if (!S.pass && S.td > S.dist - 24 && S.tvv > S.v + 4) { tv = S.v; S.pass = true; }
      if (S.pass) { tv = S.tvv; if (S.ty > TOP_Y) S.ty = Math.max(TOP_Y, S.ty - 40 * dt); }
      else if (S.td > S.dist - 24) tv = Math.min(tv, S.v);
      S.td += tv / 3.6 * dt;
      if (S.pass && !S.said && S.mode === 'off') { S.said = true; msg('Traffic', 'The car behind speeds up to the new limit and pulls out to pass.'); }
      if (!S.passed && S.dist >= SIGN_AT) {
        S.passed = true; S.limit = 80;
        if (S.mode === 'auto') {
          S.prev = S.set; S.set = 80; S.tv = 80; S.until = S.t + 5 * SIM;
          toast.classList.add('on'); resB.disabled = false; resB.classList.add('is-hot');
          msg('Speed zone', 'Auto mode follows the new limit to 80. For five seconds, RES takes you back to 70.');
        } else msg('Speed zone', 'The camera reads 80, but Adaptive Cruise holds 70 until you press SET +.');
      }
      if (S.until && S.t >= S.until) { S.until = 0; toast.classList.remove('on'); resB.disabled = true; resB.classList.remove('is-hot'); if (S.set === 80) msg('Speed zone', 'Now cruising at 80, the new limit.'); }
      if (!S.end && !S.until && S.dist >= END_AT && (!S.pass || S.td > S.dist + 34)) {
        S.end = S.t + 0.6;
        if (S.set === 70 && S.mode === 'off') msg('Still at 70', 'In an 80 zone. Catching up means pressing SET + again and again.', 'bad');
        else if (S.set === 70) msg('Your call', 'Back at 70, because you chose it.', 'ok');
        else msg('With traffic', 'At 80, without a single button press.', 'ok');
      }
      draw();
      if ((S.end && S.t >= S.end) || !root.isConnected) { S.running = false; playB.textContent = 'Replay'; return; }
      raf = requestAnimationFrame(step);
    }
    function play() { reset(); S.running = true; playB.textContent = 'Replay'; last = performance.now(); raf = requestAnimationFrame(step); }

    root.dataset.mode = fixed || 'auto';
    root.addEventListener('cop-play', function () { play(); });
    root.querySelectorAll('[data-m]').forEach(function (b) {
      b.addEventListener('click', function () {
        root.dataset.mode = b.dataset.m;
        root.querySelectorAll('[data-m]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        play();
      });
    });
    resB.addEventListener('click', function () {
      if (!S.until) return;
      S.set = S.prev; S.tv = S.prev; S.until = 0; toast.classList.remove('on'); resB.disabled = true; resB.classList.remove('is-hot');
      msg('Your call', 'Back to 70. RES is there for when the new limit is wrong, or not what you want.');
    });
    playB.addEventListener('click', play);
    reset();
    if (!pair && !reduce && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(play, 500); } }, { threshold: 0.5 });
      io.observe(root);
    }
  }
  function pairUp(el) {
    if (el.dataset.copPaired) return; el.dataset.copPaired = '1';
    var roots = [].slice.call(el.querySelectorAll('.cop'));
    var go = function () { roots.forEach(function (r) { r.dispatchEvent(new Event('cop-play')); }); };
    el.querySelectorAll('[data-cop-replay]').forEach(function (b) { b.addEventListener('click', go); });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(go, 400); } }, { threshold: 0.45 });
      io.observe(el);
    }
  }
  window.initCopDemo = function (scope) { (scope || document).querySelectorAll('[data-copdemo]').forEach(mount); (scope || document).querySelectorAll('.cop-pair').forEach(pairUp); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { window.initCopDemo(); });
  else window.initCopDemo();
})();
