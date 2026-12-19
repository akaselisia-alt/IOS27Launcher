/* Phone app: Favorites, Recents, Contacts, Keypad, Voicemail (iOS style).
 *   PhoneUI.mount(host, env) -> { open(), back(), depth(), refresh() }
 *   env = { A, close(), active(), toast(msg) }   A = Android bridge (dial, sms, getContacts, getCallLog, phonePerms, requestPhonePerms)
 */
(function () {
  'use strict';
  var CSS = [
    ':host{display:block;position:absolute;inset:0;--bg:#000;--card:#1c1c1e;--text:#fff;--sub:#98989f;--line:rgba(235,235,245,.16);--tint:#0a84ff;--green:#30d158;--red:#ff453a;--fill:rgba(120,120,128,.3)}',
    'font:400 17px/1.3 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--text);background:var(--bg);-webkit-font-smoothing:antialiased;user-select:none',
    '*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}',
    '.root{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden}',
    '.hd{flex:none;display:flex;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top)) 16px 4px;min-height:48px}',
    '.hd .x[data-x="close"]{display:none}.hd .r{margin-left:auto}',
    '.hd .x{color:var(--tint);padding:6px 4px 6px 0;font-size:17px;cursor:pointer}.hd .r{color:var(--tint);cursor:pointer;padding:6px 0 6px 10px}',
    '.sc{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 16px 20px;-webkit-overflow-scrolling:touch}',
    'h1{font-size:34px;font-weight:800;letter-spacing:-.6px;margin:2px 0 10px}',
    '.tabs{flex:none;display:flex;border-top:.5px solid var(--line);background:rgba(28,28,30,.96);padding:6px 0 calc(24px + env(safe-area-inset-bottom))}',
    '.tab{flex:1;text-align:center;font-size:10.5px;color:var(--sub);cursor:pointer}.tab svg{display:block;margin:0 auto 2px;width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.tab.on{color:var(--tint)}',
    '.seg{display:flex;background:var(--fill);border-radius:9px;padding:2px;margin:0 auto 12px;width:200px}.seg div{flex:1;text-align:center;padding:5px 0;border-radius:7px;font-size:13px;font-weight:600;cursor:pointer}.seg div.on{background:#636366}',
    '.row{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:.5px solid var(--line);cursor:pointer}.row:active{opacity:.55}',
    '.av{width:42px;height:42px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:16px;background:linear-gradient(180deg,#8e8e93,#636366);color:#fff}',
    '.m{flex:1;min-width:0}.t{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.t.miss{color:var(--red)}.s{color:var(--sub);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.d{color:var(--sub);font-size:14px;flex:none}',
    '.info{color:var(--tint);font-size:20px;padding:4px 2px;flex:none}',
    '.lt{position:sticky;top:0;background:var(--bg);color:var(--sub);font-weight:700;font-size:13px;padding:6px 0 2px;z-index:1}',
    '.in{width:100%;border:0;outline:0;background:var(--fill);color:#fff;font:inherit;padding:10px 14px;border-radius:12px;margin-bottom:10px;user-select:text}',
    '.bn{background:rgba(10,132,255,.16);border-radius:14px;padding:12px 14px;margin:6px 0 12px;font-size:14px;color:#cfe3ff}.bn button{display:block;margin-top:8px;background:var(--tint);color:#fff;border-radius:10px;padding:8px 14px;font-weight:600}',
    '.empty{text-align:center;color:var(--sub);padding:50px 20px;line-height:1.5}',
    '.kp{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0 24px 8px}',
    '.num{font-size:36px;font-weight:300;min-height:46px;letter-spacing:.5px;max-width:100%;overflow:hidden;white-space:nowrap}',
    '.hit{color:var(--tint);font-size:15px;min-height:20px}',
    '.pad{display:grid;grid-template-columns:repeat(3,min(76px,20vw));gap:14px 20px;margin-top:6px}',
    '.k{width:min(76px,20vw);height:min(76px,20vw);border-radius:50%;background:rgba(120,120,128,.36);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:background .12s}.k:active{background:rgba(255,255,255,.45)}.k b{font-size:30px;font-weight:400;line-height:1}.k i{font-style:normal;font-size:9.5px;letter-spacing:2px;font-weight:600;color:#ddd;height:11px}',
    '.call{width:min(76px,20vw);height:min(76px,20vw);border-radius:50%;background:var(--green);display:flex;align-items:center;justify-content:center;cursor:pointer}.call:active{filter:brightness(.8)}.call svg{width:34px;height:34px;fill:#fff}',
    '.del{width:min(76px,20vw);height:min(76px,20vw);display:flex;align-items:center;justify-content:center;color:var(--sub);font-size:26px;cursor:pointer}',
    '.card{padding:20px 0;text-align:center}.card .av{width:96px;height:96px;font-size:36px;margin:0 auto 10px}.card h2{font-size:26px;font-weight:700;margin-bottom:14px}',
    '.acts{display:flex;gap:10px;justify-content:center;margin-bottom:18px}.acts div{width:78px;padding:10px 0 8px;border-radius:14px;background:var(--card);font-size:11.5px;color:var(--tint);cursor:pointer}.acts div svg{display:block;margin:0 auto 3px;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.nl{background:var(--card);border-radius:14px;padding:4px 16px;text-align:left}.nl .row:last-child{border-bottom:0}.nl small{display:block;color:var(--sub);font-size:12px}'
  ].join('\n');
  var IC = {
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.8 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    person: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    pad: '<svg viewBox="0 0 24 24"><circle cx="6" cy="5" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="18" cy="5" r="1.4"/><circle cx="6" cy="11" r="1.4"/><circle cx="12" cy="11" r="1.4"/><circle cx="18" cy="11" r="1.4"/><circle cx="6" cy="17" r="1.4"/><circle cx="12" cy="17" r="1.4"/><circle cx="18" cy="17" r="1.4"/><circle cx="12" cy="22" r="1.4"/></svg>',
    vm: '<svg viewBox="0 0 24 24"><circle cx="7" cy="12" r="4"/><circle cx="17" cy="12" r="4"/><path d="M7 16h10"/></svg>',
    call: '<svg viewBox="0 0 24 24" style="fill:#fff;stroke:none"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11 11 0 003.5.56 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.2.2 2.4.56 3.5a1 1 0 01-.25 1z"/></svg>',
    callb: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11 11 0 003.5.56 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.2.2 2.4.56 3.5a1 1 0 01-.25 1z"/></svg>',
    msg: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    fav: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.8 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/></svg>'
  };
  var KEYS = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function digits(s) { return String(s || '').replace(/[^\d+]/g, ''); }
  function initials(n) { var p = String(n || '').trim().split(/\s+/); return ((p[0] || '').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase() || '#'; }
  function pretty(n) {
    var d = digits(n);
    if (/^\d{10}$/.test(d)) return d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6);
    return String(n || '');
  }
  function when(ts) {
    var d = new Date(ts), now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    var y = new Date(now.getTime() - 864e5);
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('ph.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ph.' + k, JSON.stringify(v)); } catch (e) {} }
  };

  function mount(host, env) {
    var A = env.A, root = host.attachShadow ? (host.shadowRoot || host.attachShadow({ mode: 'open' })) : host;
    var S = { tab: 'keypad', typed: '', rec: 'all', q: '', contacts: [], log: [], perms: { contacts: false, calllog: false, call: false }, card: null, stack: 0 };
    var favs = store.get('favs', []), localLog = store.get('log', []);

    function load() {
      if (A) {
        try { S.perms = JSON.parse(A.phonePerms()); } catch (e) {}
        try { S.contacts = S.perms.contacts ? JSON.parse(A.getContacts()) : []; } catch (e) { S.contacts = []; }
        try { S.log = S.perms.calllog ? JSON.parse(A.getCallLog()) : []; } catch (e) { S.log = []; }
      }
      // calls placed from this app are remembered so Recents works even before you allow call history
      if (!S.log.length) S.log = localLog.slice();
    }
    function nameFor(p) {
      var d = digits(p); if (!d) return '';
      var tail = d.slice(-9);
      for (var i = 0; i < S.contacts.length; i++) if (digits(S.contacts[i].p).slice(-9) === tail) return S.contacts[i].n;
      return '';
    }
    function place(num, name) {
      var n = String(num || '').trim(); if (!n) return;
      localLog.unshift({ p: n, n: name || nameFor(n) || '', t: 2, d: Date.now(), s: 0 }); localLog = localLog.slice(0, 80); store.set('log', localLog);
      if (A) { try { A.dial(n); } catch (e) { env.toast && env.toast('Cannot call'); } }
      else env.toast && env.toast('Calling ' + n + ' works inside the launcher app');
    }
    function text(num) { if (A) { try { A.sms(num); } catch (e) {} } else env.toast && env.toast('Messages open inside the launcher app'); }
    function isFav(p) { var t = digits(p).slice(-9); return favs.some(function (f) { return digits(f.p).slice(-9) === t; }); }
    function toggleFav(c) {
      var t = digits(c.p).slice(-9), i = favs.findIndex(function (f) { return digits(f.p).slice(-9) === t; });
      if (i >= 0) favs.splice(i, 1); else favs.push({ n: c.n || '', p: c.p });
      store.set('favs', favs);
    }

    function head(title, left, right) {
      return '<div class="hd"><span class="x" data-x="' + (left ? left[1] : 'close') + '">' + (left ? left[0] : 'Close') + '</span><span class="r" data-r="' + (right ? right[1] : '') + '">' + (right ? right[0] : '') + '</span></div>';
    }
    function permBanner(kind, text) {
      if (!A || S.perms[kind]) return '';
      return '<div class="bn">' + text + '<button data-perm="1">Allow</button></div>';
    }
    function row(n, p, sub, extra, cls) {
      var nm = n || pretty(p) || 'Unknown';
      return '<div class="row" data-call="' + esc(p) + '" data-name="' + esc(n) + '"><div class="av">' + esc(n ? initials(n) : '#') + '</div><div class="m"><div class="t ' + (cls || '') + '">' + esc(nm) + '</div><div class="s">' + esc(sub || '') + '</div></div>' + (extra || '') + '</div>';
    }

    function viewKeypad() {
      var hit = S.typed ? nameFor(S.typed) : '';
      var h = '<div class="kp"><div class="num" id="num">' + esc(S.typed) + '</div><div class="hit">' + esc(hit) + (!hit && S.typed ? '<span data-addfav="1" style="cursor:pointer">Add to Favorites</span>' : '') + '</div><div class="pad">';
      KEYS.forEach(function (k) { h += '<div class="k" data-k="' + k[0] + '"><b>' + (k[0] === '*' ? '&#10033;' : k[0]) + '</b><i>' + k[1] + '</i></div>'; });
      h += '<div></div><div class="call" data-dial="1">' + IC.call + '</div><div class="del" data-del="1">' + (S.typed ? '&#9003;' : '') + '</div></div></div>';
      return h;
    }
    function viewRecents() {
      var list = S.log.filter(function (c) { return S.rec === 'all' || c.t === 3; });
      var h = '<div class="sc"><h1>Recents</h1><div class="seg"><div data-rec="all" class="' + (S.rec === 'all' ? 'on' : '') + '">All</div><div data-rec="miss" class="' + (S.rec === 'miss' ? 'on' : '') + '">Missed</div></div>' + permBanner('calllog', 'Allow Phone to read your call history to show recent calls here.');
      if (!list.length) h += '<div class="empty">No recent calls</div>';
      list.forEach(function (c) {
        var nm = c.n || nameFor(c.p), kind = c.t === 3 ? 'Missed call' : c.t === 1 ? 'Incoming' : c.t === 2 ? 'Outgoing' : c.t === 5 ? 'Declined' : c.t === 4 ? 'Voicemail' : 'Call';
        h += row(nm, c.p, kind + (nm ? ' · ' + pretty(c.p) : ''), '<div class="d">' + when(c.d) + '</div><div class="info" data-info="' + esc(c.p) + '" data-name="' + esc(nm) + '">&#9432;</div>', c.t === 3 ? 'miss' : '');
      });
      return h + '</div>';
    }
    function viewContacts() {
      var q = S.q.trim().toLowerCase(), list = S.contacts.filter(function (c) { return !q || c.n.toLowerCase().indexOf(q) >= 0 || digits(c.p).indexOf(digits(q) || '\u0000') >= 0; });
      var h = '<div class="sc"><h1>Contacts</h1><input class="in" id="q" placeholder="Search" value="' + esc(S.q) + '" autocomplete="off">' + permBanner('contacts', 'Allow Phone to show your contacts.');
      if (!list.length) h += '<div class="empty">' + (A && !S.perms.contacts ? '' : 'No contacts') + '</div>';
      var cur = '';
      list.forEach(function (c) {
        var L = /[a-z]/i.test(c.n.charAt(0)) ? c.n.charAt(0).toUpperCase() : '#';
        if (L !== cur && !q) { cur = L; h += '<div class="lt">' + L + '</div>'; }
        h += '<div class="row" data-card="' + esc(c.p) + '" data-name="' + esc(c.n) + '"><div class="av">' + esc(initials(c.n)) + '</div><div class="m"><div class="t">' + esc(c.n) + '</div></div></div>';
      });
      return h + '</div>';
    }
    function viewFavs() {
      var h = '<div class="sc"><h1>Favorites</h1>';
      if (!favs.length) h += '<div class="empty">No favorites yet.<br>Open a contact and tap Favorite to add one.</div>';
      favs.forEach(function (f) { h += row(f.n, f.p, pretty(f.p), '<div class="info" data-info="' + esc(f.p) + '" data-name="' + esc(f.n) + '">&#9432;</div>'); });
      return h + '</div>';
    }
    function viewVm() {
      return '<div class="sc"><h1>Voicemail</h1><div class="empty">Android keeps voicemail with your carrier.<br><br><button data-vm="1" style="background:var(--tint);color:#fff;border-radius:12px;padding:10px 18px;font-weight:600">Call Voicemail</button></div></div>';
    }
    function viewCard() {
      var c = S.card, nm = c.n || pretty(c.p);
      return '<div class="hd"><span class="x" data-x="back">&#8249; Back</span><span class="r"></span></div><div class="sc"><div class="card"><div class="av">' + esc(c.n ? initials(c.n) : '#') + '</div><h2>' + esc(nm) + '</h2>' +
        '<div class="acts"><div data-do="msg">' + IC.msg + 'message</div><div data-do="call">' + IC.callb + 'call</div><div data-do="fav" class="' + (isFav(c.p) ? 'on' : '') + '">' + IC.fav + (isFav(c.p) ? 'unfavorite' : 'favorite') + '</div></div>' +
        '<div class="nl"><div class="row" data-do="call"><div class="m"><small>mobile</small><div class="t" style="font-weight:500;color:var(--tint)">' + esc(pretty(c.p)) + '</div></div></div></div></div></div>';
    }

    function render() {
      var body = '';
      if (S.card) { root.innerHTML = '<style>' + CSS + '</style><div class="root">' + viewCard() + '</div>'; bind(); return; }
      body = S.tab === 'keypad' ? '<div class="hd"><span class="x" data-x="close">Close</span><span class="r"></span></div>' + viewKeypad()
        : '<div class="hd"><span class="x" data-x="close">Close</span><span class="r"></span></div>' + (S.tab === 'recents' ? viewRecents() : S.tab === 'contacts' ? viewContacts() : S.tab === 'favs' ? viewFavs() : viewVm());
      var tabs = [['favs', 'Favorites', IC.star], ['recents', 'Recents', IC.clock], ['contacts', 'Contacts', IC.person], ['keypad', 'Keypad', IC.pad], ['vm', 'Voicemail', IC.vm]]
        .map(function (t) { return '<div class="tab ' + (S.tab === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[2] + t[1] + '</div>'; }).join('');
      root.innerHTML = '<style>' + CSS + '</style><div class="root">' + body + '<div class="tabs">' + tabs + '</div></div>';
      bind();
    }
    function q(sel) { return root.querySelectorAll(sel); }
    function each(sel, fn) { [].forEach.call(q(sel), fn); }
    function bind() {
      each('[data-tab]', function (e) { e.onclick = function () { S.tab = e.getAttribute('data-tab'); S.card = null; if (S.tab === 'recents' || S.tab === 'contacts') load(); render(); }; });
      each('[data-x]', function (e) { e.onclick = function () { if (e.getAttribute('data-x') === 'back') { S.card = null; render(); } else env.close(); }; });
      each('[data-k]', function (e) {
        var k = e.getAttribute('data-k'), t = null, long = false;
        function press() { S.typed += k; var n = root.getElementById ? root.getElementById('num') : root.querySelector('#num'); if (n) n.textContent = S.typed; refreshHit(); }
        e.addEventListener('pointerdown', function () { long = false; if (k === '0') t = setTimeout(function () { long = true; S.typed += '+'; var n = root.querySelector('#num'); if (n) n.textContent = S.typed; refreshHit(); }, 450); });
        e.addEventListener('pointerup', function () { if (t) { clearTimeout(t); t = null; } if (!long) press(); });
        e.addEventListener('pointerleave', function () { if (t) { clearTimeout(t); t = null; } });
        e.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      });
      each('[data-del]', function (e) { e.onclick = function () { S.typed = S.typed.slice(0, -1); render(); }; e.oncontextmenu = function (ev) { ev.preventDefault(); S.typed = ''; render(); }; });
      each('[data-dial]', function (e) { e.onclick = function () { if (S.typed) { place(S.typed); } else if (localLog[0]) { S.typed = localLog[0].p; render(); } }; });
      each('[data-addfav]', function (e) { e.onclick = function () { toggleFav({ n: '', p: S.typed }); env.toast && env.toast('Added to Favorites'); }; });
      each('[data-rec]', function (e) { e.onclick = function () { S.rec = e.getAttribute('data-rec'); render(); }; });
      each('[data-call]', function (e) { e.onclick = function () { place(e.getAttribute('data-call'), e.getAttribute('data-name')); }; });
      each('[data-info]', function (e) { e.onclick = function (ev) { ev.stopPropagation(); S.card = { p: e.getAttribute('data-info'), n: e.getAttribute('data-name') }; render(); }; });
      each('[data-card]', function (e) { e.onclick = function () { S.card = { p: e.getAttribute('data-card'), n: e.getAttribute('data-name') }; render(); }; });
      each('[data-perm]', function (e) { e.onclick = function () { if (A) A.requestPhonePerms(); }; });
      each('[data-vm]', function (e) { e.onclick = function () { if (A) A.dial('voicemail'); else env.toast && env.toast('Works inside the launcher app'); }; });
      each('[data-do]', function (e) {
        e.onclick = function () {
          var d = e.getAttribute('data-do'), c = S.card; if (!c) return;
          if (d === 'call') place(c.p, c.n); else if (d === 'msg') text(c.p); else if (d === 'fav') { toggleFav(c); render(); }
        };
      });
      var qi = root.querySelector('#q');
      if (qi) qi.oninput = function () { S.q = qi.value; var pos = qi.selectionStart; render(); var n = root.querySelector('#q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } };
    }
    function refreshHit() {
      var h = root.querySelector('.hit'); if (!h) return;
      var nm = S.typed ? nameFor(S.typed) : '';
      h.innerHTML = esc(nm) + (!nm && S.typed ? '<span data-addfav="1" style="cursor:pointer">Add to Favorites</span>' : '');
      var d = root.querySelector('.del'); if (d) d.innerHTML = S.typed ? '&#9003;' : '';
      each('[data-addfav]', function (e) { e.onclick = function () { toggleFav({ n: '', p: S.typed }); env.toast && env.toast('Added to Favorites'); }; });
    }

    load(); render();
    return {
      open: function (tab) { S.card = null; if (tab) S.tab = tab; load(); render(); },
      back: function () { if (S.card) { S.card = null; render(); return true; } return false; },
      depth: function () { return S.card ? 2 : 1; },
      refresh: function () { load(); render(); }
    };
  }
  window.PhoneUI = { mount: mount };
})();
