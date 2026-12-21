/* Messages (iOS 26 layout): conversation list with pins and search, bubble threads, tapbacks, new message with contact suggestions.
 * Reads and sends real SMS through Android.smsAll / smsSend. iMessage-only features (blue bubbles, effects, read receipts) do not exist on SMS. */
(function () {
  'use strict';
  var GLASS = 'background:linear-gradient(155deg,rgba(255,255,255,.5),rgba(255,255,255,.18) 50%,rgba(255,255,255,.3));-webkit-backdrop-filter:blur(18px) saturate(1.9);backdrop-filter:blur(18px) saturate(1.9);box-shadow:inset 0 1px 0 rgba(255,255,255,.85),inset 0 0 0 .75px rgba(255,255,255,.35),0 4px 16px rgba(0,0,0,.12);';
  var CSS = '.ms{position:absolute;inset:0;--bg:#fff;--ink:#000;--sub:#8a8a8e;--line:rgba(60,60,67,.18);--fill:rgba(118,118,128,.12);--in:#e9e9eb;--out:#34c759;--tint:#007aff;color:var(--ink);background:var(--bg);font:400 17px/1.3 -apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",Roboto,Helvetica,Arial,sans-serif;overflow:hidden;-webkit-font-smoothing:antialiased}' +
    '@media (prefers-color-scheme:dark){.ms{--bg:#000;--ink:#fff;--sub:#98989f;--line:rgba(84,84,88,.6);--fill:rgba(118,118,128,.24);--in:#262628}}' +
    '.ms *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}.ms svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.ms button{font:inherit;color:inherit;border:0;background:none}' +
    '.mv{position:absolute;inset:0;display:flex;flex-direction:column;background:var(--bg);transition:transform .5s cubic-bezier(.32,.72,0,1)}.mv.th{transform:translateX(100%)}.ms.in .mv.th{transform:none;box-shadow:-12px 0 30px rgba(0,0,0,.12)}.ms.in .mv.ls{transform:translateX(-28%)}' +
    '.gb{width:44px;height:44px;border-radius:22px;display:grid;place-items:center;color:var(--tint);' + GLASS + 'flex:none}.gb svg{width:22px;height:22px}.gb:active{transform:scale(.92)}' +
    '.mh{flex:none;display:flex;align-items:center;justify-content:space-between;padding:calc(6px + env(safe-area-inset-top)) 16px 0;min-height:56px;position:relative;z-index:3}' +
    '.mscr{flex:1;overflow-y:auto;overscroll-behavior:contain;position:relative}' +
    '.mscr h1{font-size:34px;font-weight:700;letter-spacing:.37px;line-height:41px;margin:6px 16px 8px}' +
    '.msr{margin:0 16px 8px;height:40px;border-radius:20px;background:var(--fill);display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--sub)}.msr svg{width:17px;height:17px}.msr input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;color:var(--ink);user-select:text;-webkit-user-select:text}' +
    '.pins{display:flex;flex-wrap:wrap;gap:14px 0;padding:8px 8px 6px}.pin{width:33.33%;text-align:center;position:relative}.pin .av{width:78px;height:78px;margin:0 auto 4px;font-size:30px}.pin b{display:block;font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 6px}.pin i{position:absolute;top:0;right:calc(50% - 44px);width:12px;height:12px;border-radius:6px;background:var(--tint)}' +
    '.av{width:50px;height:50px;border-radius:50%;flex:none;display:grid;place-items:center;color:#fff;font-weight:600;font-size:20px;background:linear-gradient(180deg,#a5aab8,#858a99)}' +
    '.cv{display:flex;gap:11px;padding:0 0 0 16px;position:relative;cursor:pointer;background:var(--bg)}.cv .bd{flex:1;min-width:0;padding:11px 16px 11px 0;border-bottom:.5px solid var(--line);display:flex;flex-direction:column;justify-content:center}.cv .av{align-self:center;margin:0 0 0 14px}.cv{padding-left:0}.cv .dot{width:12px;flex:none;align-self:center;margin-left:4px}.cv .dot i{display:block;width:10px;height:10px;border-radius:5px;background:var(--tint)}' +
    '.cv .l1{display:flex;gap:6px;align-items:baseline}.cv .l1 b{flex:1;min-width:0;font-size:17px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:-.4px}.cv .l1 span{font-size:15px;color:var(--sub)}.cv .mpv{color:var(--sub);font-size:15px;line-height:1.28;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;letter-spacing:-.2px;word-break:break-word}' +
    '.cvw{position:relative;overflow:hidden}.cvw .rm{position:absolute;right:0;top:0;bottom:0;width:100%;background:#ff3b30;color:#fff;display:flex;align-items:center;justify-content:flex-end;padding-right:26px;font-weight:600}' +
    '.cv{will-change:transform}.mem{text-align:center;color:var(--sub);padding:70px 30px;font-size:15px}.mem b{display:block;font-size:20px;color:var(--ink);margin-bottom:6px}.mem .gb{width:auto;padding:0 22px;margin:18px auto 0;font-weight:600;font-size:17px;display:inline-grid}' +
    '.thh{flex:none;position:absolute;left:0;right:0;top:0;z-index:4;display:flex;align-items:flex-start;justify-content:space-between;padding:calc(6px + env(safe-area-inset-top)) 14px 8px}.thh::before{content:"";position:absolute;inset:0 0 -18px;z-index:-1;background:linear-gradient(var(--bg) 35%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);-webkit-mask-image:linear-gradient(#000 72%,transparent);mask-image:linear-gradient(#000 72%,transparent)}' +
    '.ctr{display:flex;flex-direction:column;align-items:center;padding:6px 18px;border-radius:24px;min-width:110px;max-width:56%;' + GLASS + '}.ctr .av{width:34px;height:34px;font-size:14px;margin-top:-1px}.ctr b{font-size:12px;font-weight:600;margin-top:2px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.msgs{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:calc(76px + env(safe-area-inset-top)) 14px 10px;display:flex;flex-direction:column}' +
    '.ts{align-self:center;text-align:center;font-size:11.5px;color:var(--sub);margin:10px 0 4px;letter-spacing:.1px}.ts b{font-weight:600}' +
    '.bb{position:relative;max-width:74%;padding:7px 13px 8px;border-radius:19px;font-size:17px;line-height:1.26;letter-spacing:-.3px;word-break:break-word;white-space:pre-wrap;margin-top:2px;user-select:none;-webkit-user-select:none}' +
    '.bb.o{align-self:flex-end;background:var(--out);color:#fff}.bb.i{align-self:flex-start;background:var(--in)}.bb.gap{margin-top:8px}' +
    '.bb.tl.o{border-bottom-right-radius:6px}.bb.tl.i{border-bottom-left-radius:6px}' +
    '.bb .tb{position:absolute;top:-13px;width:26px;height:26px;border-radius:13px;display:grid;place-items:center;font-size:13px;background:var(--bg);box-shadow:0 0 0 2px var(--bg),0 1px 4px rgba(0,0,0,.2)}.bb.o .tb{left:-10px}.bb.i .tb{right:-10px}.bb.hasT{margin-top:16px}' +
    '.st{align-self:flex-end;font-size:11.5px;color:var(--sub);margin:2px 4px 0;font-weight:500}' +
    '.comp{flex:none;display:flex;align-items:flex-end;gap:8px;padding:6px 12px calc(10px + var(--hb,22px) - 12px)}.comp .box{flex:1;min-width:0;min-height:44px;border-radius:22px;display:flex;align-items:flex-end;padding:0 6px 0 16px;' + GLASS + '}.comp textarea{flex:1;min-width:0;border:0;outline:0;background:none;resize:none;font:inherit;color:var(--ink);max-height:120px;height:44px;padding:10px 0;line-height:24px;user-select:text;-webkit-user-select:text}.comp textarea::placeholder{color:var(--sub)}' +
    '.snd{width:32px;height:32px;border-radius:16px;background:var(--out);color:#fff;display:grid;place-items:center;margin:6px 0;flex:none;transform:scale(0);opacity:0;transition:transform .25s cubic-bezier(.32,.72,0,1),opacity .2s}.snd.on{transform:none;opacity:1}.snd svg{width:18px;height:18px;stroke-width:2.6}' +
    '.to{flex:none;display:flex;align-items:center;gap:8px;padding:calc(66px + env(safe-area-inset-top)) 16px 8px;border-bottom:.5px solid var(--line);background:var(--bg);position:relative;z-index:3}.to span{color:var(--sub)}.to input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;color:var(--ink);user-select:text;-webkit-user-select:text}' +
    '.sug{position:absolute;left:0;right:0;top:calc(112px + env(safe-area-inset-top));bottom:0;overflow-y:auto;background:var(--bg);z-index:3}.sug .cv .bd{padding:9px 16px 9px 0}' +
    '.menu{position:absolute;z-index:9;min-width:210px;border-radius:22px;padding:6px;font-size:17px;' + GLASS + 'background:linear-gradient(155deg,rgba(250,250,252,.8),rgba(240,240,245,.66))}@media (prefers-color-scheme:dark){.menu{background:linear-gradient(155deg,rgba(70,70,76,.8),rgba(40,40,44,.7))}}' +
    '.menu .tp{display:flex;justify-content:space-between;padding:4px 6px 8px;border-bottom:.5px solid var(--line);margin-bottom:4px}.menu .tp i{font-style:normal;width:36px;height:36px;border-radius:18px;display:grid;place-items:center;font-size:20px}.menu .tp i.on{background:var(--tint)}' +
    '.menu .it{padding:11px 14px;display:flex;justify-content:space-between;align-items:center;border-radius:14px}.menu .it:active{background:var(--fill)}.menu .it.red{color:#ff3b30}' +
    '.scrim{position:absolute;inset:0;z-index:8;background:rgba(0,0,0,.18);display:none}.scrim.on{display:block}';
  var IC = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>', comp: '<svg viewBox="0 0 24 24"><path d="M12 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-6"/><path d="M17.500 3.500a2.100 2.100 0 013 3L12 15l-4 1 1-4z"/></svg>',
    filt: '<svg viewBox="0 0 24 24"><path d="M4 7h16M7 12h10M10 17h4"/></svg>', call: '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M6.600 10.800a15 15 0 006.600 6.600l2.200-2.200a1 1 0 011-.25 11 11 0 003.500.56 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.500a1 1 0 011 1c0 1.200.2 2.400.56 3.500a1 1 0 01-.25 1z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>', srch: '<svg viewBox="0 0 24 24"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>'
  };
  var TAPS = ['\u2764\uFE0F', '\uD83D\uDC4D', '\uD83D\uDC4E', 'HA', '\u203C\uFE0F', '\u2753'];
  var store = { get: function (k, d) { try { var v = localStorage.getItem('msg.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem('msg.' + k, JSON.stringify(v)); } catch (e) {} } };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nkey(a) { var d = String(a || '').replace(/\D/g, ''); return /[a-z]/i.test(a || '') || d.length < 5 ? String(a || '').toLowerCase() : d.slice(-9); }
  function init(n) { var s = String(n || '').trim(); if (!s || /^[+\d\s()-]+$/.test(s)) return ''; var p = s.split(/\s+/); return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function hm(d) { var h = d.getHours(); return (h % 12 || 12) + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes() + ' ' + (h < 12 ? 'AM' : 'PM'); }
  function sameDay(a, b) { return a.toDateString() === b.toDateString(); }
  function listTime(t) { var d = new Date(t), n = new Date(); if (sameDay(d, n)) return hm(d); var y = new Date(n - 864e5); if (sameDay(d, y)) return 'Yesterday'; if (n - d < 6 * 864e5) return DAY[d.getDay()]; return (d.getMonth() + 1) + '/' + d.getDate() + '/' + String(d.getFullYear()).slice(2); }
  function stamp(t) { var d = new Date(t), n = new Date(); if (sameDay(d, n)) return '<b>Today</b> ' + hm(d); var y = new Date(n - 864e5); if (sameDay(d, y)) return '<b>Yesterday</b> ' + hm(d); if (n - d < 6 * 864e5) return '<b>' + DAY[d.getDay()] + '</b> ' + hm(d); return '<b>' + (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear() + '</b> ' + hm(d); }

  function build(w) {
    var A = window.Android, closeFn = null;
    var st = document.createElement('style'); st.textContent = CSS; w.appendChild(st);
    var top = w.querySelector('.top'); if (top) top.style.display = 'none';
    var ms = document.createElement('div'); ms.className = 'ms'; w.appendChild(ms);
    ms.innerHTML = '<div class="mv ls"><div class="mh"><div class="gb" id="fl">' + IC.filt + '</div><div class="gb" id="cp">' + IC.comp + '</div></div><div class="mscr" id="sc"></div></div>' +
      '<div class="mv th" id="th"></div><div class="scrim" id="scr"></div>';
    function $(s) { return ms.querySelector(s); }
    var S = { msgs: [], convs: [], contacts: {}, cl: [], perm: !A || A.smsPerms(), open: null, q: '', filter: 'all', sig: '' };
    var timer = 0;
    function demo() {
      var n = Date.now(), H = 3600e3; return [
        { id: 1, a: '+233201234567', b: 'Are you coming tonight? We are at the usual place by 8.', d: n - 120e3, o: false, r: false },
        { id: 2, a: '+233201234567', b: 'Yes! On my way after work', d: n - 400e3, o: true, r: true },
        { id: 3, a: 'MTN', b: 'You have received 5.00 GHS from Kofi Mensah. Balance: 42.10 GHS', d: n - 5 * H, o: false, r: true },
        { id: 4, a: '+233244000111', b: 'Sent you the photos', d: n - 26 * H, o: false, r: true }];
    }
    function load(cb) {
      var raw = [], out = store.get('out', []);
      if (A && S.perm) { try { raw = JSON.parse(A.smsAll()); } catch (e) {} } else if (!A) raw = demo();
      var keep = out.filter(function (o) { return !raw.some(function (m) { return m.o && m.b === o.b && nkey(m.a) === nkey(o.a) && Math.abs(m.d - o.d) < 120e3; }); });
      if (keep.length !== out.length) store.set('out', keep);
      S.msgs = raw.concat(keep);
      if (A && S.perm && !S.cl.length) { try { S.cl = JSON.parse(A.getContacts()); } catch (e) {} S.cl.forEach(function (c) { var k = nkey(c.p); if (!S.contacts[k]) S.contacts[k] = c.n; }); }
      group(); if (cb) cb();
    }
    function group() {
      var by = {}, del = store.get('del', {}), tapb = store.get('tap', {});
      S.msgs.forEach(function (m) { var k = nkey(m.a); (by[k] = by[k] || { key: k, addr: m.a, msgs: [] }).msgs.push(m); });
      S.convs = Object.keys(by).map(function (k) { var c = by[k]; c.msgs.sort(function (a, b) { return a.d - b.d; }); c.last = c.msgs[c.msgs.length - 1]; c.unread = c.msgs.filter(function (m) { return !m.o && !m.r && !(store.get('seen', {})[m.id]); }).length; c.name = S.contacts[k] || ''; return c; })
        .filter(function (c) { return !(del[c.key] && del[c.key] >= c.last.d); }).sort(function (a, b) { return b.last.d - a.last.d; });
    }
    function disp(c) { return c.name || c.addr; }
    function avatar(c, cls) { var i = init(c.name); return '<div class="av ' + (cls || '') + '">' + (i ? esc(i) : '<svg viewBox="0 0 24 24" style="width:55%;height:55%;fill:#fff;stroke:none"><path d="M12 12a4.500 4.500 0 100-9 4.500 4.500 0 000 9zm0 2c-4.400 0-8 2.200-8 5v1h16v-1c0-2.800-3.600-5-8-5z"/></svg>') + '</div>'; }

    /* ---------- list ---------- */
    function drawList() {
      var sc = $('#sc'), keep = sc.scrollTop; sc.innerHTML = '';
      var h1 = document.createElement('h1'); h1.textContent = S.filter === 'unread' ? 'Unread' : S.filter === 'known' ? 'Known Senders' : S.filter === 'unknown' ? 'Unknown Senders' : 'Messages'; sc.appendChild(h1);
      var sr = document.createElement('div'); sr.className = 'msr'; sr.innerHTML = IC.srch + '<input type="text" placeholder="Search" autocomplete="off" autocapitalize="off" spellcheck="false">'; sc.appendChild(sr);
      var inp = sr.querySelector('input'); inp.value = S.q; inp.oninput = function () { S.q = inp.value; var p = inp.selectionStart; drawList(); var n = sc.querySelector('.msr input'); n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} };
      if (A && !S.perm) { var m = document.createElement('div'); m.className = 'mem'; m.innerHTML = '<b>Allow Messages</b>Let the launcher read and send your text messages.<br><span class="gb" id="al">Allow Access</span>'; sc.appendChild(m); m.querySelector('#al').onclick = function () { A.requestSmsPerms(); }; return; }
      var pins = store.get('pin', []), q = S.q.trim().toLowerCase();
      var list = S.convs.filter(function (c) {
        if (S.filter === 'unread' && !c.unread) return false; if (S.filter === 'known' && !c.name) return false; if (S.filter === 'unknown' && c.name) return false;
        return !q || disp(c).toLowerCase().indexOf(q) >= 0 || c.msgs.some(function (m) { return m.b.toLowerCase().indexOf(q) >= 0; });
      });
      if (!q) {
        var pc = list.filter(function (c) { return pins.indexOf(c.key) >= 0; });
        if (pc.length) { var pw = document.createElement('div'); pw.className = 'pins'; pc.forEach(function (c) { var p = document.createElement('div'); p.className = 'pin'; p.innerHTML = (c.unread ? '<i></i>' : '') + avatar(c) + '<b>' + esc(disp(c)) + '</b>'; p.onclick = function () { openThread(c.key); }; hold(p, function (e) { rowMenu(c, e); }); pw.appendChild(p); }); sc.appendChild(pw); list = list.filter(function (c) { return pins.indexOf(c.key) < 0; }); }
      }
      if (!list.length) { var e = document.createElement('div'); e.className = 'mem'; e.innerHTML = q ? '<b>No Results</b>' : (S.convs.length ? '<b>No Messages</b>' : '<b>No Messages</b>Tap the compose button to start a conversation.'); sc.appendChild(e); }
      list.forEach(function (c) {
        var wrap = document.createElement('div'); wrap.className = 'cvw';
        var rm = document.createElement('div'); rm.className = 'rm'; rm.textContent = 'Delete'; wrap.appendChild(rm);
        var r = document.createElement('div'); r.className = 'cv';
        var hit = q ? c.msgs.filter(function (m) { return m.b.toLowerCase().indexOf(q) >= 0; }).pop() : null, l = hit || c.last;
        r.innerHTML = '<div class="dot">' + (c.unread ? '<i></i>' : '') + '</div>' + avatar(c) + '<div class="bd"><div class="l1"><b>' + esc(disp(c)) + '</b><span>' + listTime(l.d) + '</span></div><div class="mpv">' + esc(l.b) + '</div></div>';
        wrap.appendChild(r); sc.appendChild(wrap);
        swipeDel(r, rm, c); r.onclick = function () { if (r.dataset.mv) return; openThread(c.key); }; hold(r, function (e) { rowMenu(c, e); });
      });
      sc.scrollTop = keep;
    }
    function hold(el, fn) { var t = 0, x = 0, y = 0; el.addEventListener('touchstart', function (e) { x = e.touches[0].clientX; y = e.touches[0].clientY; clearTimeout(t); t = setTimeout(function () { el.dataset.mv = '1'; fn({ x: x, y: y }); }, 480); }, { passive: true }); el.addEventListener('touchmove', function (e) { if (Math.abs(e.touches[0].clientX - x) > 8 || Math.abs(e.touches[0].clientY - y) > 8) clearTimeout(t); }, { passive: true }); ['touchend', 'touchcancel'].forEach(function (n) { el.addEventListener(n, function () { clearTimeout(t); setTimeout(function () { el.dataset.mv = ''; }, 80); }); }); el.addEventListener('contextmenu', function (e) { e.preventDefault(); }); }
    function swipeDel(r, rm, c) {
      var x0 = 0, y0 = 0, dx = 0, lock = 0;
      r.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; lock = 0; r.style.transition = 'none'; }, { passive: true });
      r.addEventListener('touchmove', function (e) { var a = e.touches[0].clientX - x0, b = e.touches[0].clientY - y0; if (!lock && (Math.abs(a) > 8 || Math.abs(b) > 8)) lock = Math.abs(a) > Math.abs(b) ? 1 : 2; if (lock !== 1) return; r.dataset.mv = '1'; dx = Math.min(0, a); r.style.transform = 'translate3d(' + dx + 'px,0,0)'; }, { passive: true });
      r.addEventListener('touchend', function () { r.style.transition = 'transform .3s cubic-bezier(.32,.72,0,1)'; if (lock === 1 && dx < -110) { r.style.transform = 'translate3d(-100%,0,0)'; setTimeout(function () { delConv(c); }, 220); } else r.style.transform = ''; });
    }
    function delConv(c) { var d = store.get('del', {}); d[c.key] = Date.now() + 1e3; store.set('del', d); group(); drawList(); }
    function menu(x, y, tp, items) {
      var scr = $('#scr'), m = document.createElement('div'); m.className = 'menu'; scr.classList.add('on'); scr.innerHTML = ''; scr.appendChild(m);
      if (tp) { var t = document.createElement('div'); t.className = 'tp'; tp.forEach(function (i) { var b = document.createElement('i'); b.innerHTML = i.l; if (i.on) b.className = 'on'; b.onclick = function (e) { e.stopPropagation(); closeMenu(); i.fn(); }; t.appendChild(b); }); m.appendChild(t); }
      items.forEach(function (i) { var d = document.createElement('div'); d.className = 'it' + (i.red ? ' red' : ''); d.textContent = i.l; d.onclick = function (e) { e.stopPropagation(); closeMenu(); i.fn(); }; m.appendChild(d); });
      var R = ms.getBoundingClientRect(); m.style.left = Math.max(12, Math.min(R.width - 230, x - 100)) + 'px'; m.style.top = Math.max(60, Math.min(R.height - m.offsetHeight - 90, y - m.offsetHeight / 2)) + 'px';
      scr.onclick = closeMenu;
    }
    function closeMenu() { var s = $('#scr'); s.classList.remove('on'); s.innerHTML = ''; }
    function rowMenu(c, e) { var pins = store.get('pin', []), is = pins.indexOf(c.key) >= 0; menu(e.x, e.y, null, [{ l: is ? 'Unpin' : 'Pin', fn: function () { if (is) pins.splice(pins.indexOf(c.key), 1); else pins.push(c.key); store.set('pin', pins); drawList(); } }, { l: 'Delete', red: 1, fn: function () { delConv(c); } }]); }

    /* ---------- thread ---------- */
    var cur = null;
    function openThread(key, fresh) {
      var c = S.convs.filter(function (x) { return x.key === key; })[0] || { key: key, addr: fresh || key, name: S.contacts[key] || '', msgs: [], unread: 0 };
      cur = c; var seen = store.get('seen', {}); c.msgs.forEach(function (m) { seen[m.id] = 1; }); store.set('seen', seen);
      var th = $('#th'); th.innerHTML = '';
      th.innerHTML = '<div class="thh"><div class="gb" id="bk">' + IC.back + '</div><div class="ctr" id="ct">' + avatar(c) + '<b>' + esc(disp(c) || 'New Message') + '</b></div><div class="gb" id="ca">' + IC.call + '</div></div>' +
        (fresh === '' ? '<div class="to"><span>To:</span><input id="toi" type="text" placeholder="" autocomplete="off" autocapitalize="off" spellcheck="false"></div><div class="sug" id="sg"></div>' : '') +
        '<div class="msgs" id="mg"></div><div class="comp"><div class="gb" id="pl">' + IC.plus + '</div><div class="box"><textarea id="ta" rows="1" placeholder="Text Message \u00B7 SMS"></textarea><div class="snd" id="sn">' + IC.up + '</div></div></div>';
      ms.classList.add('in'); drawMsgs(true);
      $('#bk').onclick = closeThread; $('#ca').onclick = function () { var n = cur.addr; if (n && A && A.dial) A.dial(n); };
      var ta = $('#ta'), sn = $('#sn');
      ta.oninput = function () { ta.style.height = '44px'; ta.style.height = Math.min(120, Math.max(44, ta.scrollHeight)) + 'px'; sn.classList.toggle('on', !!ta.value.trim()); };
      sn.onclick = send; $('#pl').onclick = function () { ta.focus(); };
      if (fresh === '') newMode();
      drawList();
    }
    function newMode() {
      var toi = $('#toi'), sg = $('#sg'); $('.ctr b', $('#th')) && 0;
      function paint() {
        var q = toi.value.trim().toLowerCase(), dg = q.replace(/\D/g, ''); sg.innerHTML = '';
        var hits = S.cl.filter(function (c) { return q && (c.n.toLowerCase().indexOf(q) >= 0 || (dg.length > 2 && c.p.replace(/\D/g, '').indexOf(dg) >= 0)); }).slice(0, 40);
        if (q && /^[+\d\s()-]{3,}$/.test(q)) hits.unshift({ n: toi.value.trim(), p: toi.value.trim() });
        hits.forEach(function (c) { var r = document.createElement('div'); r.className = 'cv'; r.innerHTML = '<div class="dot"></div>' + avatar({ name: c.n }) + '<div class="bd"><div class="l1"><b>' + esc(c.n) + '</b></div><div class="mpv">' + esc(c.p) + '</div></div>'; r.onclick = function () { pick(c.p, c.n); }; sg.appendChild(r); });
      }
      function pick(p, n) { var k = nkey(p), ex = S.convs.filter(function (x) { return x.key === k; })[0]; if (n && !S.contacts[k]) S.contacts[k] = n; cur = ex || { key: k, addr: p, name: n && n !== p ? n : '', msgs: [], unread: 0 }; var t = $('#toi'); $('#th').classList.add('pk'); $('.to', $('#th')).remove(); sg.remove(); $('.ctr b', $('#th')).textContent = disp(cur); $('.ctr', $('#th')).firstChild.outerHTML = avatar(cur); drawMsgs(true); }
      toi.oninput = paint; toi.onkeydown = function (e) { if (e.key === 'Enter') { var v = toi.value.trim(); if (v) pick(v, v); } }; setTimeout(function () { toi.focus(); }, 520);
      $('#ta').onfocus = function () { var v = toi.value.trim(); if (v && $('#sg')) pick(v, v); };
    }
    function closeThread() { ms.classList.remove('in'); try { document.activeElement && document.activeElement.blur(); } catch (e) {} cur = null; setTimeout(function () { var t = $('#th'); if (!cur) t.innerHTML = ''; }, 520); closeMenu(); drawList(); }
    function drawMsgs(bottom) {
      var mg = $('#mg'); if (!mg || !cur) return; var near = bottom || mg.scrollHeight - mg.scrollTop - mg.clientHeight < 80;
      var tap = store.get('tap', {}), h = '', prev = null;
      cur.msgs.forEach(function (m, i) {
        var nx = cur.msgs[i + 1], gap = !prev || m.d - prev.d > 3600e3, sw = !prev || prev.o !== m.o;
        if (gap) h += '<div class="ts">' + stamp(m.d) + '</div>';
        var tail = !nx || nx.o !== m.o || nx.d - m.d > 3600e3, t = tap[m.id];
        h += '<div class="bb ' + (m.o ? 'o' : 'i') + (tail ? ' tl' : '') + (sw && !gap ? ' gap' : '') + (t ? ' hasT' : '') + '" data-i="' + i + '">' + esc(m.b) + (t ? '<span class="tb">' + (t === 'HA' ? '<b style="font-size:10px">HA<br>HA</b>' : t) + '</span>' : '') + '</div>'; prev = m;
      });
      var lo = cur.msgs.filter(function (m) { return m.o; }).pop(); if (lo && cur.msgs[cur.msgs.length - 1] === lo) h += '<div class="st">' + (lo.pend ? 'Sending\u2026' : 'Sent') + '</div>';
      mg.innerHTML = h;
      Array.prototype.forEach.call(mg.querySelectorAll('.bb'), function (b) { hold(b, function (e) { bubbleMenu(cur.msgs[+b.dataset.i], e); }); });
      if (near) mg.scrollTop = mg.scrollHeight;
    }
    function bubbleMenu(m, e) {
      var tap = store.get('tap', {});
      menu(e.x, e.y, TAPS.map(function (t) { return { l: t === 'HA' ? '<b style="font-size:11px;line-height:1">HA<br>HA</b>' : t, on: tap[m.id] === t, fn: function () { if (tap[m.id] === t) delete tap[m.id]; else tap[m.id] = t; store.set('tap', tap); drawMsgs(false); } }; }),
        [{ l: 'Copy', fn: function () { try { navigator.clipboard.writeText(m.b); } catch (x) {} } }, { l: 'Delete', red: 1, fn: function () { var o = store.get('out', []).filter(function (x) { return x.id !== m.id; }); store.set('out', o); cur.msgs = cur.msgs.filter(function (x) { return x !== m; }); S.msgs = S.msgs.filter(function (x) { return x !== m; }); drawMsgs(false); } }]);
    }
    function send() {
      var ta = $('#ta'), v = ta.value.trim(); if (!v || !cur || !cur.addr || $('#toi')) return;
      var r = A ? A.smsSend(cur.addr, v) : 'ok';
      if (r === 'need:perm') { A.requestSmsPerms(); return; }
      if (r !== 'ok') { toast('Not Delivered'); return; }
      var m = { id: 'L' + Date.now(), a: cur.addr, b: v, d: Date.now(), o: true, r: true }, out = store.get('out', []); out.push(m); store.set('out', out.slice(-300));
      S.msgs.push(m); if (S.convs.indexOf(cur) < 0) S.convs.unshift(cur); cur.msgs.push(m); cur.last = m;
      ta.value = ''; ta.style.height = '44px'; $('#sn').classList.remove('on'); drawMsgs(true);
    }
    function toast(t) { var e = document.createElement('div'); e.textContent = t; e.style.cssText = 'position:absolute;left:50%;bottom:120px;transform:translateX(-50%);padding:10px 18px;border-radius:20px;background:rgba(40,40,44,.92);color:#fff;font-size:15px;z-index:20'; ms.appendChild(e); setTimeout(function () { e.remove(); }, 1800); }

    /* ---------- wiring ---------- */
    $('#cp').onclick = function () { cur = { key: '', addr: '', name: '', msgs: [], unread: 0 }; openThread('', ''); };
    $('#fl').onclick = function (e) { var r = e.currentTarget.getBoundingClientRect(); function set(f) { return function () { S.filter = f; drawList(); }; } menu(r.left, r.bottom + 90, null, [{ l: 'Messages', fn: set('all') }, { l: 'Known Senders', fn: set('known') }, { l: 'Unknown Senders', fn: set('unknown') }, { l: 'Unread Messages', fn: set('unread') }]); };
    function refresh() {
      load(function () {
        var sig = S.msgs.length + ':' + (S.msgs[0] ? S.msgs[0].id : '') + ':' + S.perm; if (sig === S.sig) return; S.sig = sig;
        if (cur && cur.key) { var c = S.convs.filter(function (x) { return x.key === cur.key; })[0]; if (c) { cur = c; drawMsgs(false); } }
        if (!cur || !ms.classList.contains('in')) drawList(); else { var l = $('#sc'); if (l) drawList(); }
      });
    }
    window.onSmsPerms = function () { S.perm = !A || A.smsPerms(); S.sig = ''; S.cl = []; refresh(); };
    load(function () { drawList(); S.sig = S.msgs.length + ':' + (S.msgs[0] ? S.msgs[0].id : '') + ':' + S.perm; });
    timer = setInterval(refresh, 3500);
    w._back = function () { if (ms.classList.contains('in')) { closeThread(); return true; } return false; };
    w._cleanup = function () { clearInterval(timer); };
  }
  function register() { if (window.BuiltinUI && BuiltinUI.reg) BuiltinUI.reg('messages', build, 'Messages'); }
  register();
})();
