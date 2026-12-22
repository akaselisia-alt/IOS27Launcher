/* Camera (iOS 26 layout): native viewfinder between the page's bars (CameraEngine.kt), glass controls drawn here.
 * Photo and Video modes, flash, front/back, zoom chips and pinch, tap to focus, last-capture thumbnail. */
(function () {
  'use strict';
  var GL = 'background:linear-gradient(155deg,rgba(255,255,255,.34),rgba(255,255,255,.08) 50%,rgba(255,255,255,.2));-webkit-backdrop-filter:blur(18px) saturate(1.8);backdrop-filter:blur(18px) saturate(1.8);box-shadow:inset 0 1.2px 0 rgba(255,255,255,.75),inset 0 0 0 .75px rgba(255,255,255,.22),inset 0 -1px 0 rgba(255,255,255,.2),0 6px 20px rgba(0,0,0,.35);';
  var CSS = '.cm{position:absolute;inset:0;background:#000;color:#fff;font:400 15px/1.2 -apple-system,BlinkMacSystemFont,"SF Pro Text","Inter",Roboto,sans-serif;overflow:hidden;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}' +
    '.cm *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}.cm svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.cm .xr{position:absolute;left:24px;right:24px;top:calc(env(safe-area-inset-top) + 64px);z-index:6;display:none;grid-template-columns:repeat(3,1fr);row-gap:22px;padding:24px 20px;border-radius:34px;background:rgba(30,30,32,.62);-webkit-backdrop-filter:blur(30px) saturate(1.6);backdrop-filter:blur(30px) saturate(1.6);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 10px 40px rgba(0,0,0,.4)}.cm.ex .xr{display:grid}.cm .lp{position:absolute;left:16px;top:calc(env(safe-area-inset-top) + 8px);height:40px;min-width:70px;padding:0 16px;border-radius:20px;display:grid;place-items:center;font-size:13px;font-weight:600;background:rgba(40,40,42,.72);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:inset 0 .8px 0 rgba(255,255,255,.3)}.cm .lp .vd{display:none;font-size:11px;letter-spacing:.3px}.cm.vid .lp .vd{display:block}.cm.vid .lp .ph{display:none}.cm .xi{display:flex;flex-direction:column;align-items:center;gap:7px}.cm .xi u{text-decoration:none;font-size:10px;font-weight:600;letter-spacing:.5px;color:rgba(255,255,255,.8)}.cm .xi .gb{width:50px;height:50px;border-radius:25px}.cm .xi .gb svg{width:24px;height:24px}.cm .pl{display:flex;align-items:center;gap:0;height:40px;border-radius:20px;padding:0 4px;margin-left:auto;background:rgba(40,40,42,.72);' + GL + '}.cm .pl .gb{width:38px;height:38px;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}.cm .pl .gb svg{width:19px;height:19px}.cm .rs{position:absolute;left:14px;right:14px;top:calc(env(safe-area-inset-top) + 66px);z-index:6;padding:12px 16px;border-radius:22px;display:none;grid-template-columns:auto 1fr 1fr 1fr;row-gap:12px;align-items:center;font-size:14px;' + GL + '}.cm .rs.on{display:grid}.cm .rs b{font-size:9px;letter-spacing:.8px;color:rgba(255,255,255,.6);font-weight:600}.cm .rs span{text-align:center;font-weight:600;padding:2px 0}.cm .rs span.on{color:#ffd60a}.cm .bar{position:absolute;left:0;right:0;top:0;height:calc(56px + env(safe-area-inset-top));padding:env(safe-area-inset-top) 16px 0;display:flex;align-items:center;justify-content:space-between}' +
    '.cm .gb{width:44px;height:44px;border-radius:22px;display:grid;place-items:center;' + GL + '}.cm .gb svg{width:22px;height:22px}.cm .gb:active{transform:scale(.92)}.cm .gb.y{color:#ffd60a}' +
    '.cm .vf{position:absolute;left:0;right:0;background:#111 radial-gradient(120% 80% at 50% 30%,#2a2f3a,#0a0b10)}' +
    '.cm .msg{position:absolute;left:30px;right:30px;text-align:center;color:#bbb;font-size:15px}.cm .msg .gb{width:auto;padding:0 24px;margin:16px auto 0;display:inline-grid;color:#fff;font-weight:600;font-size:17px}' +
    '.cm .zm{position:absolute;left:50%;transform:translateX(-50%);display:flex;gap:2px;padding:4px;border-radius:26px;' + GL + '}.cm .zm div{min-width:38px;height:38px;border-radius:19px;display:grid;place-items:center;font-size:13px;font-weight:600}.cm .zm div.on{background:rgba(255,255,255,.16);color:#ffd60a;box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}' +
    '.cm .md{position:relative;width:232px;border-radius:22px;overflow:hidden;height:44px;line-height:32px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);' + GL.replace('0 6px 20px rgba(0,0,0,.35)','0 0 0 0 #0000') + 'font-size:13.5px;font-weight:600;letter-spacing:.5px;color:rgba(255,255,255,.75)}.cm .mt{position:absolute;left:0;top:6px;display:flex;gap:24px;white-space:nowrap;transition:transform .4s cubic-bezier(.32,.72,0,1)}.cm .md span{padding:6px 2px;line-height:32px;transition:color .25s}.cm .chp{position:absolute;right:18px;display:none;padding:6px 14px;border-radius:18px;font-size:13px;font-weight:600;color:#ffd60a;' + GL + '}.cm .chp.on{display:block}.cm.pn .vf::after{content:"";position:absolute;left:10%;right:10%;top:50%;height:2px;background:rgba(255,255,255,.85);box-shadow:0 0 0 1px rgba(0,0,0,.25)}.cm .lv{width:44px;height:44px;border-radius:22px;display:grid;place-items:center;' + GL + '}.cm .lv.on{color:#ffd60a}.cm .md{touch-action:pan-y;transition:none}.cm .md i{display:contents}.cm .md span.on{color:#ffd60a;background:rgba(255,255,255,.16);border-radius:18px;padding:6px 14px;margin:0 -12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 0 0 .8px rgba(255,255,255,.25)}' +
    '.cm .row{position:absolute;left:0;right:0;display:flex;align-items:center;justify-content:center;padding:0 24px}.cm .r2{justify-content:space-between}.cm .r2 .gb{width:48px;height:48px;border-radius:24px}.cm .r2 .th{width:48px;height:48px;border-radius:24px}' +
    '.cm .th{width:56px;height:56px;border-radius:14px;overflow:hidden;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.35),0 4px 14px rgba(0,0,0,.4);background-size:cover;background-position:center}.cm .th:active{transform:scale(.94)}' +
    '.cm .sh{width:78px;height:78px;border-radius:39px;border:4px solid #fff;display:grid;place-items:center;transition:transform .18s cubic-bezier(.32,.72,0,1)}.cm .sh i{width:62px;height:62px;border-radius:31px;background:#fff;transition:all .25s cubic-bezier(.32,.72,0,1)}.cm .sh:active i{transform:scale(.88)}' +
    '.cm.vid .sh i{background:#ff3b30}.cm.rec .sh i{width:30px;height:30px;border-radius:8px}' +
    '.cm .tm{position:absolute;left:50%;transform:translateX(-50%);padding:4px 12px;border-radius:12px;background:#ff3b30;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;display:none}.cm.rec .tm{display:block}' +
    '.cm .fl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}.cm .fl.on{animation:cmf .3s ease-out}@keyframes cmf{0%{opacity:.85}100%{opacity:0}}' +
    '.cm .fm{position:absolute;top:calc(56px + env(safe-area-inset-top));left:16px;z-index:5;display:none;padding:5px;border-radius:24px;' + GL + '}.cm .fm.on{display:flex}.cm .fm div{padding:11px 16px;border-radius:19px;font-size:15px;font-weight:600}.cm .fm div.on{color:#ffd60a;background:rgba(255,255,255,.14)}';
  var IC = {
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    boltOff: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/><path d="M3 3l18 18" stroke-width="2.2"/></svg>',
    boltAuto: '<svg viewBox="0 0 24 24"><path d="M12 2L3 14h7l-1 8 9-12h-7z"/><text x="16.500" y="21" font-size="9" font-weight="700" fill="currentColor" stroke="none">A</text></svg>',
    flip: '<svg viewBox="0 0 24 24"><path d="M4 9V7a2 2 0 012-2h3M20 15v2a2 2 0 01-2 2h-3M17 2.500l3 2.500-3 2.500M7 21.500L4 19l3-2.500"/><circle cx="12" cy="12" r="3.600"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="1.600"/><circle cx="12" cy="6" r="1.600"/><circle cx="18" cy="6" r="1.600"/><circle cx="6" cy="12" r="1.600"/><circle cx="12" cy="12" r="1.600"/><circle cx="18" cy="12" r="1.600"/><circle cx="6" cy="18" r="1.600"/><circle cx="12" cy="18" r="1.600"/><circle cx="18" cy="18" r="1.600"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
    live: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.600"/><circle cx="12" cy="12" r="6" stroke-dasharray="1.600 2.200"/><circle cx="12" cy="12" r="9"/></svg>',
    timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500V9M9.500 2.500h5"/></svg>',
    aspect: '<svg viewBox="0 0 24 24"><rect x="4" y="3.500" width="16" height="17" rx="2.500"/><text x="7" y="15.500" font-size="7.500" font-weight="700" fill="currentColor" stroke="none">4:3</text></svg>',
    expo: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8M7 16.500h2"/></svg>',
    filt: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="5.500"/><circle cx="15.500" cy="9" r="5.500"/><circle cx="12.200" cy="15.500" r="5.500"/></svg>'
  };
  function build(w) {
    var A = window.Android, st = document.createElement('style'); st.textContent = CSS; w.appendChild(st);
    var topSp = w.querySelector('.top'); if (topSp) topSp.style.display = 'none';
    var el = document.createElement('div'); el.className = 'cm'; w.appendChild(el);
    el.innerHTML = '<div class="bar" id="bar"><div class="lp" id="lp"><span class="ph">E:0</span><span class="vd" id="hd">4K \u00B7 60 FPS</span></div><div class="pl"><div class="gb" id="fb"></div><div class="gb" id="cv">' + IC.dots + '</div></div><div class="gb" id="lv" style="display:none">' + IC.live + '</div><div class="tm" id="tm">0:00</div><div class="xr" id="xr"><div class="xi"><div class="gb" data-x="fl"></div><u>AUTO</u></div><div class="xi"><div class="gb" data-x="lv">' + IC.live + '</div><u>LIVE</u></div><div class="xi"><div class="gb" data-x="tm">' + IC.timer + '</div><u>TIMER</u></div><div class="xi"><div class="gb" data-x="ex">' + IC.expo + '</div><u>EXPOSURE</u></div><div class="xi"><div class="gb" data-x="ft">' + IC.filt + '</div><u>FILTERS</u></div><div class="xi"><div class="gb" data-x="as">' + IC.aspect + '</div><u>4:3</u></div></div></div><div class="vf" id="vf"></div>' +
      '<div class="zm" id="zm"></div><div class="chp" id="chp"></div><div class="rs" id="rs"><b>RESOLUTION</b><span></span><span class="on" data-r="HD">HD</span><span data-r="4K">4K</span><b>FRAME RATE</b><span data-f="24">24</span><span class="on" data-f="30">30</span><span data-f="60">60</span></div>' +
      '<div class="row" id="rw"><div class="sh" id="sh"><i></i></div></div>' +
      '<div class="row r2" id="r2"><div class="th" id="th"></div><div class="md" id="md"><div class="mt" id="mt"><span data-m="cine">CINEMATIC</span><span data-m="video">VIDEO</span><span data-m="photo" class="on">PHOTO</span><span data-m="port">PORTRAIT</span><span data-m="pano">PANO</span></div></div><div class="gb" id="fp">' + IC.flip + '</div></div>' +
      '<div class="fl" id="fl"></div>';
    function $(s) { return el.querySelector(s); }
    var S = { mode: 'photo', flash: 'off', zoom: 1, min: 1, max: 1, perm: !A || A.camPerms(), ready: !A, rec: false, t0: 0, tick: 0, front: false };
    function layout() {
      var W = el.clientWidth || 390, H = el.clientHeight || 844, safe = parseFloat(getComputedStyle(el).getPropertyValue('padding-top')) || 0;
      var sat = 0; try { var d = document.createElement('div'); d.style.cssText = 'position:absolute;padding-top:env(safe-area-inset-top)'; el.appendChild(d); sat = parseFloat(getComputedStyle(d).paddingTop) || 0; d.remove(); } catch (e) {}
      var top = sat + 56, vh = Math.round(W * 4 / 3); if (top + vh + 262 > H) vh = H - top - 262;
      var vf = $('#vf'); vf.style.top = top + 'px'; vf.style.height = vh + 'px';
      var y = top + vh;
      $('#zm').style.top = (y + 8) + 'px'; $('#chp').style.top = (y + 12) + 'px'; $('#rw').style.top = (y + 56) + 'px'; $('#rw').style.height = '78px'; $('#r2').style.top = (y + 150) + 'px'; $('#r2').style.height = '48px';
      $('#tm').style.top = 'calc(env(safe-area-inset-top) + 14px)';
      S.top = top; S.vh = vh;
    }
    function zoomChips() {
      var z = $('#zm'), a = [];
      if (S.min < 0.9) a.push(0.5); a.push(1); if (S.max >= 2) a.push(2); if (S.max >= 5) a.push(5);
      z.innerHTML = a.map(function (v) { var on = Math.abs(S.zoom - v) < 0.12; return '<div data-z="' + v + '" class="' + (on ? 'on' : '') + '">' + (on && Math.abs(S.zoom - v) < 0.01 ? (v < 1 ? '.5' : v) + '\u00D7' : (v < 1 ? '.5' : v)) + '</div>'; }).join('');
      Array.prototype.forEach.call(z.children, function (c) { c.onclick = function () { S.zoom = +c.dataset.z; if (A) A.camera('zoom', String(S.zoom), ''); zoomChips(); }; });
    }
    function msg(t, btn) {
      var vf = $('#vf'); vf.innerHTML = '<div class="msg" style="top:38%">' + t + (btn ? '<br><span class="gb" id="mb">' + btn + '</span>' : '') + '</div>';
      var b = vf.querySelector('#mb'); if (b) b.onclick = function () { A.requestCamPerms(); };
    }
    function start() {
      layout(); zoomChips();
      if (!A) { return; }
      if (!A.camPerms()) { S.perm = false; msg('Allow camera access to take photos and videos.', 'Allow Camera'); return; }
      S.perm = true; $('#vf').innerHTML = ''; A.camera('start', String(Math.round(S.top)), String(Math.round(S.vh)));
    }
    window.onCamPerms = function () { start(); };
    window.onCamera = function (o) {
      if (!o) return;
      if (o.e === 'ready') { S.min = o.min || 1; S.max = o.max || 1; S.front = !!o.front; S.zoom = 1; zoomChips(); A && A.camera('mode', isVid() ? 'video' : 'photo', ''); }
      else if (o.e === 'zoom') { S.zoom = o.v; zoomChips(); }
      else if (o.e === 'thumb') { $('#th').style.backgroundImage = 'url(' + o.data + ')'; try { localStorage.setItem('cam.last', o.data); } catch (e) {} }
      else if (o.e === 'shutter') { var f = $('#fl'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
      else if (o.e === 'rec') { S.rec = !!o.on; el.classList.toggle('rec', S.rec); if (S.rec) { S.t0 = Date.now(); clearInterval(S.tick); S.tick = setInterval(function () { var s = Math.floor((Date.now() - S.t0) / 1000); $('#tm').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; }, 250); $('#tm').textContent = '0:00'; } else clearInterval(S.tick); }
      else if (o.e === 'need-perm') { msg('Allow camera access to take photos and videos.', 'Allow Camera'); }
      else if (o.e === 'error') { msg('Camera unavailable.'); }
    };
    try { var lt = localStorage.getItem('cam.last'); if (lt) $('#th').style.backgroundImage = 'url(' + lt + ')'; } catch (e) {}
    var ORDER = ['cine', 'video', 'photo', 'port', 'pano'];
    function isVid() { return S.mode === 'cine' || S.mode === 'video'; }
    function setMode(m) {
      if (S.rec || ORDER.indexOf(m) < 0) return; S.mode = m;
      el.classList.toggle('vid', isVid()); el.classList.toggle('pn', m === 'pano');
      var spans = el.querySelectorAll('#md span'), on = null; Array.prototype.forEach.call(spans, function (x) { var is = x.dataset.m === m; x.classList.toggle('on', is); if (is) on = x; });
      var mt = $('#mt'), W = el.clientWidth || 390; if (on) mt.style.transform = 'translateX(' + Math.round($('#md').clientWidth / 2 - (on.offsetLeft + on.offsetWidth / 2)) + 'px)';
      var chp = $('#chp'); chp.textContent = m === 'port' ? 'f/1.4' : m === 'cine' ? '\u0192 2.8' : ''; chp.classList.toggle('on', m === 'port' || m === 'cine');
      A && A.camera('mode', isVid() ? 'video' : 'photo', '');
    }
    Array.prototype.forEach.call(el.querySelectorAll('#md span'), function (s) { s.onclick = function () { setMode(s.dataset.m); }; });
    (function () {
      var md = $('#md'), x0 = 0, on = false;
      function pick(m) { setMode(m); }
      function step(d) { pick(ORDER[Math.max(0, Math.min(ORDER.length - 1, ORDER.indexOf(S.mode) + d))]); }
      md.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; on = true; }, { passive: true });
      md.addEventListener('touchend', function (e) { if (!on) return; on = false; var dx = e.changedTouches[0].clientX - x0; if (dx < -30) step(1); else if (dx > 30) step(-1); });
      var vf = $('#vf'), sx = 0;
      el.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
      el.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx, y = e.changedTouches[0].clientY; if (Math.abs(dx) > 70 && y > S.top && y < S.top + S.vh) step(dx < 0 ? 1 : -1); });
    })();
    $('#sh').onclick = function () { if (!A) { window.onCamera({ e: 'shutter' }); return; } if (isVid()) A.camera('record', '', ''); else A.camera('shoot', '', ''); };
    $('#fp').onclick = function () { if (S.rec) return; A && A.camera('flip', '', ''); };
    $('#th').onclick = function () { A && A.camera('gallery', '', ''); };
    function flashIcon() { var ic = S.flash === 'off' ? IC.boltOff : S.flash === 'auto' ? IC.boltAuto : IC.bolt; $('#fb').innerHTML = ic; $('#xr [data-x=fl]').innerHTML = ic; Array.prototype.forEach.call([$('#fb'), $('#xr [data-x=fl]')], function (n) { n.classList.toggle('y', S.flash === 'on'); }); }
    function cycleFlash() { S.flash = S.flash === 'off' ? 'auto' : S.flash === 'auto' ? 'on' : 'off'; flashIcon(); A && A.camera('flash', S.flash, ''); }
    flashIcon();
    $('#fb').onclick = cycleFlash; $('#xr [data-x=fl]').onclick = cycleFlash;
    $('#lp').onclick = function () { if (el.classList.contains('vid')) { el.classList.remove('ex'); $('#rs').classList.toggle('on'); sync(); } else $('#xr [data-x=ex]').click(); };
    Array.prototype.forEach.call(el.querySelectorAll('#rs [data-r],#rs [data-f]'), function (n) { n.onclick = function () { Array.prototype.forEach.call(el.querySelectorAll('#rs span[' + (n.dataset.r ? 'data-r' : 'data-f') + ']'), function (x) { x.classList.toggle('on', x === n); }); var r = el.querySelector('#rs [data-r].on').dataset.r, fr = el.querySelector('#rs [data-f].on').dataset.f; $('#hd').textContent = r.replace('HD','HD') + ' \u00B7 ' + fr + ' FPS'; setTimeout(function () { $('#rs').classList.remove('on'); sync(); }, 250); }; });
    function sync() { setTimeout(function () { if (A) A.camera('hold', (el.classList.contains('ex') || $('#rs').classList.contains('on')) ? '1' : '0', ''); }, 0); }
    $('#cv').onclick = function () { $('#rs').classList.remove('on'); el.classList.toggle('ex'); sync(); };
    $('#vf').onclick = function () { if (el.classList.contains('ex')) { el.classList.remove('ex'); sync(); } };
    $('#xr [data-x=lv]').onclick = function () { this.classList.toggle('y'); };
    $('#xr [data-x=tm]').onclick = function () { this.classList.toggle('y'); };
    $('#xr [data-x=ft]').onclick = function () { this.classList.toggle('y'); };
    $('#xr [data-x=as]').onclick = function () { this.classList.toggle('y'); };
    $('#xr [data-x=ex]').onclick = function () { this.classList.toggle('y'); };
    $('#lv').onclick = function () { this.classList.toggle('on'); };
    setTimeout(function () { setMode('photo'); start(); }, 60);
    w._hold = function (on) { if (A) A.camera('hold', on ? '1' : '0', ''); };
    w._cleanup = function () { clearInterval(S.tick); if (A) A.camera('stop', '', ''); };
  }
  if (window.BuiltinUI && BuiltinUI.reg) BuiltinUI.reg('camera', build, 'Camera');
})();
