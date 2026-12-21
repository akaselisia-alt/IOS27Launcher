/* iOS 26 style alert: glass card, centred title and message, optional text field, hairline-separated buttons.
 * iosAlert({title, message, input:'placeholder'|{value,placeholder}, ok:'OK', cancel:'Cancel', destructive:bool}, function(value){ ... }) */
(function () {
  var css = document.createElement('style');
  css.textContent = '.iosA{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.28);opacity:0;transition:opacity .25s;font:400 13px/1.3 -apple-system,"SF Pro Text","Inter",Roboto,sans-serif}.iosA.on{opacity:1}' +
    '.iosA .c{width:270px;border-radius:28px;overflow:hidden;color:#000;text-align:center;transform:scale(1.12);opacity:0;transition:transform .35s cubic-bezier(.32,.72,0,1),opacity .25s;background:linear-gradient(155deg,rgba(255,255,255,.86),rgba(246,246,250,.74));-webkit-backdrop-filter:blur(30px) saturate(1.9);backdrop-filter:blur(30px) saturate(1.9);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 0 0 0 .75px rgba(255,255,255,.5),0 20px 60px rgba(0,0,0,.3)}.iosA.on .c{transform:none;opacity:1}' +
    '@media (prefers-color-scheme:dark){.iosA .c{color:#fff;background:linear-gradient(155deg,rgba(70,70,76,.88),rgba(40,40,44,.8));box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 20px 60px rgba(0,0,0,.5)}}' +
    '.iosA .t{padding:20px 18px 4px;font-size:17px;font-weight:600;letter-spacing:-.3px}.iosA .m{padding:0 18px 16px;font-size:13px;opacity:.85}.iosA input{display:block;width:calc(100% - 36px);margin:0 18px 16px;height:34px;border-radius:10px;border:0;outline:0;padding:0 10px;font:inherit;font-size:15px;background:rgba(118,118,128,.14);color:inherit;user-select:text;-webkit-user-select:text}' +
    '.iosA .b{display:flex;border-top:.5px solid rgba(60,60,67,.3)}.iosA .b div{flex:1;padding:14px 0;font-size:17px;color:#007aff;cursor:pointer}.iosA .b div+div{border-left:.5px solid rgba(60,60,67,.3);font-weight:600}.iosA .b div:active{background:rgba(120,120,128,.2)}.iosA .b .d{color:#ff3b30}';
  document.head.appendChild(css);
  /* Floating glass tab capsule for modules that have .tabs / .tab (Music, App Store) */
  window.iosGlassCss = function () {
    var on = false; try { on = localStorage.getItem('p18.exact') === '1'; } catch (e) {}
    if (!on) return '';
    return '.tabs{margin:0 14px calc(env(safe-area-inset-bottom) + var(--hb,0px) + 10px);padding:6px 6px 4px !important;border:0 !important;border-radius:35px;background:linear-gradient(155deg,rgba(255,255,255,.5),rgba(255,255,255,.14) 50%,rgba(255,255,255,.3)) !important;-webkit-backdrop-filter:blur(22px) saturate(1.9);backdrop-filter:blur(22px) saturate(1.9);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 0 0 .75px rgba(255,255,255,.35),0 6px 20px rgba(0,0,0,.14)}' +
      '.tab{border-radius:29px;padding:6px 0 4px !important}.tab.on{background:rgba(120,120,128,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.5)}';
  };
  window.iosAlert = function (o, cb) {
    var w = document.createElement('div'); w.className = 'iosA'; var inp = o.input !== undefined && o.input !== false && o.input !== null;
    var iv = typeof o.input === 'object' ? o.input : { placeholder: typeof o.input === 'string' ? o.input : '' };
    w.innerHTML = '<div class="c"><div class="t"></div><div class="m"></div>' + (inp ? '<input type="text" autocomplete="off" autocapitalize="off">' : '') + '<div class="b"></div></div>';
    w.querySelector('.t').textContent = o.title || ''; var m = w.querySelector('.m'); if (o.message) m.textContent = o.message; else m.style.display = 'none';
    var i = w.querySelector('input'); if (i) { i.placeholder = iv.placeholder || ''; i.value = iv.value || ''; }
    var b = w.querySelector('.b');
    function done(ok) { w.classList.remove('on'); setTimeout(function () { w.remove(); }, 260); if (ok && cb) cb(i ? i.value : true); }
    if (o.cancel !== false) { var c = document.createElement('div'); c.textContent = o.cancel || 'Cancel'; c.onclick = function () { done(false); }; b.appendChild(c); }
    var k = document.createElement('div'); k.textContent = o.ok || 'OK'; if (o.destructive) k.className = 'd'; k.onclick = function () { done(true); }; b.appendChild(k);
    document.body.appendChild(w); requestAnimationFrame(function () { w.classList.add('on'); if (i) i.focus(); });
  };
})();
