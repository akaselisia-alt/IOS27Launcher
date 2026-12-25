/* Liquid-glass lock screen (reference: "true liquid glass" lock screen recording).
 * Black starry sky + procedural cumulus clouds drawn IN FRONT of a tall glass-outline clock (depth effect),
 * tiny ring-glass flashlight/camera buttons that bloom when tapped, glowing home bar.
 * Replaces the look of #ls; the unlock gestures, torch/camera actions and the lock editor are unchanged. */
(function () {
  'use strict';
  var ls = document.getElementById('ls'); if (!ls) return;
  document.body.classList.add('lg26');
  var CSS = '' +
    'html body #ls{background:#000}' +
    'html body #ls #lsWall{display:none}' +
    '#lgBack,#lgFront{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}' +
    '#lgBack{z-index:0}#lgFront{z-index:2;animation:lgDrift 46s ease-in-out infinite alternate}' +
    '@keyframes lgDrift{from{transform:translate3d(-6px,0,0)}to{transform:translate3d(8px,-3px,0)}}' +
    'html body #ls #lsTop{z-index:1;top:5.5%}' +
    'html body #ls #lsDate{margin:0 0 6px;font-size:15px;font-weight:700;letter-spacing:.2px;text-shadow:0 0 12px rgba(255,255,255,.35)}' +
    'html body #ls #lsTime{margin-top:2px!important}' +
    '#ls #lsTime[data-col=glass] .g{background:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,.04) 70%)!important;-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-stroke:1.5px rgba(255,255,255,.82)!important;filter:drop-shadow(0 0 9px rgba(255,255,255,.38)) drop-shadow(0 2px 1px rgba(255,255,255,.18))!important}' +
    '#ls #lsTime .cl{display:inline-flex;flex-direction:column;justify-content:center;gap:.2em;margin:0 .03em;vertical-align:middle;height:.82em}' +
    '#ls #lsTime .cl b{display:block;width:.14em;height:.075em;border-radius:50%;border:1.5px solid rgba(255,255,255,.82);background:rgba(255,255,255,.1);box-shadow:0 0 8px rgba(255,255,255,.4)}' +
    'html body #ls #lsW{z-index:3}' +
    'html body #ls #lsHint,html body #ls #lsLock{display:none!important}' +
    'html body #ls #lsBtns{z-index:3;bottom:46px;padding:0 40px}' +
    'html body #ls #lsBtns .gl{position:relative;width:46px;height:46px;overflow:visible;background:rgba(255,255,255,.07)!important;border:1.3px solid rgba(255,255,255,.6)!important;-webkit-backdrop-filter:blur(10px)!important;backdrop-filter:blur(10px)!important;box-shadow:inset 0 0 12px rgba(255,255,255,.14),0 0 0 rgba(255,255,255,0)!important;transition:transform .35s cubic-bezier(.34,1.56,.64,1),background .25s,box-shadow .3s}' +
    'html body #ls #lsBtns .gl svg{width:21px;height:21px;stroke-width:1.4;stroke:#fff;filter:drop-shadow(0 0 4px rgba(255,255,255,.5))}' +
    'html body #ls #lsBtns .gl.press{transform:scale(.86);background:rgba(255,255,255,.3)!important;box-shadow:inset 0 0 16px rgba(255,255,255,.4),0 0 26px 4px rgba(255,255,255,.5)!important}' +
    'html body #ls #lsBtns .gl.on{background:#fff!important;border-color:#fff!important;box-shadow:0 0 30px 9px rgba(255,255,255,.7),0 0 70px 18px rgba(255,255,255,.28)!important}' +
    'html body #ls #lsBtns .gl.on svg{stroke:#0b0b10;fill:#0b0b10;filter:none}' +
    '#ls #lsBtns .gl::after{content:"";position:absolute;inset:-20px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.95),rgba(255,255,255,.35) 55%,rgba(255,255,255,0));opacity:0;transform:scale(.4);pointer-events:none}' +
    '#ls #lsBtns .gl.bloom::after{animation:lgBloom .8s cubic-bezier(.2,.7,.2,1)}' +
    '@keyframes lgBloom{0%{opacity:1;transform:scale(.4)}100%{opacity:0;transform:scale(2.6)}}' +
    'html body #ls #lsBar{display:block;position:absolute;z-index:3;left:50%;bottom:9px;width:136px;height:5px;margin-left:-68px;border-radius:3px;background:#fff;box-shadow:0 0 10px rgba(255,255,255,.65),0 0 24px rgba(255,255,255,.3);transition:width .3s cubic-bezier(.34,1.56,.64,1),box-shadow .3s,margin-left .3s}' +
    'body.dragging #ls #lsBar{width:170px;margin-left:-85px;box-shadow:0 0 16px rgba(255,255,255,.95),0 0 40px rgba(255,255,255,.5)}' +
    '#ls.wake #lgFront{animation:lgRise 1s cubic-bezier(.2,.8,.25,1),lgDrift 46s ease-in-out 1s infinite alternate}' +
    '@keyframes lgRise{from{transform:translate3d(0,46px,0);opacity:.2}to{transform:none;opacity:1}}' +
    '#ls.wake #lsTop{animation:lgFade 1s ease-out}@keyframes lgFade{from{opacity:0;filter:blur(8px)}to{opacity:1}}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  var back = document.createElement('canvas'); back.id = 'lgBack';
  var front = document.createElement('canvas'); front.id = 'lgFront';
  ls.insertBefore(back, ls.firstChild); ls.appendChild(front);

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function cloud(ctx, x, y, r, tone) {
    // a lit puff: bright top-left, soft grey-blue shade bottom-right, soft rim so neighbouring puffs blend
    var g = ctx.createRadialGradient(x - r * .3, y - r * .38, r * .05, x, y, r);
    var a = Math.round(255 * tone), m = Math.round(a * .82), e = Math.round(a * .55);
    g.addColorStop(0, 'rgb(' + a + ',' + a + ',' + Math.min(255, a + 3) + ')');
    g.addColorStop(.5, 'rgb(' + m + ',' + m + ',' + Math.min(255, m + 6) + ')');
    g.addColorStop(.86, 'rgb(' + e + ',' + e + ',' + Math.min(255, e + 14) + ')');
    g.addColorStop(1, 'rgba(' + e + ',' + e + ',' + Math.min(255, e + 14) + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }
  var last = '';
  function build() {
    var W = ls.clientWidth, H = ls.clientHeight; if (!W || !H) return;
    var key = W + 'x' + H; if (key === last) return; last = key;
    var d = Math.min(2, window.devicePixelRatio || 1);
    [back, front].forEach(function (c) { c.width = Math.round(W * d); c.height = Math.round(H * d); });
    var b = back.getContext('2d'); b.scale(d, d); b.fillStyle = '#020204'; b.fillRect(0, 0, W, H);
    var r = rng(7);
    var vg = b.createRadialGradient(W * .5, H * .55, 20, W * .5, H * .55, H * .8); vg.addColorStop(0, 'rgba(40,40,60,.35)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = vg; b.fillRect(0, 0, W, H);
    for (var i = 0; i < 170; i++) { var sx = r() * W, sy = r() * H * .85, sr = r() * 1.1 + .25; b.fillStyle = 'rgba(255,255,255,' + (.25 + r() * .6) + ')'; b.beginPath(); b.arc(sx, sy, sr, 0, 6.2832); b.fill(); }
    // distant dim clouds behind the clock
    b.filter = 'blur(7px)';
    for (var j = 0; j < 26; j++) { cloud(b, W * (.1 + r() * .8), H * (.66 + r() * .08), 22 + r() * 30, .3); }
    var f = front.getContext('2d'); f.scale(d, d); f.clearRect(0, 0, W, H);
    // clusters: [centre x, top y, half width, rows]
    var cl = [[.80, .47, .20, 6], [.24, .72, .24, 4], [.5, .83, .62, 4]], pts = [];
    cl.forEach(function (c) {
      var cx = W * c[0], top = H * c[1], hw = W * c[2], rows = c[3], base = H * 1.02;
      for (var k = 0; k < rows * 26; k++) {
        var t = r(), y = top + (base - top) * Math.pow(t, .8) + (r() - .5) * 30;
        var span = hw * (.25 + .75 * Math.pow(Math.max(0, (y - top)) / (base - top + 1), .55));
        var x = cx + (r() * 2 - 1) * span, rad = 16 + r() * 34 * (.5 + .7 * Math.max(0, y - top) / (base - top));
        pts.push([x, y, rad]);
      }
    });
    f.filter = 'blur(1.8px)';
    pts.sort(function (p, q) { return p[1] - q[1]; });
    pts.forEach(function (p) { cloud(f, p[0], p[1], p[2], .62 + .38 * Math.min(1, Math.max(0, (p[1] - H * .4) / (H * .6)))); });
  }
  window.addEventListener('resize', function () { last = ''; build(); });
  new MutationObserver(function () { if (ls.classList.contains('show')) build(); }).observe(ls, { attributes: true, attributeFilter: ['class'] });
  build();

  // button feedback: press glow, then a bloom burst on release (the torch keeps its glow while on)
  ['lsTorch', 'lsCam'].forEach(function (id) {
    var el = document.getElementById(id); if (!el) return;
    el.addEventListener('pointerdown', function () { el.classList.add('press'); });
    function rel() { if (!el.classList.contains('press')) return; el.classList.remove('press'); el.classList.remove('bloom'); void el.offsetWidth; el.classList.add('bloom'); setTimeout(function () { el.classList.remove('bloom'); }, 850); try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} }
    el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', function () { el.classList.remove('press'); });
  });
})();
