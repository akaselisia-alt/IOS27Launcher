/* Safari (iOS layout): bottom address bar + toolbar, start page, tab switcher, bookmarks, reading list, history.
 * Web pages are drawn by a native WebView (Android.safari bridge) placed between the two bars. Registers itself with BuiltinUI. */
(function () {
  'use strict';
  var HOME_H = 22, TOP = 54, BAR_FULL = 66 + 49, BAR_MINI = 40;
  var ENG = { google: ['Google', 'https://www.google.com/search?q='], ddg: ['DuckDuckGo', 'https://duckduckgo.com/?q='], bing: ['Bing', 'https://www.bing.com/search?q='] };
  var FAV0 = [['Google', 'https://www.google.com', '#4285F4', 'G'], ['YouTube', 'https://m.youtube.com', '#FF0033', '\u25B6'], ['Wikipedia', 'https://en.m.wikipedia.org', '#6D6D72', 'W'], ['DuckDuckGo', 'https://duckduckgo.com', '#DE5833', 'D'],
    ['GitHub', 'https://github.com', '#24292F', 'G'], ['Reddit', 'https://www.reddit.com', '#FF4500', 'R'], ['BBC News', 'https://www.bbc.com/news', '#BB1919', 'B'], ['Weather', 'https://weather.com', '#2A7DE1', 'W']];
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('saf.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('saf.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nat(c, a, b) { try { if (window.Android && window.Android.safari) window.Android.safari(c, a == null ? '' : String(a), b == null ? '' : String(b)); } catch (e) {} }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, '').replace(/^m\./, ''); } catch (e) { return u; } }

  var CSS = '.sf{position:absolute;inset:0;--bg:#f2f2f7;--card:#fff;--ink:#000;--sub:#6d6d72;--line:rgba(60,60,67,.2);--fill:rgba(118,118,128,.12);--bar:rgba(249,249,249,.94);--tint:#007aff;color:var(--ink);background:var(--bg)}' +
    '@media (prefers-color-scheme:dark){.sf{--bg:#000;--card:#1c1c1e;--ink:#fff;--sub:#98989f;--line:rgba(84,84,88,.6);--fill:rgba(118,118,128,.24);--bar:rgba(29,29,31,.94)}}' +
    '.sf button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}.sf svg{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.sf-st{position:absolute;left:0;right:0;top:' + TOP + 'px;bottom:var(--bh,0px);overflow-y:auto;overscroll-behavior:contain;padding:8px 20px 20px}' +
    '.sf h2{font-size:22px;font-weight:700;margin:14px 0 12px}.sf-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 8px}' +
    '.sf-fav{text-align:center;font-size:11px;color:var(--sub);cursor:pointer;min-width:0}.sf-fav i{display:grid;place-items:center;width:60px;height:60px;margin:0 auto 6px;border-radius:14px;color:#fff;font:700 26px/1 -apple-system,Roboto,sans-serif;font-style:normal;box-shadow:0 1px 3px rgba(0,0,0,.18)}.sf-fav span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.sf-list{background:var(--card);border-radius:14px;overflow:hidden}.sf-row{display:flex;align-items:center;gap:12px;padding:10px 16px;position:relative;cursor:pointer;min-height:52px}.sf-row+.sf-row::before{content:"";position:absolute;left:16px;right:0;top:0;height:.5px;background:var(--line)}.sf-row b{display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-row small{display:block;color:var(--sub);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-row .m{flex:1;min-width:0}.sf-row svg{width:20px;height:20px;color:var(--sub);flex:none}' +
    '.sf-bar{position:absolute;left:0;right:0;bottom:0;padding:8px 12px calc(' + HOME_H + 'px);background:var(--bar);-webkit-backdrop-filter:blur(24px) saturate(1.8);backdrop-filter:blur(24px) saturate(1.8);border-top:.5px solid var(--line);z-index:5;transition:padding .2s}' +
    '.sf-pill{position:relative;height:50px;border-radius:14px;background:var(--fill);display:flex;align-items:center;overflow:hidden;transition:height .2s}.sf-pill .aa{width:48px;text-align:center;font-size:15px;flex:none}.sf-pill .h{flex:1;text-align:center;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;justify-content:center;gap:5px;min-width:0}.sf-pill .h.ph{color:var(--sub)}.sf-pill .h svg{width:11px;height:11px;flex:none}.sf-pill .rl{width:48px;text-align:center;font-size:20px;flex:none}.sf-pill .rl svg{width:18px;height:18px}' +
    '.sf-pg{position:absolute;left:0;bottom:0;height:2px;background:var(--tint);width:0;transition:width .2s}' +
    '.sf-tool{display:flex;justify-content:space-around;height:49px;align-items:center;margin-top:2px;transition:height .2s,opacity .2s,margin .2s}.sf-tool button{width:60px;height:44px;display:grid;place-items:center;color:var(--tint)}.sf-tool button[disabled]{color:var(--sub);opacity:.45;cursor:default}.sf-tool svg{width:24px;height:24px}' +
    '.sf.mini .sf-tool{height:0;opacity:0;margin:0;overflow:hidden;pointer-events:none}.sf.mini .sf-pill{height:34px}.sf.mini .sf-pill .h{font-size:14px}.sf.mini .sf-bar{padding-top:4px;padding-bottom:' + HOME_H + 'px}.sf.mini .aa,.sf.mini .rl{opacity:.7}' +
    '.sf-ov{position:absolute;inset:0;z-index:8;background:var(--bg);display:none}.sf-ov.on{display:block}' +
    '.sf-ed{display:none}.sf-ed.on{display:flex;flex-direction:column}.sf-ed .res{flex:1;overflow-y:auto;padding:' + TOP + 'px 16px 12px}.sf-ed .in{flex:none;display:flex;align-items:center;gap:10px;padding:8px 12px calc(' + HOME_H + 'px);background:var(--bar);border-top:.5px solid var(--line)}.sf-ed input{flex:1;min-width:0;height:44px;border:0;outline:0;border-radius:12px;background:var(--fill);color:var(--ink);font:inherit;font-size:17px;padding:0 12px;user-select:text;-webkit-user-select:text}.sf-ed .cx{color:var(--tint);font-size:17px;flex:none}' +
    '.sf-tv{overflow-y:auto;padding:' + (TOP + 4) + 'px 14px 90px}.sf-tc{display:grid;grid-template-columns:1fr 1fr;gap:14px}.sf-t{position:relative;border-radius:14px;overflow:hidden;background:var(--card);aspect-ratio:3/4.1;box-shadow:0 1px 4px rgba(0,0,0,.2);cursor:pointer;display:flex;flex-direction:column}.sf-t.cur{outline:3px solid var(--tint)}.sf-t .th{display:flex;align-items:center;gap:6px;padding:7px 8px;font-size:13px;font-weight:600;background:var(--card);border-bottom:.5px solid var(--line)}.sf-t .th span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-t .th button{width:22px;height:22px;border-radius:50%;background:var(--fill);font-size:11px;color:var(--sub)}.sf-t .im{flex:1;background:var(--bg) center top/cover no-repeat}' +
    '.sf-tb{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;padding:8px 22px calc(' + HOME_H + 'px);background:var(--bar);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);border-top:.5px solid var(--line)}.sf-tb button{color:var(--tint);font-size:17px;min-width:44px;height:44px}.sf-tb button svg{width:26px;height:26px}.sf-tb span{font-weight:600;font-size:15px}' +
    '.sf-sh{background:rgba(0,0,0,.35);z-index:9}.sf-sh .pn{position:absolute;left:0;right:0;bottom:0;max-height:78%;overflow-y:auto;background:var(--bg);border-radius:20px 20px 0 0;padding:8px 16px calc(' + (HOME_H + 12) + 'px);animation:sfup .42s cubic-bezier(.32,.72,0,1)}.sf-sh .gr{width:36px;height:5px;border-radius:3px;background:var(--line);margin:4px auto 12px}' +
    '@keyframes sfup{from{transform:translateY(100%)}to{transform:none}}.sf-seg{display:flex;background:var(--fill);border-radius:9px;padding:2px;margin:0 0 12px}.sf-seg div{flex:1;text-align:center;padding:6px 0;border-radius:7px;font-size:13px;font-weight:600;cursor:pointer}.sf-seg div.on{background:var(--card);box-shadow:0 1px 3px rgba(0,0,0,.15)}' +
    '.sf-act{background:var(--card);border-radius:14px;overflow:hidden;margin-bottom:12px}.sf-act div{padding:15px 18px;font-size:17px;position:relative;cursor:pointer;display:flex;justify-content:space-between;align-items:center}.sf-act div+div::before{content:"";position:absolute;left:18px;right:0;top:0;height:.5px;background:var(--line)}.sf-act svg{width:20px;height:20px}' +
    '.sf-tt{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);background:rgba(40,40,44,.95);color:#fff;border-radius:14px;padding:10px 16px;font-size:14px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:20}.sf-tt.on{opacity:1}.sf .empty{text-align:center;color:var(--sub);padding:36px 10px}';

  var IC = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', fwd: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/></svg>',
    tabs: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 5.5V5a1.5 1.5 0 00-1.5-1.5H5A1.5 1.5 0 003.5 5v9.5A1.5 1.5 0 005 16h.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', rl: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 11-2.4-5.7M20 4v5h-5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', lock: '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M7 10V8a5 5 0 0110 0v2h1a1 1 0 011 1v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a1 1 0 011-1zm2 0h6V8a3 3 0 00-6 0z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>', clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>', star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.8 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/></svg>',
    glasses: '<svg viewBox="0 0 24 24"><circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 14h4M3 14l2-7h3M21 14l-2-7h-3"/></svg>'
  };

  /* ---- state that outlives the app window ---- */
  var S = { tabs: [], cur: 0, thumbs: {}, booted: false, mini: false, ui: null };
  window.onSafari = function (o) {
    S.tabs = o.tabs || []; S.cur = o.cur || 0;
    var t = curTab();
    if (t && t.p === 100 && t.url && /^https?:/.test(t.url)) addHist(t);
    store.set('tabs', S.tabs.map(function (x) { return x.url; }));
    if (S.ui) S.ui.sync();
  };
  window.onSafariThumbs = function (o) { S.thumbs = o || {}; if (S.ui) S.ui.thumbs(); };
  window.onSafariScroll = function (d) { if (S.ui) S.ui.mini(d > 0); };
  function curTab() { for (var i = 0; i < S.tabs.length; i++) if (S.tabs[i].id === S.cur) return S.tabs[i]; return null; }
  function addHist(t) {
    var h = store.get('hist', []);
    if (h[0] && h[0].u === t.url) { h[0].t = t.title || h[0].t; store.set('hist', h); return; }
    h.unshift({ u: t.url, t: t.title || host(t.url), at: Date.now() }); store.set('hist', h.slice(0, 300));
  }
  function boot() {
    if (S.booted) return; S.booted = true;
    var saved = store.get('tabs', []).filter(function (u) { return u && /^https?:/.test(u); });
    if (!saved.length) { nat('new', ''); return; }
    saved.forEach(function (u) { nat('new', u); });
  }
  function favs() { return store.get('favs', null) || FAV0; }
  function toUrl(q) {
    q = (q || '').trim(); if (!q) return '';
    if (/^https?:\/\//i.test(q)) return q;
    if (!/\s/.test(q) && /^[^\s\/]+\.[a-z]{2,}([\/:?#].*)?$/i.test(q)) return 'https://' + q;
    if (/^localhost(:\d+)?(\/.*)?$/.test(q)) return 'http://' + q;
    return (ENG[store.get('eng', 'google')] || ENG.google)[1] + encodeURIComponent(q);
  }

  function build(w) {
    var root = w.getRootNode();
    var st = document.createElement('style'); st.textContent = CSS; w.appendChild(st);
    var topSpacer = w.querySelector('.top'); if (topSpacer) topSpacer.style.background = 'var(--bg,#f2f2f7)';
    var sf = document.createElement('div'); sf.className = 'sf'; w.appendChild(sf);
    sf.innerHTML = '<div class="sf-st" id="st"></div>' +
      '<div class="sf-ov sf-tv" id="tv"></div>' +
      '<div class="sf-ov sf-ed" id="ed"><div class="res" id="res"></div><form class="in" id="fm" autocomplete="off"><input id="ai" type="text" placeholder="Search or enter website name" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="button" class="cx" id="cx">Cancel</button></form></div>' +
      '<div class="sf-ov sf-sh" id="sh"></div>' +
      '<div class="sf-bar" id="bar"><div class="sf-pill" id="pill"><span class="aa" id="aa">aA</span><span class="h ph" id="h">Search or enter website name</span><span class="rl" id="rl"></span><i class="sf-pg" id="pg"></i></div>' +
      '<div class="sf-tool" id="tl"><button id="bk" aria-label="Back">' + IC.back + '</button><button id="fw" aria-label="Forward">' + IC.fwd + '</button><button id="sr" aria-label="Share">' + IC.share + '</button><button id="bm" aria-label="Bookmarks">' + IC.book + '</button><button id="tb" aria-label="Tabs">' + IC.tabs + '</button></div></div><div class="sf-tt" id="tt"></div>';
    function $(s) { return sf.querySelector(s); }
    var mode = 'start', sheetKind = null, ttT = 0;
    function toast(t) { var e = $('#tt'); e.textContent = t; e.classList.add('on'); clearTimeout(ttT); ttT = setTimeout(function () { e.classList.remove('on'); }, 1600); }
    function barH() { return S.mini ? BAR_MINI + HOME_H : BAR_FULL + HOME_H - 8; }
    var shown = -1, anim = 0;
    function layout(animate) {
      var to = (mode === 'page') ? barH() : barH(), from = shown < 0 ? to : shown;
      sf.style.setProperty('--bh', to + 'px');
      cancelAnimationFrame(anim);
      if (!animate || from === to) { shown = to; nat('layout', TOP, to); return; }
      var t0 = performance.now();
      (function step(t) { var p = Math.min(1, (t - t0) / 200), e = 1 - Math.pow(1 - p, 3); shown = Math.round(from + (to - from) * e); nat('layout', TOP, shown); if (p < 1) anim = requestAnimationFrame(step); })(t0);
    }
    function showNative() { var on = mode === 'page'; nat(on ? 'show' : 'hide'); if (on) layout(false); }
    function setMode(m) { mode = m; $('#st').style.display = m === 'start' ? '' : 'none'; showNative(); }

    /* ---- start page ---- */
    function favGrid(fn) {
      return '<div class="sf-grid">' + favs().map(function (f, i) { return '<div class="sf-fav" data-f="' + i + '" role="button" aria-label="' + esc(f[0]) + '"><i style="background:' + f[2] + '">' + esc(f[3]) + '</i><span>' + esc(f[0]) + '</span></div>'; }).join('') + '</div>';
    }
    function bindFavs(el) {
      [].forEach.call(el.querySelectorAll('[data-f]'), function (e) {
        var i = +e.getAttribute('data-f'), tm = 0, lp = false;
        e.addEventListener('pointerdown', function () { lp = false; tm = setTimeout(function () { lp = true; if (favs().length > 1 && confirm('Remove "' + favs()[i][0] + '" from Favorites?')) { var a = favs().slice(); a.splice(i, 1); store.set('favs', a); drawStart(); } }, 600); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { e.addEventListener(n, function () { clearTimeout(tm); }); });
        e.addEventListener('click', function () { if (!lp) go(favs()[i][1]); });
      });
    }
    function drawStart() {
      var rl = store.get('rl', []), h = '<h2 style="margin-top:6px">Favorites</h2>' + favGrid();
      if (rl.length) h += '<h2 style="margin-top:26px">Reading List</h2><div class="sf-list">' + rl.map(function (r, i) { return '<div class="sf-row" data-r="' + i + '">' + IC.glasses + '<div class="m"><b>' + esc(r.t) + '</b><small>' + esc(host(r.u)) + '</small></div></div>'; }).join('') + '</div>';
      var st = $('#st'); st.innerHTML = h; bindFavs(st);
      [].forEach.call(st.querySelectorAll('[data-r]'), function (e) { e.onclick = function () { go(store.get('rl', [])[+e.getAttribute('data-r')].u); }; });
    }

    /* ---- navigation ---- */
    function go(url) {
      var u = toUrl(url); if (!u) return;
      closeOv(); if (!curTab()) { nat('new', u); } else nat('load', u);
      mode = 'page'; setMode('page'); sync();
    }
    function sync() {
      var t = curTab(), url = t ? t.url : '';
      if (S.ui !== api) return;
      if (mode === 'page' && !url) setMode('start'); else if (mode === 'start' && url) setMode('page');
      var h = $('#h'); h.classList.toggle('ph', !url);
      h.innerHTML = url ? (/^https:/.test(url) ? IC.lock : '') + '<span>' + esc(host(url)) + '</span>' : 'Search or enter website name';
      var loading = t && t.p < 100 && url;
      $('#rl').innerHTML = url ? (loading ? IC.x : IC.rl) : '';
      $('#pg').style.width = loading ? t.p + '%' : '0';
      $('#bk').disabled = !(t && (t.b || false)); $('#fw').disabled = !(t && t.f);
      $('#sr').disabled = !(url && /^https?:/.test(url)); 
    }
    function openEdit() {
      var t = curTab(); $('#ed').classList.add('on'); nat('hide');
      var inp = $('#ai'); inp.value = t && t.url ? t.url : ''; renderRes(inp.value === (t && t.url) ? '' : inp.value);
      setTimeout(function () { inp.focus(); try { inp.select(); } catch (e) {} }, 60);
    }
    function closeOv() { ['ed', 'tv', 'sh'].forEach(function (id) { $('#' + id).classList.remove('on'); }); var a = $('#ai'); if (a) a.blur(); sheetKind = null; showNative(); }
    function renderRes(q) {
      q = (q || '').trim(); var r = $('#res'), h = '';
      if (!q) h = '<h2 style="margin-top:6px">Favorites</h2>' + favGrid();
      else {
        var u = toUrl(q), isUrl = u.indexOf((ENG[store.get('eng', 'google')] || ENG.google)[1]) !== 0, rows = [];
        if (isUrl) rows.push(['globe', host(u), 'Go to ' + u, u]);
        rows.push(['search', q, (ENG[store.get('eng', 'google')] || ENG.google)[0] + ' Search', (ENG[store.get('eng', 'google')] || ENG.google)[1] + encodeURIComponent(q)]);
        store.get('hist', []).filter(function (x) { return (x.t + ' ' + x.u).toLowerCase().indexOf(q.toLowerCase()) >= 0; }).slice(0, 5).forEach(function (x) { rows.push(['clock', x.t, host(x.u), x.u]); });
        h = '<div class="sf-list">' + rows.map(function (x, i) { return '<div class="sf-row" data-u="' + esc(x[3]) + '">' + IC[x[0]] + '<div class="m"><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></div></div>'; }).join('') + '</div>';
      }
      r.innerHTML = h; bindFavs(r);
      [].forEach.call(r.querySelectorAll('[data-u]'), function (e) { e.onclick = function () { go(e.getAttribute('data-u')); }; });
    }

    /* ---- tabs ---- */
    function openTabs() {
      closeOv(); S.thumbs = {};
      if (mode === 'page') nat('thumbs'); drawTabs();
      $('#tv').classList.add('on'); nat('hide');
      if (mode === 'page') { var ov = $('#tv'); ov.style.visibility = 'hidden'; setTimeout(function () { ov.style.visibility = ''; }, 350); }
    }
    function drawTabs() {
      var tv = $('#tv'), n = S.tabs.length;
      tv.innerHTML = '<div class="sf-tc">' + S.tabs.map(function (t) {
        var th = S.thumbs[t.id];
        return '<div class="sf-t' + (t.id === S.cur ? ' cur' : '') + '" data-t="' + t.id + '" role="button" aria-label="' + esc(t.title || 'Start Page') + '"><div class="th"><span>' + esc(t.url ? (t.title || host(t.url)) : 'Start Page') + '</span><button data-x="' + t.id + '" aria-label="Close tab">' + '\u2715' + '</button></div><div class="im"' + (th ? ' style="background-image:url(' + th + ')"' : '') + '></div></div>';
      }).join('') + '</div>' + (n ? '' : '<div class="empty">No Open Tabs</div>') +
        '<div class="sf-tb"><button id="nt" aria-label="New tab">' + IC.plus + '</button><span>' + n + (n === 1 ? ' Tab' : ' Tabs') + '</span><button disabled style="opacity:0">.</button></div>';
      [].forEach.call(tv.querySelectorAll('[data-t]'), function (e) { e.onclick = function () { var id = +e.getAttribute('data-t'); nat('select', id); S.cur = id; var t = curTab(); closeOv(); mode = t && t.url ? 'page' : 'start'; setMode(mode); drawStart(); sync(); }; });
      [].forEach.call(tv.querySelectorAll('[data-x]'), function (e) { e.onclick = function (ev) { ev.stopPropagation(); nat('close', e.getAttribute('data-x')); var id = +e.getAttribute('data-x'); S.tabs = S.tabs.filter(function (t) { return t.id !== id; }); if (S.cur === id) S.cur = S.tabs.length ? S.tabs[S.tabs.length - 1].id : 0; if (!S.tabs.length) nat('new', ''); drawTabs(); }; });
      var nt = tv.querySelector('#nt'); if (nt) nt.onclick = function () { nat('new', ''); closeOv(); mode = 'start'; setMode('start'); drawStart(); setTimeout(openEdit, 80); };
    }

    /* ---- bookmarks sheet (Bookmarks / Reading List / History) and share sheet ---- */
    function openSheet(kind) {
      sheetKind = kind; var sh = $('#sh'); sh.classList.add('on'); nat('hide'); drawSheet();
      sh.onclick = function (e) { if (e.target === sh) closeOv(); };
    }
    function drawSheet() {
      var sh = $('#sh'), k = sheetKind, h = '<div class="pn"><div class="gr"></div>';
      if (k === 'share') {
        var t = curTab();
        h += '<div style="text-align:center;margin-bottom:12px"><b>' + esc(t ? (t.title || host(t.url)) : '') + '</b><div style="color:var(--sub);font-size:13px">' + esc(t ? host(t.url) : '') + '</div></div><div class="sf-act"><div data-a="share">Share\u2026' + IC.share + '</div><div data-a="bm">Add Bookmark' + IC.book + '</div><div data-a="rl">Add to Reading List' + IC.glasses + '</div><div data-a="copy">Copy Link</div><div data-a="desk">Request Desktop Website' + IC.globe + '</div></div></div>';
      } else if (k === 'aa') {
        h += '<div class="sf-act"><div data-a="desk">Request Desktop Website' + IC.globe + '</div><div data-a="reload">Reload Page' + IC.rl + '</div></div><div class="sf-act">' + Object.keys(ENG).map(function (e) { return '<div data-e="' + e + '">' + ENG[e][0] + ' Search' + (store.get('eng', 'google') === e ? '<span style="color:var(--tint)">\u2713</span>' : '') + '</div>'; }).join('') + '</div></div>';
      } else {
        h += '<div class="sf-seg"><div data-k="bm" class="' + (k === 'bm' ? 'on' : '') + '">Bookmarks</div><div data-k="rl" class="' + (k === 'rl' ? 'on' : '') + '">Reading List</div><div data-k="hi" class="' + (k === 'hi' ? 'on' : '') + '">History</div></div>';
        var list = k === 'bm' ? favs().map(function (f) { return { t: f[0], u: f[1] }; }) : k === 'rl' ? store.get('rl', []) : store.get('hist', []).slice(0, 60);
        h += list.length ? '<div class="sf-list">' + list.map(function (x) { return '<div class="sf-row" data-u="' + esc(x.u) + '">' + (k === 'hi' ? IC.clock : k === 'rl' ? IC.glasses : IC.book) + '<div class="m"><b>' + esc(x.t) + '</b><small>' + esc(host(x.u)) + '</small></div></div>'; }).join('') + '</div>' : '<div class="empty">' + (k === 'rl' ? 'No items in your Reading List' : k === 'hi' ? 'No History' : 'No Bookmarks') + '</div>';
        if (k === 'hi' && list.length) h += '<div class="sf-act" style="margin-top:12px"><div data-a="clr" style="color:#ff3b30">Clear History</div></div>';
        h += '</div>';
      }
      sh.innerHTML = h;
      [].forEach.call(sh.querySelectorAll('[data-k]'), function (e) { e.onclick = function () { sheetKind = e.getAttribute('data-k'); drawSheet(); }; });
      [].forEach.call(sh.querySelectorAll('[data-u]'), function (e) { e.onclick = function () { go(e.getAttribute('data-u')); }; });
      [].forEach.call(sh.querySelectorAll('[data-e]'), function (e) { e.onclick = function () { store.set('eng', e.getAttribute('data-e')); drawSheet(); }; });
      [].forEach.call(sh.querySelectorAll('[data-a]'), function (e) {
        e.onclick = function () {
          var a = e.getAttribute('data-a'), t = curTab();
          if (a === 'share') { nat('share'); closeOv(); }
          else if (a === 'bm' && t) { var f = favs().slice(); f.push([t.title || host(t.url), t.url, '#636366', (host(t.url).charAt(0) || '?').toUpperCase()]); store.set('favs', f); closeOv(); toast('Added to Favorites'); drawStart(); }
          else if (a === 'rl' && t) { var r = store.get('rl', []); r.unshift({ t: t.title || host(t.url), u: t.url }); store.set('rl', r.slice(0, 100)); closeOv(); toast('Added to Reading List'); drawStart(); }
          else if (a === 'copy' && t) { try { navigator.clipboard.writeText(t.url); } catch (x) {} closeOv(); toast('Link Copied'); }
          else if (a === 'desk') { S.desk = !S.desk; nat('desktop', S.desk ? '1' : '0'); closeOv(); toast(S.desk ? 'Desktop website requested' : 'Mobile website requested'); }
          else if (a === 'reload') { nat('reload'); closeOv(); }
          else if (a === 'clr') { store.set('hist', []); drawSheet(); }
        };
      });
    }

    /* ---- wiring ---- */
    $('#pill').onclick = function (e) {
      if (S.mini) { api.mini(false); return; }
      var t = curTab();
      if (e.target.closest && e.target.closest('#rl') && t && t.url) { if (t.p < 100) nat('stop'); else nat('reload'); return; }
      if (e.target.closest && e.target.closest('#aa')) { openSheet('aa'); return; }
      openEdit();
    };
    $('#bk').onclick = function () { nat('back'); }; $('#fw').onclick = function () { nat('forward'); };
    $('#sr').onclick = function () { openSheet('share'); }; $('#bm').onclick = function () { openSheet('bm'); }; $('#tb').onclick = openTabs;
    $('#fm').onsubmit = function (e) { e.preventDefault(); go($('#ai').value); };
    $('#ai').addEventListener('input', function () { renderRes($('#ai').value); });
    $('#cx').onclick = function () { closeOv(); };

    var api = {
      sync: sync,
      thumbs: function () { if ($('#tv').classList.contains('on')) { drawTabs(); $('#tv').style.visibility = ''; } },
      mini: function (on) { if (S.mini === on || mode !== 'page') return; S.mini = on; sf.classList.toggle('mini', on); layout(true); },
      hold: function (on) { nat('hold', on ? 1 : 0); },
      back: function () {
        if ($('#ed').classList.contains('on') || $('#tv').classList.contains('on') || $('#sh').classList.contains('on')) { closeOv(); return true; }
        var t = curTab(); if (mode === 'page' && t && t.b) { nat('back'); return true; }
        if (mode === 'page') { return false; }
        return false;
      },
      cleanup: function () { nat('hide'); S.ui = null; }
    };
    S.ui = api; boot(); drawStart(); mode = curTab() && curTab().url ? 'page' : 'start'; S.mini = false; setMode(mode); layout(false); sync();
    w._back = api.back; w._hold = api.hold; w._cleanup = api.cleanup;
  }
  function register() { if (window.BuiltinUI && BuiltinUI.reg) BuiltinUI.reg('safari', build, 'Safari'); }
  register();
})();
