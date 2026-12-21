/* Phone app: Favorites, Recents, Contacts, Keypad, Voicemail (iOS style).
 *   PhoneUI.mount(host, env) -> { open(), back(), depth(), refresh() }
 *   env = { A, close(), active(), toast(msg) }   A = Android bridge (dial, sms, getContacts, getCallLog, phonePerms, requestPhonePerms)
 */
(function () {
  'use strict';
  var CSS = [
    ':host{display:block;position:absolute;inset:0;--bg:#fff;--bg2:#f2f2f7;--card:#fff;--text:#000;--sub:#8a8a8e;--line:rgba(60,60,67,.29);--tint:#007aff;--green:#34c759;--red:#ff3b30;--fill:rgba(118,118,128,.12);--key:#e5e5ea;--bar:rgba(249,249,249,.94)}',
    '@media (prefers-color-scheme:dark){:host{--bg:#000;--bg2:#000;--card:#1c1c1e;--text:#fff;--sub:#98989f;--line:rgba(84,84,88,.65);--fill:rgba(118,118,128,.24);--key:#333335;--bar:rgba(29,29,31,.94)}}',
    ':host{font:400 17px/1.3 -apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--text);background:var(--bg);-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}',
    '*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}svg{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.root{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;background:var(--bg)}',
    /* iOS 26 Liquid Glass (Exact mode): floating glass tab capsule, glass keys, glass search and nav buttons */
    ':host(.ex){--gl:linear-gradient(155deg,rgba(255,255,255,.55),rgba(255,255,255,.16) 50%,rgba(255,255,255,.32));--glb:rgba(255,255,255,.55);--rim:inset 0 1px 0 rgba(255,255,255,.9),inset 0 0 0 .75px rgba(255,255,255,.35),inset 0 -1px 0 rgba(255,255,255,.3),0 6px 20px rgba(0,0,0,.12)}',
    '@media (prefers-color-scheme:dark){:host(.ex){--gl:linear-gradient(155deg,rgba(120,120,128,.5),rgba(70,70,76,.22) 50%,rgba(110,110,118,.34));--rim:inset 0 1px 0 rgba(255,255,255,.4),inset 0 0 0 .75px rgba(255,255,255,.12),0 6px 20px rgba(0,0,0,.4)}}',
    ':host(.ex) .tabs{position:absolute;left:14px;right:14px;bottom:calc(10px + var(--hb,0px));border:0;border-radius:35px;padding:6px 6px 6px;background:var(--gl);-webkit-backdrop-filter:blur(22px) saturate(1.9);backdrop-filter:blur(22px) saturate(1.9);box-shadow:var(--rim)}',
    ':host(.ex) .tab{padding:6px 0 4px;border-radius:29px;font-size:10px;font-weight:500}:host(.ex) .tab svg{width:25px;height:25px;margin-bottom:2px}',
    ':host(.ex) .tab.on{background:rgba(120,120,128,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 0 0 .5px rgba(255,255,255,.2)}',
    ':host(.ex) .sc{padding-bottom:110px}',
    ':host(.ex) .hd .x,:host(.ex) .hd .r{min-width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:22px;padding:0 14px;background:var(--gl);-webkit-backdrop-filter:blur(18px) saturate(1.9);backdrop-filter:blur(18px) saturate(1.9);box-shadow:var(--rim);font-weight:500}',
    ':host(.ex) .hd .x[data-x="close"],:host(.ex) .hd .r:empty,:host(.ex) .hd .x:empty{display:none}',
    ':host(.ex) .srch{height:44px;border-radius:22px;padding:0 14px;background:var(--gl);-webkit-backdrop-filter:blur(18px) saturate(1.9);backdrop-filter:blur(18px) saturate(1.9);box-shadow:var(--rim)}',
    ':host(.ex) .seg{border-radius:22px;padding:3px;background:var(--gl);box-shadow:var(--rim);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}:host(.ex) .seg div{border-radius:19px}:host(.ex) .seg div.on{background:rgba(255,255,255,.9);box-shadow:0 2px 8px rgba(0,0,0,.15),inset 0 1px 0 #fff}',
    ':host(.ex) .k{background:var(--gl);-webkit-backdrop-filter:blur(16px) saturate(1.8);backdrop-filter:blur(16px) saturate(1.8);box-shadow:var(--rim)}:host(.ex) .k:active{background:rgba(120,120,128,.4)}',
    ':host(.ex) .call{background:linear-gradient(155deg,#5fe07f,#2fb24f);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.7),inset 0 0 0 .75px rgba(255,255,255,.3),0 8px 22px rgba(52,199,89,.4)}',
    ':host(.ex) .acts div{border-radius:22px;background:var(--gl);-webkit-backdrop-filter:blur(16px) saturate(1.8);backdrop-filter:blur(16px) saturate(1.8);box-shadow:var(--rim)}',
    ':host(.ex) .kp{padding-bottom:112px}',
    '.hd{flex:none;position:relative;display:flex;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 16px 0;min-height:54px;z-index:2}',
    '.hd .x[data-x="close"]{display:none}.hd .r{margin-left:auto}',
    '.hd .x,.hd .r{color:var(--tint);font-size:17px;cursor:pointer;min-width:44px;padding:8px 0}.hd .r{text-align:right}.hd .r svg{width:22px;height:22px;vertical-align:middle}',
    '.hd .tt{position:absolute;left:84px;right:84px;text-align:center;font-weight:600;opacity:0;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hd::after{content:"";position:absolute;left:0;right:0;bottom:0;height:.5px;background:var(--line);opacity:var(--hp,0)}',
    '.sc{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 0 20px;-webkit-overflow-scrolling:touch;position:relative}',
    'h1{font-size:34px;font-weight:700;letter-spacing:.37px;margin:0 16px 8px;line-height:41px}',
    '.tabs{flex:none;display:flex;border-top:.5px solid var(--line);background:var(--bar);-webkit-backdrop-filter:blur(24px) saturate(1.8);backdrop-filter:blur(24px) saturate(1.8);padding:7px 0 calc(22px + env(safe-area-inset-bottom))}',
    '.tab{flex:1;text-align:center;font-size:10px;color:var(--sub);cursor:pointer;letter-spacing:.1px}.tab svg{display:block;margin:0 auto 3px;width:27px;height:27px}.tab.on{color:var(--tint)}.tab.on svg{stroke-width:2.2}.tab.on svg.fl{fill:currentColor}',
    '.seg{display:flex;background:var(--fill);border-radius:9px;padding:2px;width:164px;margin:0 auto}.seg div{flex:1;text-align:center;padding:5px 0;border-radius:7px;font-size:13px;font-weight:600;cursor:pointer}.seg div.on{background:var(--card);box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)}',
    '.row{display:flex;align-items:center;gap:10px;padding:0 16px;min-height:60px;position:relative;cursor:pointer;background:var(--bg)}.row::after{content:"";position:absolute;left:16px;right:0;bottom:0;height:.5px;background:var(--line)}.row:active{background:var(--bg2)}',
    '.row.cr{min-height:44px}.m{flex:1;min-width:0}.t{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.t.miss{color:var(--red)}.s{color:var(--sub);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:4px}.s svg{width:11px;height:11px;flex:none;fill:currentColor;stroke:none}.d{color:var(--sub);font-size:15px;flex:none}',
    '.info{color:var(--tint);flex:none;padding:6px 0 6px 6px;display:flex}.info svg{width:24px;height:24px}',
    '.rm{width:22px;height:22px;border-radius:50%;background:var(--red);color:#fff;display:grid;place-items:center;flex:none;font-size:18px;line-height:20px}',
    '.lt{background:var(--bg2);color:var(--text);font-weight:600;font-size:15px;padding:3px 16px;position:sticky;top:0;z-index:1;border-bottom:.5px solid var(--line)}@media (prefers-color-scheme:dark){.lt{background:#1c1c1e}}',
    '.idx{position:absolute;right:2px;top:150px;display:flex;flex-direction:column;align-items:center;font-size:11px;font-weight:600;color:var(--tint);z-index:3;line-height:1.3}.idx span{padding:0 5px;cursor:pointer}',
    '.srch{display:flex;align-items:center;gap:6px;margin:4px 16px 10px;height:36px;border-radius:10px;background:var(--fill);padding:0 8px;color:var(--sub)}.srch svg{width:16px;height:16px;flex:none}.srch input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--text);font:inherit;user-select:text;-webkit-user-select:text}',
    '.bn{background:var(--bg2);border-radius:14px;padding:12px 14px;margin:6px 16px 12px;font-size:14px;color:var(--text)}.bn button{display:block;margin-top:8px;background:var(--tint);color:#fff;border-radius:10px;padding:8px 14px;font-weight:600}',
    '.empty{text-align:center;color:var(--sub);padding:90px 30px;line-height:1.4;font-size:22px;font-weight:600}.empty small{display:block;font-size:15px;font-weight:400;margin-top:6px}',
    '.kp{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;padding:0 24px 12px}',
    '.num{font-size:38px;font-weight:300;min-height:46px;letter-spacing:.3px;max-width:100%;overflow:hidden;white-space:nowrap;text-align:center}',
    '.hit{color:var(--tint);font-size:16px;min-height:22px;margin-bottom:12px}',
    '.pad{display:grid;grid-template-columns:repeat(3,min(75px,19.5vw));gap:14px 18px}',
    '.k{width:min(75px,19.5vw);height:min(75px,19.5vw);border-radius:50%;background:var(--key);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:background .1s}.k:active{background:var(--sub)}.k b{font-size:36px;font-weight:300;line-height:36px}.k i{font-style:normal;font-size:10px;font-weight:700;letter-spacing:2px;color:var(--text);min-height:12px;line-height:12px}',
    '.call{width:min(75px,19.5vw);height:min(75px,19.5vw);border-radius:50%;background:var(--green);display:flex;align-items:center;justify-content:center;cursor:pointer}.call:active{filter:brightness(.85)}.call svg{width:34px;height:34px}',
    '.del{width:min(75px,19.5vw);height:min(75px,19.5vw);display:flex;align-items:center;justify-content:center;color:var(--text);cursor:pointer}.del svg{width:30px;height:30px}',
    '.card{padding:6px 0 20px;text-align:center}.card .av{width:100px;height:100px;font-size:40px;margin:0 auto 10px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:500;background:linear-gradient(180deg,#a5a8b0,#82858d);color:#fff}.card h2{font-size:28px;font-weight:700;margin-bottom:16px;padding:0 16px}',
    '.acts{display:flex;gap:8px;justify-content:center;padding:0 16px;margin-bottom:16px}.acts div{flex:1;max-width:84px;padding:10px 0 8px;border-radius:12px;background:var(--bg2);font-size:11px;color:var(--tint);cursor:pointer}.acts div svg{display:block;margin:0 auto 4px;width:24px;height:24px}.acts div.off{opacity:.4}',
    '.nl{background:var(--bg2);border-radius:12px;margin:0 16px 14px;text-align:left;overflow:hidden}.nl .row{background:transparent;min-height:56px}.nl .row:last-child::after{display:none}.nl small{display:block;color:var(--sub);font-size:13px}',
    '.nl .lk{color:var(--tint);padding:14px 16px;position:relative;cursor:pointer}.nl .lk+.lk::before{content:"";position:absolute;left:16px;right:0;top:0;height:.5px;background:var(--line)}.nl .lk.rd{color:var(--red)}'
  ].join('\n');
  var IC = {
    star: '<svg class="fl" viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.8 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r=".6" style="fill:currentColor"/></svg>',
    ph: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11 11 0 003.5.56 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.2.2 2.4.56 3.5a1 1 0 01-.25 1z"/></svg>',
    mag: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>',
    delk: '<svg viewBox="0 0 24 24"><path d="M9 5h10a2 2 0 012 2v10a2 2 0 01-2 2H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>',
    video: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    person: '<svg class="fl" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    pad: '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><circle cx="6" cy="5" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="18" cy="5" r="1.4"/><circle cx="6" cy="11" r="1.4"/><circle cx="12" cy="11" r="1.4"/><circle cx="18" cy="11" r="1.4"/><circle cx="6" cy="17" r="1.4"/><circle cx="12" cy="17" r="1.4"/><circle cx="18" cy="17" r="1.4"/><circle cx="12" cy="22" r="1.4"/></svg>',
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

    function head(left, mid, right) {
      return '<div class="hd"><span class="x" data-x="' + (left ? left[1] : 'close') + '">' + (left ? left[0] : '') + '</span>' + (mid || '') + '<span class="r" data-r="' + (right ? right[1] : '') + '">' + (right ? right[0] : '') + '</span></div>';
    }
    function permBanner(kind, text) {
      if (!A || S.perms[kind]) return '';
      return '<div class="bn">' + text + '<button data-perm="1">Allow</button></div>';
    }
    function fmtName(n) {
      var p = String(n || '').trim().split(/\s+/);
      if (p.length < 2) return esc(n);
      return esc(p.slice(0, -1).join(' ')) + ' <b>' + esc(p[p.length - 1]) + '</b>';
    }
    function row(n, p, sub, extra, cls, pre) {
      var nm = n || pretty(p) || 'Unknown';
      return '<div class="row" data-call="' + esc(p) + '" data-name="' + esc(n) + '"><div class="m"><div class="t ' + (cls || '') + '">' + esc(nm) + '</div><div class="s">' + (pre || '') + esc(sub || '') + '</div></div>' + (extra || '') + '</div>';
    }
    function infoBtn(p, n) { return '<div class="info" data-info="' + esc(p) + '" data-name="' + esc(n) + '" role="button" aria-label="Info">' + IC.info + '</div>'; }

    function viewKeypad() {
      var hit = S.typed ? nameFor(S.typed) : '';
      var h = '<div class="kp"><div class="num" id="num">' + esc(S.typed) + '</div><div class="hit">' + esc(hit) + (!hit && S.typed ? '<span data-addfav="1" style="cursor:pointer">Add to Favorites</span>' : '') + '</div><div class="pad">';
      KEYS.forEach(function (k) { h += '<div class="k" data-k="' + k[0] + '" role="button" aria-label="' + k[0] + '"><b>' + (k[0] === '*' ? '&#10033;' : k[0]) + '</b><i>' + k[1] + '</i></div>'; });
      h += '<div></div><div class="call" data-dial="1" role="button" aria-label="Call">' + IC.call + '</div><div class="del" data-del="1" role="button" aria-label="Delete">' + (S.typed ? IC.delk : '') + '</div></div></div>';
      return h;
    }
    function viewRecents() {
      var list = S.log.filter(function (c) { return S.rec === 'all' || c.t === 3; });
      var h = '<div class="sc"><h1>Recents</h1>' + permBanner('calllog', 'Allow Phone to show your call history.');
      if (!list.length) h += '<div class="empty">No Recents</div>';
      list.forEach(function (c) {
        var nm = c.n || nameFor(c.p), kind = nm ? 'mobile' : 'unknown';
        h += row(nm, c.p, kind, '<div class="d">' + when(c.d) + '</div>' + infoBtn(c.p, nm), c.t === 3 ? 'miss' : '', c.t === 2 ? IC.ph.replace('<svg', '<svg style="fill:currentColor;stroke:none"') : '');
      });
      return h + '</div>';
    }
    function viewContacts() {
      var q = S.q.trim().toLowerCase(), list = S.contacts.filter(function (c) { return !q || c.n.toLowerCase().indexOf(q) >= 0 || digits(c.p).indexOf(digits(q) || '\u0000') >= 0; });
      list = list.slice().sort(function (a, b) { return a.n.localeCompare(b.n); });
      var h = '<div class="sc" id="scr"><h1>Contacts</h1><div class="srch">' + IC.mag + '<input id="q" placeholder="Search" value="' + esc(S.q) + '" autocomplete="off"></div>' + permBanner('contacts', 'Allow Phone to show your contacts.');
      if (S.pick) h += '<div class="bn">Choose a contact to add to Favorites.</div>';
      if (!list.length) h += '<div class="empty">' + (A && !S.perms.contacts ? '' : 'No Contacts') + '</div>';
      var cur = '', letters = [];
      list.forEach(function (c) {
        var L = /[a-z]/i.test(c.n.charAt(0)) ? c.n.charAt(0).toUpperCase() : '#';
        if (L !== cur && !q) { cur = L; letters.push(L); h += '<div class="lt" data-L="' + L + '">' + L + '</div>'; }
        h += '<div class="row cr" data-card="' + esc(c.p) + '" data-name="' + esc(c.n) + '"><div class="m"><div class="t">' + fmtName(c.n) + '</div></div></div>';
      });
      if (letters.length > 3) h += '<div class="idx">' + letters.map(function (L) { return '<span data-gl="' + L + '">' + L + '</span>'; }).join('') + '</div>';
      return h + '</div>';
    }
    function viewFavs() {
      var h = '<div class="sc"><h1>Favorites</h1>';
      if (!favs.length) h += '<div class="empty">No Favorites<small>Tap + to add a contact to Favorites.</small></div>';
      favs.forEach(function (f) { h += row(f.n, f.p, 'mobile', infoBtn(f.p, f.n)); });
      return h + '</div>';
    }
    function viewVm() {
      return '<div class="sc"><h1>Voicemail</h1><div class="empty" style="padding-top:110px">No Voicemail<small>Your carrier keeps your voicemail.</small><button data-vm="1" style="color:var(--tint);font-size:17px;font-weight:400;margin-top:22px">Call Voicemail</button></div></div>';
    }
    function viewCard() {
      var c = S.card, nm = c.n || pretty(c.p), on = isFav(c.p);
      return head(['&#8249; ' + (S.from || 'Contacts'), 'back'], '', null) + '<div class="sc"><div class="card"><div class="av">' + esc(c.n ? initials(c.n) : '#') + '</div><h2>' + esc(nm) + '</h2>' +
        '<div class="acts"><div data-do="msg" role="button">' + IC.msg + 'message</div><div data-do="call" role="button">' + IC.callb + 'call</div><div class="off">' + IC.video + 'video</div><div class="off">' + IC.mail + 'mail</div></div>' +
        '<div class="nl"><div class="row" data-do="call"><div class="m"><small>mobile</small><div class="t" style="color:var(--tint)">' + esc(pretty(c.p)) + '</div></div></div></div>' +
        '<div class="nl"><div class="lk" data-do="msg">Send Message</div><div class="lk" data-do="fav">' + (on ? 'Remove from Favorites' : 'Add to Favorites') + '</div></div></div></div>';
    }

    function render() {
      if (S.card) { root.innerHTML = '<style>' + CSS + '</style><div class="root">' + viewCard() + '</div>'; bind(); return; }
      try { host.classList.toggle('ex', localStorage.getItem('p18.exact') === '1'); } catch (e) {}
      var t = S.tab, hd = '', body;
      if (t === 'keypad') body = viewKeypad();
      else if (t === 'recents') { hd = head(null, '<div class="seg" style="position:absolute;left:50%;margin-left:-82px;top:calc(12px + env(safe-area-inset-top))"><div data-rec="all" class="' + (S.rec === 'all' ? 'on' : '') + '">All</div><div data-rec="miss" class="' + (S.rec === 'miss' ? 'on' : '') + '">Missed</div></div>', null); body = viewRecents(); }
      else if (t === 'contacts') { hd = head(null, '<span class="tt">Contacts</span>', null); body = viewContacts(); }
      else if (t === 'favs') { hd = head(null, '<span class="tt">Favorites</span>', ['<svg viewBox="0 0 24 24" style="width:24px;height:24px"><path d="M12 5v14M5 12h14"/></svg>', 'plus']); body = viewFavs(); }
      else { hd = head(null, '<span class="tt">Voicemail</span>', null); body = viewVm(); }
      var tabs = [['favs', 'Favorites', IC.star], ['recents', 'Recents', IC.clock], ['contacts', 'Contacts', IC.person], ['keypad', 'Keypad', IC.pad], ['vm', 'Voicemail', IC.vm]]
        .map(function (x) { return '<div class="tab ' + (t === x[0] ? 'on' : '') + '" data-tab="' + x[0] + '" role="button" aria-label="' + x[1] + '">' + x[2] + x[1] + '</div>'; }).join('');
      root.innerHTML = '<style>' + CSS + '</style><div class="root">' + hd + body + '<div class="tabs">' + tabs + '</div></div>';
      bind();
    }
    function q(sel) { return root.querySelectorAll(sel); }
    function each(sel, fn) { [].forEach.call(q(sel), fn); }
    function bind() {
      each('[data-tab]', function (e) { e.onclick = function () { S.tab = e.getAttribute('data-tab'); S.card = null; S.pick = false; if (S.tab === 'recents' || S.tab === 'contacts') load(); render(); }; });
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
      each('[data-info]', function (e) { e.onclick = function (ev) { ev.stopPropagation(); S.from = S.tab === 'recents' ? 'Recents' : S.tab === 'favs' ? 'Favorites' : 'Contacts'; S.card = { p: e.getAttribute('data-info'), n: e.getAttribute('data-name') }; render(); }; });
      each('[data-card]', function (e) { e.onclick = function () {
        var c = { p: e.getAttribute('data-card'), n: e.getAttribute('data-name') };
        if (S.pick) { if (!isFav(c.p)) toggleFav(c); S.pick = false; S.tab = 'favs'; render(); return; }
        S.from = 'Contacts'; S.card = c; render();
      }; });
      each('[data-r="plus"]', function (e) { e.onclick = function () { S.pick = true; S.tab = 'contacts'; load(); render(); }; });
      each('[data-gl]', function (e) { e.onclick = function () { var t = root.querySelector('[data-L="' + e.getAttribute('data-gl') + '"]'); if (t) t.scrollIntoView(); }; });
      var scr = root.querySelector('.sc'), hdr = root.querySelector('.hd'), ttl = root.querySelector('.hd .tt');
      if (scr && hdr && ttl) scr.addEventListener('scroll', function () { var p = Math.max(0, Math.min(1, (scr.scrollTop - 28) / 16)); hdr.style.setProperty('--hp', p); ttl.style.opacity = p; }, { passive: true });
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
      var d = root.querySelector('.del'); if (d) d.innerHTML = S.typed ? IC.delk : '';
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
