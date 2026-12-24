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

  CSS += '.gl .nv{position:absolute;left:14px;right:14px;bottom:calc(env(safe-area-inset-bottom) + 12px);z-index:5;margin:0}.gl .nv .ti{font-size:10px}' +
    '.gl .pgv{position:absolute;inset:0;display:none}.gl .pgv.on{display:block}' +
    '.gl .sg{margin-bottom:6px}.gl .sg .ti{flex-direction:row;font-size:13px;white-space:nowrap}.gl .sg{height:44px;border-radius:22px}.gl .sg .tt{border-radius:18px}' +
    '.gl .hs{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:6px;padding:0 calc(50% - 50px);height:44px;align-items:center;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,transparent,#000 25%,#000 75%,transparent);mask-image:linear-gradient(90deg,transparent,#000 25%,#000 75%,transparent)}.gl .hs::-webkit-scrollbar{display:none}.gl .hs b{flex:none;width:100px;text-align:center;scroll-snap-align:center;font-size:12px;font-weight:600;letter-spacing:.06em;opacity:.6}' +
    '.gl .rl{position:relative;height:54px;border-radius:18px;overflow:hidden}.gl .rl .rs{position:absolute;inset:0;overflow-x:auto;scrollbar-width:none}.gl .rl .rs::-webkit-scrollbar{display:none}.gl .rl .rs div{height:100%;width:1400px;margin:0 50%;background:repeating-linear-gradient(90deg,rgba(255,255,255,.75) 0 1.5px,transparent 1.5px 10px);-webkit-mask-image:linear-gradient(transparent 40%,#000 41%);}.gl .rl .ix{position:absolute;left:50%;top:6px;bottom:6px;width:2px;background:#ff9f0a;border-radius:1px}.gl .rl .vl{position:absolute;left:0;right:0;top:3px;text-align:center;font-size:12px;font-weight:600}' +
    '.gl .row{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-radius:22px;margin-bottom:10px;font-weight:500}.gl .row small{display:block;font-weight:400;opacity:.7;font-size:12px;margin-top:2px}.gl .row.c{cursor:pointer}' +
    '.gl .rg{position:relative;height:36px}.gl .rg .tr{position:absolute;left:0;right:0;top:15px;height:6px;border-radius:3px;background:rgba(255,255,255,.3)}.gl .rg .fl{position:absolute;top:15px;height:6px;border-radius:3px;background:#0a84ff}.gl .rg .th{position:absolute;top:4px;width:44px;height:28px;border-radius:14px;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.25)}' +
    '.gl .st{display:flex;align-items:center;gap:6px;height:44px;border-radius:22px;padding:0 6px;font-weight:500}.gl .st i{font-style:normal;width:36px;height:36px;border-radius:18px;display:grid;place-items:center;font-size:20px;background:rgba(255,255,255,.18)}.gl .st i:active{transform:scale(.9)}.gl .st span{min-width:30px;text-align:center}' +
    '.gl .pr{height:8px;border-radius:4px;background:rgba(255,255,255,.25);overflow:hidden}.gl .pr i{display:block;height:100%;width:0;background:linear-gradient(90deg,#0a84ff,#64d2ff);border-radius:4px;transition:width .5s cubic-bezier(.3,.8,.3,1)}' +
    '.gl .mn{position:absolute;right:20px;z-index:8;min-width:170px;border-radius:20px;padding:6px;transform-origin:top right;animation:glp .3s cubic-bezier(.34,1.4,.64,1)}.gl .mn div{padding:11px 14px;border-radius:14px}.gl .mn div:active{background:rgba(255,255,255,.22)}@keyframes glp{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}' +
    '.gl .ov{position:absolute;inset:0;z-index:20;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;animation:glf .25s}@keyframes glf{from{opacity:0}to{opacity:1}}.gl .ov.sh{align-items:flex-end}' +
    '.gl .al{width:270px;border-radius:26px;text-align:center;overflow:hidden;background:rgba(40,40,44,.72);-webkit-backdrop-filter:blur(30px) saturate(1.8);backdrop-filter:blur(30px) saturate(1.8);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18);animation:glp .35s cubic-bezier(.34,1.4,.64,1)}.gl .al h3{font-size:17px;padding:20px 16px 4px}.gl .al p{font-size:13px;opacity:.8;padding:0 18px 16px}.gl .al button{display:block;width:100%;padding:13px;font-size:17px;color:#0a84ff;background:none;border:0;border-top:1px solid rgba(255,255,255,.14)}.gl .al button.d{color:#ff453a}' +
    '.gl .bs{width:100%;border-radius:28px 28px 0 0;padding:10px 16px calc(env(safe-area-inset-bottom) + 20px);background:rgba(34,34,38,.78);-webkit-backdrop-filter:blur(30px) saturate(1.8);backdrop-filter:blur(30px) saturate(1.8);animation:gls .4s cubic-bezier(.3,.9,.3,1)}@keyframes gls{from{transform:translateY(100%)}to{transform:none}}.gl .bs .gr{width:36px;height:5px;border-radius:3px;background:rgba(255,255,255,.4);margin:0 auto 12px}.gl .bs h3{text-align:center;margin-bottom:8px}.gl .bs div.i{padding:14px 6px;border-top:1px solid rgba(255,255,255,.12)}' +
    '.gl .sf{display:flex;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:22px}.gl .sf input{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit}.gl .sf input::placeholder{color:rgba(255,255,255,.7)}.gl .em{text-align:center;margin-top:90px;opacity:.85}.gl .em b{display:block;font-size:20px;margin:6px 0}' +
    '.gl .chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -20px;padding:4px 20px}.gl .chips::-webkit-scrollbar{display:none}.gl .chips span{flex:none;padding:9px 16px;border-radius:20px;font-weight:500;opacity:.85}.gl .chips span.on{opacity:1;background:rgba(255,255,255,.28);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}' +
    '.gl .stage{position:relative;height:calc(100% - 210px);min-height:300px;margin-top:6px}.gl .wd{position:absolute;touch-action:none}.gl .wd.panel{width:150px;height:130px;border-radius:30px;padding:14px;display:flex;flex-direction:column;justify-content:flex-end}.gl .wd.panel small{opacity:.7}' +
    '.gl .wd.drop{width:96px;height:96px;border-radius:50%;-webkit-backdrop-filter:blur(.5px) saturate(2) contrast(1.15) brightness(1.1);backdrop-filter:blur(.5px) saturate(2) contrast(1.15) brightness(1.1);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7),inset 0 0 22px rgba(255,255,255,.35),inset 6px 8px 14px rgba(120,200,255,.35),inset -6px -8px 14px rgba(255,150,200,.3),0 10px 24px rgba(0,0,0,.3)}.gl .wd.drop.big{width:150px;height:150px}.gl .wd.drop.pill{width:150px;height:70px;border-radius:35px}' +
    '.gl .wd.wide{width:260px}.gl .ct{margin:6px 0 0;padding:12px;border-radius:24px}.gl .ct.pad{margin-bottom:0}.gl .pf{display:flex;flex-direction:column;align-items:center;padding:22px;border-radius:28px;margin-bottom:12px;text-align:center}.gl .av{width:64px;height:64px;border-radius:32px;display:grid;place-items:center;font-size:22px;font-weight:600;margin-bottom:8px;background:rgba(255,255,255,.2)}.gl .sts{display:flex;gap:10px;margin-bottom:12px}.gl .sts div{flex:1;text-align:center;padding:14px 4px;border-radius:20px}.gl .sts b{display:block;font-size:22px}';
  var ICON = {
    home: '<svg viewBox="0 0 24 24"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M10.500 3a7.500 7.500 0 015.900 12.100l4.300 4.300-1.400 1.400-4.300-4.300A7.500 7.500 0 1110.500 3zm0 2a5.500 5.500 0 100 11 5.500 5.500 0 000-11z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 6h10a5 5 0 014.800 6.400l-1 3.600a3 3 0 01-5 1.300L15 16h-6l-.8 1.300a3 3 0 01-5-1.300l-1-3.600A5 5 0 017 6zm0 3v1.500H5.500V12H7v1.500h1.500V12H10v-1.500H8.500V9zm9 .5a1 1 0 100 2 1 1 0 000-2zm2 2a1 1 0 100 2 1 1 0 000-2z"/></svg>',
    prof: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 4a3.500 3.500 0 110 7 3.500 3.500 0 010-7zm0 14a8 8 0 01-6-2.700C6.300 15.700 9 15 12 15s5.700.7 6 2.300A8 8 0 0112 20z"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M12 8.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM19.400 13a7.500 7.500 0 000-2l2.100-1.600-2-3.500-2.500 1a7.500 7.500 0 00-1.700-1L15 3h-4l-.4 2.900a7.500 7.500 0 00-1.700 1l-2.500-1-2 3.500L6.600 11a7.500 7.500 0 000 2l-2.100 1.600 2 3.500 2.500-1c.5.400 1.100.7 1.700 1L11 21h4l.4-2.900c.6-.3 1.200-.6 1.700-1l2.500 1 2-3.500z"/></svg>'
  };
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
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
  function tabs(n, labels, icons, cb) {
    var b = document.createElement('div'); b.className = 'tb g';
    var tt = document.createElement('div'); tt.className = 'tt'; b.appendChild(tt);
    var items = [];
    for (var i = 0; i < n; i++) { var it = document.createElement('div'); it.className = 'ti'; it.innerHTML = (icons ? icons[i] : (labels ? '' : PLANE)) + (labels ? labels[i] : 'Tab ' + (i + 1)); b.appendChild(it); items.push(it); }
    var pos = 0, sel = 0, sx = 0, p0 = 0, moved = false;
    function cw() { return (b.clientWidth - 8) / n; }
    function paint(p, big) { tt.style.width = cw() + 'px'; tt.style.transform = 'translateX(' + (p * cw()) + 'px)' + (big ? ' scale(1.12,1.08)' : ''); items.forEach(function (x, i) { x.classList.toggle('on', i === Math.round(p)); }); }
    function go(i) { var ch = i !== sel; sel = i; pos = i; paint(i, false); if (ch && cb) cb(i); }
    items.forEach(function (it, i) { it.onclick = function () { if (!moved) go(i); }; });
    drag(b, function (e) { var dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; pos = Math.max(0, Math.min(n - 1, p0 + dx / cw())); paint(pos, true); },
      function (e) { sx = e.clientX; p0 = pos; moved = false; b.classList.add('dn'); },
      function () { b.classList.remove('dn'); if (moved) go(Math.round(pos)); else paint(pos, false); });
    setTimeout(function () { paint(0, false); }, 50);
    b.go = go;
    return b;
  }
  function range(lo, hi, fmt) {
    var r = el('div', 'rg', '<div class="tr"></div><div class="fl"></div><div class="th"></div><div class="th"></div>'), ths = r.querySelectorAll('.th'), fl = r.querySelector('.fl'), v = [lo, hi], lab = el('span', '', '');
    function paint() { var w = r.clientWidth - 44; ths[0].style.left = v[0] * w + 'px'; ths[1].style.left = v[1] * w + 'px'; fl.style.left = (v[0] * w + 22) + 'px'; fl.style.width = ((v[1] - v[0]) * w) + 'px'; lab.textContent = fmt(v[0], v[1]); }
    var k = 0;
    drag(r, function (e) { var b = r.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - b.left - 22) / (b.width - 44))); if (k === 0) v[0] = Math.min(x, v[1] - .05); else v[1] = Math.max(x, v[0] + .05); paint(); },
      function (e) { var b = r.getBoundingClientRect(), x = (e.clientX - b.left - 22) / (b.width - 44); k = Math.abs(x - v[0]) < Math.abs(x - v[1]) ? 0 : 1; ths[k].style.transform = 'scale(1.15)'; },
      function () { ths[0].style.transform = ths[1].style.transform = ''; });
    setTimeout(paint, 50); new ResizeObserver(paint).observe(r); r.lab = lab; return r;
  }
  function stepper() { var s = el('div', 'st g', '<i>\u2212</i><span>2</span><i>+</i>'), n = 2, sp = s.querySelector('span'), b = s.querySelectorAll('i'); b[0].onclick = function () { n = Math.max(0, n - 1); sp.textContent = n; }; b[1].onclick = function () { n++; sp.textContent = n; }; return s; }
  function progress() { var w = el('div', '', '<div class="pr"><i></i></div>'), f = w.querySelector('i'), n = 0.15; f.style.width = '15%'; var b = el('div', 'lb g s', 'Advance'); b.style.marginTop = '12px'; b.onclick = function () { n = n >= 1 ? 0 : Math.min(1, n + .2); f.style.width = (n * 100) + '%'; }; w.appendChild(b); return w; }
  function selector(items) { var h = el('div', 'hs g'); h.style.borderRadius = '22px'; items.forEach(function (t) { h.appendChild(el('b', '', t)); }); function hl() { var c = h.getBoundingClientRect(), mid = c.left + c.width / 2; Array.prototype.forEach.call(h.children, function (b) { var r = b.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); b.style.opacity = d < 50 ? 1 : .5; }); } h.addEventListener('scroll', hl); setTimeout(function () { h.scrollLeft = 60; hl(); }, 60); return h; }
  function ruler() { var r = el('div', 'rl g', '<div class="rs"><div></div></div><div class="ix"></div><div class="vl">0mm</div>'), sc = r.querySelector('.rs'), vl = r.querySelector('.vl'); sc.addEventListener('scroll', function () { vl.textContent = Math.round(sc.scrollLeft / 10) + 'mm'; }); return r; }
  function build(w) {
    var st = document.createElement('style'); st.textContent = CSS; w.appendChild(st);
    var top = w.querySelector('.top'); if (top) top.style.display = 'none';
    var root = el('div', 'gl'); w.appendChild(root);
    root.appendChild(el('div', 'bg'));
    var pages = [];
    function page(title, sub) { var p = el('div', 'pgv'), sc = el('div', 'sc', '<h1>' + title + '</h1>'); if (sub) sc.appendChild(el('div', 'nt', sub)); p.appendChild(sc); root.appendChild(p); pages.push(p); return sc; }
    function sec(sc, t) { sc.appendChild(el('h2', '', t)); }
    function note(sc, t) { sc.appendChild(el('p', 'nt', t)); }
    function row(sc, title, sub, right) { var r = el('div', 'row g', '<div>' + title + (sub ? '<small>' + sub + '</small>' : '') + '</div>'); if (right) r.appendChild(right); sc.appendChild(r); return r; }
    function overlay(kind, inner) { var o = el('div', 'ov' + (kind ? ' ' + kind : '')); o.appendChild(inner); o.addEventListener('pointerdown', function (e) { if (e.target === o) o.remove(); }); root.appendChild(o); return o; }
    function alertBox(title, msg, btns) { var a = el('div', 'al', '<h3>' + title + '</h3><p>' + msg + '</p>'), o; btns.forEach(function (b) { var x = el('button', b[1] ? 'd' : '', b[0]); x.onclick = function () { o.remove(); }; a.appendChild(x); }); o = overlay('', a); }

    /* ---- Browse ---- */
    var b = page('Browse', 'Prismal components');
    sec(b, 'Segmented control'); var sg = tabs(5, ['Quartz', 'Proton', 'Atom', 'Molecule', 'Matter']); sg.classList.add('sg'); b.appendChild(sg); note(b, 'Tap a segment or drag the droplet between segments.');
    sec(b, 'Horizontal selector'); b.appendChild(selector(['TIME-LAPSE', 'HYPERLAPSE', 'PRO', 'SLO-MO', 'VIDEO', 'PHOTO', 'PORTRAIT']));
    sec(b, 'Ruler'); b.appendChild(ruler()); note(b, 'Swipe the ticks \u2014 the droplet value snaps as you scroll.');
    sec(b, 'Buttons'); var br = el('div', 'ct g'); br.style.display = 'flex'; br.style.gap = '10px'; var b1 = button('s', 'Default'), b2 = button('o', 'Tinted'); b2.style.background = 'linear-gradient(rgba(214,176,40,.95),rgba(170,140,20,.85))'; b1.style.flex = b2.style.flex = '1'; b1.style.justifyContent = b2.style.justifyContent = 'center'; br.appendChild(b1); br.appendChild(b2); b.appendChild(br);
    sec(b, 'Notifications'); row(b, 'Allow Notifications', 'Mirror iOS Settings toggle placement', toggle());
    sec(b, 'Level'); var lc = el('div', 'ct g'); lc.appendChild(el('div', '', 'Level')); lc.appendChild(slider(.6)); b.appendChild(lc);
    sec(b, 'Price range'); var pc = el('div', 'ct g'), rg = range(.15, .8, function (a, c) { return '$' + Math.round(a * 1000) + ' \u2013 $' + Math.round(c * 1000); }); var ph = el('div', '', 'Budget '); ph.style.display = 'flex'; ph.style.justifyContent = 'space-between'; ph.appendChild(rg.lab); pc.appendChild(ph); pc.appendChild(rg); b.appendChild(pc); note(b, 'Drag either thumb, or tap the track to move the nearest one.');
    sec(b, 'Stepper'); row(b, 'Quantity', 'Hold \u2212 or + for key repeating', stepper());
    sec(b, 'Menu'); var sr = row(b, 'Sort By', '', el('span', '', 'Relevance \u203A')); sr.classList.add('c'); sr.onclick = function () { var old = root.querySelector('.mn'); if (old) { old.remove(); return; } var m = el('div', 'mn g', '<div>Relevance</div><div>Newest</div><div>Price: Low to High</div>'); var r = sr.getBoundingClientRect(), rr = root.getBoundingClientRect(); m.style.top = (r.bottom - rr.top + 6) + 'px'; Array.prototype.forEach.call(m.children, function (c) { c.onclick = function () { sr.lastChild.textContent = c.textContent + ' \u203A'; m.remove(); }; }); root.appendChild(m); };
    sec(b, 'Download'); var pcd = el('div', 'ct g'); pcd.appendChild(progress()); b.appendChild(pcd);
    sec(b, 'Dialogs');
    var d1 = row(b, 'Liquid Glass Bottom Sheet', '', null); d1.classList.add('c'); d1.onclick = function () { var s = el('div', 'bs', '<div class="gr"></div><h3>Share</h3><div class="i">Copy Link</div><div class="i">Save Image</div><div class="i">Add to Reading List</div>'); overlay('sh', s); };
    var d2 = row(b, 'iOS Alert', '', null); d2.classList.add('c'); d2.onclick = function () { alertBox('Allow Notifications?', 'Prismal can send you updates about new glass effects and component releases.', [['Don\u2019t Allow'], ['Allow']]); };
    var d3 = row(b, 'Destructive Alert', '', null); d3.classList.add('c'); d3.style.color = '#ff453a'; d3.onclick = function () { alertBox('Delete Preset?', 'This removes your saved glass configuration from this device.', [['Cancel'], ['Delete', 1]]); };
    sec(b, 'Glass surface'); var gs = row(b, 'Glass Surface', 'Tap for press ripple', null); gs.classList.add('c'); gs.onclick = function () { gs.style.transform = 'scale(.96)'; setTimeout(function () { gs.style.transform = ''; }, 160); }; gs.style.transition = 'transform .3s cubic-bezier(.34,1.56,.64,1)';

    /* ---- Search ---- */
    var s = page('Search'); var sf = el('div', 'sf g', ICON.search.replace('<svg', '<svg width="18" height="18" fill="currentColor"') + '<input placeholder="Search">'); s.appendChild(sf);
    s.appendChild(el('div', 'em', ICON.search.replace('<svg', '<svg width="48" height="48" fill="currentColor"') + '<b>Search Prismal</b><div>Find components, presets and recent releases.</div>'));

    /* ---- Play ---- */
    var pl = page('Playground', 'Pick a widget and drag it around');
    var names = ['Glass Panel', 'Droplet', 'Heavy Lens', 'Pill Droplet', 'Button', 'Stepper', 'Progress', 'Segmented', 'Selector', 'Ruler', 'Slider', 'Range Slider', 'Toggle'];
    var chips = el('div', 'chips'); pl.appendChild(chips); var hint = el('div', 'nt', ''); pl.appendChild(hint); var stage = el('div', 'stage'); pl.appendChild(stage);
    var cur = null;
    function mk(n) {
      var d = el('div', 'wd'); d.style.left = '40px'; d.style.top = '80px';
      if (n === 'Glass Panel') { d.className += ' panel g'; d.innerHTML = 'Liquid Glass<small>Drag anywhere</small>'; }
      else if (n === 'Droplet') d.className += ' drop';
      else if (n === 'Heavy Lens') d.className += ' drop big';
      else if (n === 'Pill Droplet') d.className += ' drop pill';
      else if (n === 'Button') { d.appendChild(button('s', 'Press me')); }
      else if (n === 'Stepper') d.appendChild(stepper());
      else if (n === 'Progress') { d.className += ' wide'; d.appendChild(progress()); }
      else if (n === 'Segmented') { d.className += ' wide'; var t = tabs(4, ['Day', 'Week', 'Month', 'Year']); t.classList.add('sg'); d.appendChild(t); }
      else if (n === 'Selector') { d.className += ' wide'; d.appendChild(selector(['SLO-MO', 'TIME-LAPSE', 'PHOTO', 'PORTRAIT', 'PANO'])); }
      else if (n === 'Ruler') { d.className += ' wide'; d.appendChild(ruler()); }
      else if (n === 'Slider') { d.className += ' wide'; d.appendChild(slider(.4)); }
      else if (n === 'Range Slider') { d.className += ' wide'; var r = range(.1, .6, function (a, c) { return '$' + Math.round(a * 1000) + ' \u2013 $' + Math.round(c * 1000); }); d.appendChild(r.lab); d.appendChild(r); }
      else if (n === 'Toggle') d.appendChild(toggle());
      // drag by the widget body only when the press is not on an inner control
      var sx = 0, sy = 0, ox = 0, oy = 0, on = false;
      d.addEventListener('pointerdown', function (e) { if (e.target.closest('.sl,.rg,.tg,.tb,.lb,.st,.hs,.rl,.pr')) return; on = true; sx = e.clientX; sy = e.clientY; ox = d.offsetLeft; oy = d.offsetTop; d.setPointerCapture(e.pointerId); d.style.transform = 'scale(1.06)'; });
      d.addEventListener('pointermove', function (e) { if (!on) return; d.style.left = Math.max(0, Math.min(stage.clientWidth - d.offsetWidth, ox + e.clientX - sx)) + 'px'; d.style.top = Math.max(0, Math.min(stage.clientHeight - d.offsetHeight, oy + e.clientY - sy)) + 'px'; });
      var up = function () { on = false; d.style.transform = ''; }; d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
      d.style.transition = 'transform .3s cubic-bezier(.34,1.56,.64,1)';
      return d;
    }
    function pick(i) { Array.prototype.forEach.call(chips.children, function (c, j) { c.className = j === i ? 'on g' : ''; }); if (cur) cur.remove(); cur = mk(names[i]); stage.appendChild(cur); hint.textContent = 'Drag the ' + names[i].toLowerCase() + ' anywhere on the stage.'; }
    names.forEach(function (n, i) { var c = el('span', '', n); c.onclick = function () { pick(i); }; chips.appendChild(c); });
    pick(0);

    /* ---- Profile ---- */
    var pr = page('Profile');
    pr.appendChild(el('div', 'pf g', '<div class="av">SS</div><b style="font-size:18px">Saurav Sajeev</b><span style="opacity:.75;font-size:13px;margin:2px 0 12px">Prismal tester \u00B7 Liquid glass enthusiast</span>'));
    var ep = el('div', 'lb g s', 'Edit Profile'); ep.style.alignSelf = 'center'; pr.firstChild.nextSibling && 0; pr.lastChild.appendChild(ep);
    var ss = el('div', 'sts', '<div class="g"><b>12</b>Presets</div><div class="g"><b>48</b>Widgets</div><div class="g"><b>3</b>Teams</div>'); pr.appendChild(ss);
    sec(pr, 'Account'); row(pr, 'Name', '', el('span', '', 'Saurav')); row(pr, 'Email', '', el('span', '', 'saurav@example.com')); row(pr, 'Saved Presets', '', el('span', '', '12')); row(pr, 'Subscriptions', '', el('span', '', '\u203A'));
    sec(pr, 'Preferences'); row(pr, 'Notifications', 'New glass effects and releases', toggle()); row(pr, 'Haptic Feedback', '', toggle());

    /* ---- Settings: drives every glass surface ---- */
    var se = page('Settings', 'Preferences are local to this demo.');
    function setv(k, v) { root.style.setProperty(k, v); }
    function srow(label, init, fmt, apply) { var c = el('div', 'row g'); c.style.display = 'block'; var h = el('div', '', label); h.style.display = 'flex'; h.style.justifyContent = 'space-between'; var val = el('span', '', fmt(init)); val.style.opacity = '.7'; h.appendChild(val); c.appendChild(h); c.appendChild(slider(init, function (v) { val.textContent = fmt(v); apply(v); })); se.appendChild(c); }
    sec(se, 'Appearance'); var wp = row(se, 'Wallpaper', '', el('span', '', 'Change')); wp.classList.add('c'); var wi = 0, walls = ['wall_orig.jpg', 'wall_crystal.jpg', 'wall_neon.jpg', 'wall_ice.jpg', 'wall_coral.jpg']; wp.onclick = function () { wi = (wi + 1) % walls.length; root.querySelector('.bg').style.backgroundImage = 'url(' + walls[wi] + ')'; };
    sec(se, 'Glass'); srow('Blur Radius', .35, function (v) { return Math.round(v * 40) + ' pt'; }, function (v) { setv('--b', (v * 40) + 'px'); });
    srow('Surface Tint', .0, function (v) { return Math.round(v * 100) + '%'; }, function (v) { setv('--tint', v); var st2 = root.querySelector('.tintst'); if (!st2) { st2 = el('style', 'tintst'); root.appendChild(st2); } st2.textContent = '.gl .g{background-color:rgba(255,255,255,' + (v * .5) + ')}'; });
    srow('Corner Radius', .4, function (v) { return Math.round(v * 55) + ' pt'; }, function (v) { var st3 = root.querySelector('.radst'); if (!st3) { st3 = el('style', 'radst'); root.appendChild(st3); } st3.textContent = '.gl .row.g,.gl .ct.g,.gl .pf.g,.gl .sts .g{border-radius:' + (v * 55) + 'px}'; });
    note(se, 'Blur, tint and corner radius apply live to every glass surface in this app. Refraction height/amount and chromatic aberration are not drawn \u2014 that needs a GPU shader the web view does not provide.');
    sec(se, 'About'); row(se, 'Help & Feedback', '', el('span', '', '\u203A')); row(se, 'Privacy', '', el('span', '', '\u203A'));

    /* ---- bottom navigation ---- */
    var nav = tabs(5, ['Home', 'Search', 'Play', 'Profile', 'Settings'], [ICON.home, ICON.search, ICON.play, ICON.prof, ICON.gear], function (i) { pages.forEach(function (p, j) { p.classList.toggle('on', j === i); }); });
    nav.classList.add('nv'); root.appendChild(nav); pages[0].classList.add('on');
    w._hold = null;
  }
  if (window.BuiltinUI && BuiltinUI.reg) BuiltinUI.reg('glass', build, 'Glass');
})();
