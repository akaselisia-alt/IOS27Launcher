/* Glass: liquid-glass component showcase (buttons, toggle, slider, bottom tabs, progressive blur, playground),
 * modelled on the Kyant0 "Backdrop Catalog" demo seen in the reference recording.
 * CSS reproduction: backdrop blur + tint + specular rim + spring press/drag. No real lens refraction. */
(function () {
  'use strict';
  var PLANE = '<svg viewBox="0 0 24 24"><path d="M21 15v-2l-8-5V3.500a1.500 1.500 0 00-3 0V8l-8 5v2l8-2.500V18l-2 1.500V21l3.500-1 3.500 1v-1.500L13 18v-5.500z"/></svg>';
  var CSS = '.gl{position:absolute;inset:0;overflow:hidden;color:#fff;font:400 15px/1.25 -apple-system,BlinkMacSystemFont,"SF Pro Text","Inter",Roboto,sans-serif;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none;touch-action:pan-y}' +
    '.gl *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}' +
    '.gl .bg{position:absolute;inset:0;background:#0a3a5a url(wall_orig.jpg) center/cover}' +
    '.gl .sc{position:absolute;inset:0;overflow-y:auto;padding:calc(env(safe-area-inset-top) + 18px) 20px 140px;-webkit-overflow-scrolling:touch}' +
    '.gl h1{font-size:34px;font-weight:700;margin:8px 0 18px;text-shadow:0 1px 8px rgba(0,0,0,.25)}' +
    '.gl h2{font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;opacity:.85;margin:26px 4px 10px;text-shadow:0 1px 6px rgba(0,0,0,.3)}' +
    '.gl .g{background:linear-gradient(155deg,rgba(255,255,255,.34),rgba(255,255,255,.08) 50%,rgba(255,255,255,.2));-webkit-backdrop-filter:blur(var(--b,14px)) saturate(1.8);backdrop-filter:blur(var(--b,14px)) saturate(1.8);box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),inset 0 1px 1px rgba(255,255,255,.6),0 6px 20px rgba(0,0,0,.18)}' +
    '.gl .btns{display:flex;flex-direction:column;align-items:flex-start;gap:14px}' +
    '.gl .lb{height:44px;padding:0 20px;border-radius:22px;display:inline-flex;align-items:center;gap:8px;font-weight:500;color:#fff;transition:transform .35s cubic-bezier(.34,1.56,.64,1);will-change:transform}' +
    '.gl .lb.t{background:rgba(255,255,255,.06)}.gl .lb.s{background-color:rgba(255,255,255,.28)}' +
    '.gl .lb.b{background:linear-gradient(rgba(10,132,255,.92),rgba(10,132,255,.8));box-shadow:inset 0 1px 1px rgba(255,255,255,.55),0 6px 16px rgba(10,132,255,.35)}' +
    '.gl .lb.o{background:linear-gradient(rgba(255,159,10,.95),rgba(255,149,0,.85));box-shadow:inset 0 1px 1px rgba(255,255,255,.55),0 6px 16px rgba(255,149,0,.35)}' +
    '.gl .lb.dn{transition:none}' +
    '.gl .tg{position:relative;width:64px;height:28px;border-radius:14px;background:rgba(120,120,128,.4);transition:background .25s}.gl .tg.on{background:#34c759}' +
    '.gl .tg i{position:absolute;left:2px;top:2px;width:40px;height:24px;border-radius:12px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);transform:translateX(var(--x,0px)) scale(var(--s,1));transition:transform .35s cubic-bezier(.34,1.56,.64,1),background .2s,box-shadow .2s}' +
    '.gl .tg.dn i{transition:none;background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(2px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.8),0 4px 12px rgba(0,0,0,.25)}' +
    '.gl .sl{position:relative;height:36px;width:100%}.gl .sl .tr{position:absolute;left:0;right:0;top:15px;height:6px;border-radius:3px;background:rgba(255,255,255,.3)}.gl .sl .fl{position:absolute;left:0;top:15px;height:6px;border-radius:3px;background:#0a84ff}' +
    '.gl .sl .th{position:absolute;top:2px;width:52px;height:32px;border-radius:16px;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.25);transition:transform .3s cubic-bezier(.34,1.56,.64,1)}' +
    '.gl .sl.dn .th{transform:scale(1.18,1.12);background:rgba(255,255,255,.5);-webkit-backdrop-filter:blur(2px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.8),0 4px 12px rgba(0,0,0,.25);transition:none}' +
    '.gl .tb{position:relative;height:62px;border-radius:31px;padding:4px;display:flex;margin-bottom:16px}' +
    '.gl .tb .tt{position:absolute;top:4px;bottom:4px;left:4px;border-radius:27px;background:rgba(255,255,255,.26);box-shadow:inset 0 0 0 1px rgba(255,255,255,.55),inset 0 1px 1px rgba(255,255,255,.7),0 4px 14px rgba(0,0,0,.18);transition:transform .45s cubic-bezier(.34,1.4,.64,1)}' +
    '.gl .tb.dn .tt{transition:none;transform-origin:center}' +
    '.gl .tb .ti{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:500;gap:1px;color:#fff;transition:color .2s}.gl .tb .ti svg{width:24px;height:24px;fill:currentColor}.gl .tb .ti.on{color:#0a84ff}' +
    '.gl .pb{position:relative;height:150px;border-radius:22px;overflow:hidden;background:url(wall_crystal.jpg) center/cover}.gl .pb p{position:absolute;left:0;right:0;bottom:0;height:100%;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);-webkit-mask-image:linear-gradient(transparent 20%,#000 90%);mask-image:linear-gradient(transparent 20%,#000 90%);display:grid;align-items:end;justify-items:center;padding-bottom:16px;font-weight:500}' +
    '.gl .pg{position:relative;height:210px;border-radius:26px;overflow:hidden;background:url(wall_orig.jpg) 30% 40%/260% auto}.gl .pg .gc{position:absolute;left:50%;top:50%;width:150px;height:110px;margin:-55px 0 0 -75px;--r:28px;border-radius:var(--r)}' +
    '.gl .pc{margin-top:12px;border-radius:24px;padding:14px 16px 6px;background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(22px) saturate(1.6);backdrop-filter:blur(22px) saturate(1.6);box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}.gl .pc label{display:block;font-size:13px;margin-bottom:2px}' +
    '.gl .nt{font-size:12px;opacity:.75;margin:22px 6px 0;line-height:1.4}';
  function drag(el, move, down, up) {
    var id = null;
    el.addEventListener('pointerdown', function (e) { id = e.pointerId; try { el.setPointerCapture(id); } catch (x) {} down && down(e); });
    el.addEventListener('pointermove', function (e) { if (e.pointerId === id) move(e); });
    function end(e) { if (e.pointerId !== id) return; id = null; up && up(e); }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  function button(cls, label) {
    var b = document.createElement('div'); b.className = 'lb g ' + cls; b.textContent = label;
    var sx = 0, sy = 0;
    drag(b, function (e) {
      var dx = e.clientX - sx, dy = e.clientY - sy, m = 44;
      b.style.transform = 'translate(' + (m * Math.tanh(dx / 120)) + 'px,' + (m * Math.tanh(dy / 120) * .6) + 'px) scale(1.09)';
    }, function (e) { sx = e.clientX; sy = e.clientY; b.classList.add('dn'); b.style.transform = 'scale(1.09)'; },
    function () { b.classList.remove('dn'); b.style.transform = ''; });
    return b;
  }
  function toggle() {
    var t = document.createElement('div'); t.className = 'tg'; t.innerHTML = '<i></i>';
    var on = false, sx = 0, moved = false, f = 0;
    function set(v) { on = v; f = v ? 1 : 0; t.classList.toggle('on', on); t.style.setProperty('--x', (f * 20) + 'px'); }
    set(false);
    drag(t, function (e) { var dx = e.clientX - sx; if (Math.abs(dx) > 3) moved = true; f = Math.max(0, Math.min(1, (on ? 1 : 0) + dx / 20)); t.style.setProperty('--x', (f * 20) + 'px'); t.classList.toggle('on', f > .5); },
      function (e) { sx = e.clientX; moved = false; t.classList.add('dn'); t.style.setProperty('--s', 1.3); },
      function () { t.classList.remove('dn'); t.style.setProperty('--s', 1); set(moved ? f >= .5 : !on); });
    return t;
  }
  function slider(init, onChange) {
    var s = document.createElement('div'); s.className = 'sl'; s.innerHTML = '<div class="tr"></div><div class="fl"></div><div class="th"></div>';
    var th = s.querySelector('.th'), fl = s.querySelector('.fl'), v = init;
    function paint() { var w = s.clientWidth - 52; th.style.left = (v * w) + 'px'; fl.style.width = (v * w + 26) + 'px'; }
    function at(e) { var r = s.getBoundingClientRect(); v = Math.max(0, Math.min(1, (e.clientX - r.left - 26) / (r.width - 52))); paint(); onChange && onChange(v); }
    drag(s, at, function (e) { s.classList.add('dn'); at(e); }, function () { s.classList.remove('dn'); });
    setTimeout(paint, 50); new ResizeObserver(paint).observe(s);
    return s;
  }
  function tabs(n) {
    var b = document.createElement('div'); b.className = 'tb g';
    var tt = document.createElement('div'); tt.className = 'tt'; b.appendChild(tt);
    var items = [];
    for (var i = 0; i < n; i++) { var it = document.createElement('div'); it.className = 'ti'; it.innerHTML = PLANE + 'Tab ' + (i + 1); b.appendChild(it); items.push(it); }
    var pos = 0, sel = 0, sx = 0, p0 = 0, moved = false;
    function cw() { return (b.clientWidth - 8) / n; }
    function paint(p, big) { tt.style.width = cw() + 'px'; tt.style.transform = 'translateX(' + (p * cw()) + 'px)' + (big ? ' scale(1.12,1.08)' : ''); items.forEach(function (x, i) { x.classList.toggle('on', i === Math.round(p)); }); }
    function go(i) { sel = i; pos = i; paint(i, false); }
    items.forEach(function (it, i) { it.onclick = function () { if (!moved) go(i); }; });
    drag(b, function (e) { var dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; pos = Math.max(0, Math.min(n - 1, p0 + dx / cw())); paint(pos, true); },
      function (e) { sx = e.clientX; p0 = pos; moved = false; b.classList.add('dn'); },
      function () { b.classList.remove('dn'); if (moved) go(Math.round(pos)); else paint(pos, false); });
    setTimeout(function () { go(0); }, 50);
    return b;
  }
  function build(w) {
    var st = document.createElement('style'); st.textContent = CSS; w.appendChild(st);
    var top = w.querySelector('.top'); if (top) top.style.display = 'none';
    var el = document.createElement('div'); el.className = 'gl'; w.appendChild(el);
    el.innerHTML = '<div class="bg"></div><div class="sc"><h1>Glass</h1></div>';
    var sc = el.querySelector('.sc');
    function sec(t) { var h = document.createElement('h2'); h.textContent = t; sc.appendChild(h); }
    sec('Buttons');
    var bt = document.createElement('div'); bt.className = 'btns'; sc.appendChild(bt);
    bt.appendChild(button('t', 'Transparent Liquid Button')); bt.appendChild(button('s', 'Surface Liquid Button')); bt.appendChild(button('b', 'Tinted Liquid Button')); bt.appendChild(button('o', 'Tinted Liquid Button'));
    sec('Toggle'); sc.appendChild(toggle());
    sec('Slider'); sc.appendChild(slider(.3));
    sec('Bottom tabs'); sc.appendChild(tabs(3)); sc.appendChild(tabs(4));
    sec('Progressive blur');
    var pb = document.createElement('div'); pb.className = 'pb'; pb.innerHTML = '<p>alpha-masked progressive blur</p>'; sc.appendChild(pb);
    sec('Glass playground');
    var pg = document.createElement('div'); pg.className = 'pg'; pg.innerHTML = '<div class="gc g"></div>'; sc.appendChild(pg);
    var gc = pg.firstChild, pc = document.createElement('div'); pc.className = 'pc'; sc.appendChild(pc);
    function row(label, init, fn) { var l = document.createElement('label'); l.textContent = label; pc.appendChild(l); pc.appendChild(slider(init, fn)); }
    row('Corner radius', .5, function (v) { gc.style.setProperty('--r', (v * 55) + 'px'); });
    row('Blur radius', .25, function (v) { gc.style.setProperty('--b', (v * 40) + 'px'); });
    var nt = document.createElement('p'); nt.className = 'nt'; nt.textContent = 'A CSS reproduction of liquid glass (blur, tint, specular rim, spring motion). The real lens refraction and chromatic aberration are not drawn.'; sc.appendChild(nt);
  }
  if (window.BuiltinUI && BuiltinUI.reg) BuiltinUI.reg('glass', build, 'Glass');
})();
