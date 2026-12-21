/* iOS-style keyboard for the launcher.
 *  - IOSKB.attach()            : shows the keyboard for every text field inside the launcher (including shadow-DOM apps)
 *  - IOSKB.mountIME(window.IME): the same keyboard inside the Android input-method service (system-wide typing)
 * Dictionary: kb-dict.js (open English word list, SCOWL via hunspell en_US) + a small common-word ranking. It is NOT Apple's dictionary. */
(function () {
  'use strict';

  /* ============================ dictionary ============================ */
  var DICT = null;
  function dict() {
    if (DICT) return DICT;
    var K = window.KBD || { top: '', words: '', proper: '' };
    var top = K.top ? K.top.split('\n') : [], rank = Object.create(null), set = new Set(), i;
    for (i = 0; i < top.length; i++) { rank[top[i]] = i; set.add(top[i]); }
    var rest = K.words ? K.words.split('\n') : [];
    for (i = 0; i < rest.length; i++) set.add(rest[i]);
    var sorted = Array.from(set).sort();
    var proper = new Set(K.proper ? K.proper.split('\n') : []);
    DICT = { rank: rank, set: set, sorted: sorted, proper: proper, ok: sorted.length > 0 };
    return DICT;
  }
  function score(w, d) { var r = d.rank[w]; return r === undefined ? 1000 + w.length * 10 : r; }
  function lowerBound(arr, p) { var lo = 0, hi = arr.length; while (lo < hi) { var m = (lo + hi) >> 1; if (arr[m] < p) lo = m + 1; else hi = m; } return lo; }
  function complete(prefix, n) {
    var d = dict(); if (!d.ok || !prefix) return [];
    var i = lowerBound(d.sorted, prefix), out = [];
    for (; i < d.sorted.length && d.sorted[i].indexOf(prefix) === 0 && out.length < 600; i++) if (d.sorted[i] !== prefix) out.push(d.sorted[i]);
    out.sort(function (a, b) { return score(a, d) - score(b, d); });
    return out.slice(0, n);
  }
  var NEAR = { q: 'wa', w: 'qesad', e: 'wrsdf', r: 'etdfg', t: 'ryfgh', y: 'tughj', u: 'yihjk', i: 'uojkl', o: 'ipkl', p: 'ol', a: 'qwszx', s: 'awedxz', d: 'serfcx', f: 'drtgvc', g: 'ftyhbv', h: 'gyujnb', j: 'huikmn', k: 'jiolm', l: 'kop', z: 'asx', x: 'zsdc', c: 'xdfv', v: 'cfgb', b: 'vghn', n: 'bhjm', m: 'njk' };
  var AB = 'abcdefghijklmnopqrstuvwxyz';
  function edits1(w) {
    var out = [], i, j, c;
    for (i = 0; i < w.length; i++) out.push(w.slice(0, i) + w.slice(i + 1));
    for (i = 0; i < w.length - 1; i++) out.push(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
    for (i = 0; i < w.length; i++) { var nb = NEAR[w[i]] || ''; for (j = 0; j < nb.length; j++) out.push(w.slice(0, i) + nb[j] + w.slice(i + 1)); }
    for (i = 0; i <= w.length; i++) for (j = 0; j < 26; j++) out.push(w.slice(0, i) + AB[j] + w.slice(i));
    for (i = 0; i < w.length; i++) for (j = 0; j < 26; j++) if (AB[j] !== w[i]) out.push(w.slice(0, i) + AB[j] + w.slice(i + 1));
    return out;
  }
  function corrections(w, n) {
    var d = dict(); if (!d.ok) return [];
    var seen = {}, out = [], e1 = edits1(w), i;
    for (i = 0; i < e1.length; i++) { var c = e1[i]; if (d.set.has(c) && !seen[c]) { seen[c] = 1; out.push(c); } }
    if (!out.length && w.length >= 6 && w.length <= 11) {
      for (i = 0; i < e1.length && i < 700; i++) { var e2 = edits1(e1[i]); for (var j = 0; j < e2.length; j++) { var c2 = e2[j]; if (d.set.has(c2) && !seen[c2]) { seen[c2] = 1; out.push(c2); } } if (out.length > 60) break; }
    }
    out.sort(function (a, b) { return score(a, d) - score(b, d); });
    return out.slice(0, n);
  }
  var CONTR = { im: "I'm", ive: "I've", id: "I'd", ill: "I'll", dont: "don't", cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", didnt: "didn't", doesnt: "doesn't", couldnt: "couldn't", wouldnt: "wouldn't", shouldnt: "shouldn't", wasnt: "wasn't", werent: "weren't", hasnt: "hasn't", havent: "haven't", hadnt: "hadn't", youre: "you're", theyre: "they're", thats: "that's", whats: "what's", youll: "you'll", youve: "you've", theyve: "they've", weve: "we've", hes: "he's", shes: "she's", i: 'I', "i'm": "I'm", "i'll": "I'll", "i've": "I've", "i'd": "I'd", ur: 'your' };
  function matchCase(src, w) {
    if (src.length > 1 && src === src.toUpperCase()) return w.toUpperCase();
    if (src[0] !== src[0].toLowerCase()) return w[0].toUpperCase() + w.slice(1);
    return w;
  }
  /* what autocorrect would change `word` into (or null) */
  function autocorrect(word) {
    if (!word || /[0-9@_.\/]/.test(word)) return null;
    var lw = word.toLowerCase().replace(/’/g, "'"), d = dict();
    if (CONTR[lw] && lw !== 'id' && lw !== 'ill') return CONTR[lw];
    if (lw === 'id' || lw === 'ill') return word;
    if (!d.ok || word.length < 2) return null;
    if (d.set.has(lw) || d.proper.has(word) || d.proper.has(word[0].toUpperCase() + word.slice(1))) return null;
    var c = corrections(lw, 1);
    return c.length ? matchCase(word, c[0]) : null;
  }
  var NEXT = { i: ['am', 'have', 'was'], 'I': ["'m", 'have', 'was'], the: ['same', 'best', 'first'], you: ['are', 'can', 'have'], we: ['are', 'can', 'will'], they: ['are', 'were', 'will'], it: ['is', 'was', "'s"], this: ['is', 'was', 'will'], that: ['is', 'was', 'you'], what: ['is', 'are', 'do'], how: ['are', 'is', 'do'], thank: ['you', 'you!', 'goodness'], thanks: ['for', 'so', 'a'], good: ['morning', 'night', 'luck'], see: ['you', 'the', 'if'], let: ['me', 'us', "me know"], 'i\'m': ['not', 'going', 'so'], 'don\'t': ['know', 'think', 'worry'], can: ['you', 'we', 'I'], will: ['be', 'you', 'do'], to: ['be', 'the', 'do'], of: ['the', 'course', 'a'], in: ['the', 'a', 'my'], on: ['the', 'my', 'a'], is: ['it', 'the', 'a'], are: ['you', 'we', 'they'], a: ['lot', 'little', 'few'], and: ['I', 'the', 'then'], but: ['I', 'it', 'the'], so: ['much', 'I', 'we'], have: ['a', 'to', 'you'], do: ['you', 'not', 'it'], hello: ['there', 'world', 'how'], hi: ['there', 'how', 'I'], hey: ['there', 'what', 'how'], please: ['let', 'send', 'call'], sorry: ['for', 'about', 'I'], 'love': ['you', 'it', 'to'], my: ['name', 'phone', 'friend'], your: ['name', 'phone', 'friend'], where: ['are', 'is', 'do'], when: ['you', 'are', 'is'], why: ['are', 'is', 'do'], who: ['is', 'are', 'was'] };

  /* ============================ layouts ============================ */
  var ROWS = {
    l1: 'qwertyuiop'.split(''), l2: 'asdfghjkl'.split(''), l3: 'zxcvbnm'.split(''),
    n1: '1234567890'.split(''), n2: ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'], n3: ['.', ',', '?', '!', "'"],
    s1: ['[', ']', '{', '}', '#', '%', '^', '*', '+', '='], s2: ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'], s3: ['.', ',', '?', '!', "'"]
  };
  var ACCENT = { a: 'àáâäæãåā', e: 'èéêëēėę', i: 'îïíīįì', o: 'ôöòóœøōõ', u: 'ûüùúū', c: 'çćč', n: 'ñń', s: 'ßśš', y: 'ÿ', z: 'žźż', l: 'ł', '0': '°', '-': '–—•', '$': '€£¥₩₹', '&': '§', '"': '“”„»«', "'": '‘’`', '.': '…', '?': '¿', '!': '¡', '/': '\\' };
  var EMO = [
    ['Smileys & People', '😀 😃 😄 😁 😆 😅 😂 🤣 🥲 ☺️ 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🫣 🤗 🫡 🤔 🫢 🤭 🤫 🤥 😶 🫥 😐 🫤 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🫨 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👿 👹 👺 🤡 💩 👻 💀 ☠️ 👽 👾 🤖 🎃 😺 😸 😹 😻 😼 😽 🙀 😿 😾 🙈 🙉 🙊 💋 💌 💘 💝 💖 💗 💓 💞 💕 💟 ❣️ 💔 ❤️‍🔥 ❤️‍🩹 ❤️ 🧡 💛 💚 💙 💜 🤎 🖤 🤍 💯 💢 💥 💫 💦 💨 🕳️ 💬 💭 💤 👋 🤚 🖐️ ✋ 🖖 🫱 🫲 🫳 🫴 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 🫵 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦵 🦶 👂 👃 🧠 🫀 🫁 🦷 👀 👁️ 👅 👄 👶 🧒 👦 👧 🧑 👱 👨 🧔 👩 🧓 👴 👵 🙍 🙎 🙅 🙆 💁 🙋 🧏 🙇 🤦 🤷 👮 🕵️ 💂 🥷 👷 🤴 👸 👳 👲 🧕 🤵 👰 🤰 🤱 👼 🎅 🤶 🦸 🦹 🧙 🧚 🧛 🧜 🧝 🧞 🧟 💆 💇 🚶 🏃 💃 🕺 👯 🧖 🧘'],
    ['Animals & Nature', '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐻‍❄️ 🐨 🐯 🦁 🐮 🐷 🐽 🐸 🐵 🐒 🐔 🐧 🐦 🐤 🐣 🐥 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🪱 🐛 🦋 🐌 🐞 🐜 🪰 🪲 🪳 🦟 🦗 🕷️ 🕸️ 🦂 🐢 🐍 🦎 🦖 🦕 🐙 🦑 🦐 🦞 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🦧 🐘 🦛 🦏 🐪 🐫 🦒 🦘 🐃 🐂 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🐩 🦮 🐈 🐈‍⬛ 🪶 🐓 🦃 🦚 🦜 🦢 🦩 🕊️ 🐇 🦝 🦨 🦡 🦫 🦦 🦥 🐁 🐀 🐿️ 🦔 🐾 🐉 🐲 🌵 🎄 🌲 🌳 🌴 🪵 🌱 🌿 ☘️ 🍀 🎍 🪴 🎋 🍃 🍂 🍁 🍄 🐚 🪸 🪨 🌾 💐 🌷 🌹 🥀 🪻 🌺 🌸 🌼 🌻 🌞 🌝 🌛 🌜 🌚 🌕 🌖 🌗 🌘 🌑 🌒 🌓 🌔 🌙 🌎 🌍 🌏 🪐 💫 ⭐ 🌟 ✨ ⚡ ☄️ 💥 🔥 🌪️ 🌈 ☀️ 🌤️ ⛅ 🌥️ ☁️ 🌦️ 🌧️ ⛈️ 🌩️ 🌨️ ❄️ ☃️ ⛄ 🌬️ 💨 💧 💦 ☔ ☂️ 🌊 🌫️'],
    ['Food & Drink', '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🫓 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🥫 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🦪 🍤 🍙 🍚 🍘 🍥 🥠 🥮 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 🫖 ☕ 🍵 🧃 🥤 🧋 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🧉 🍾 🧊 🥄 🍴 🍽️ 🥣 🥡 🥢 🧂'],
    ['Activity', '⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🪀 🏓 🏸 🏒 🏑 🥍 🏏 🪃 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🪂 🏋️ 🤼 🤸 ⛹️ 🤺 🤾 🏌️ 🏇 🧘 🏄 🏊 🤽 🚣 🧗 🚵 🚴 🏆 🥇 🥈 🥉 🏅 🎖️ 🏵️ 🎗️ 🎫 🎟️ 🎪 🤹 🎭 🩰 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🪘 🎷 🎺 🪗 🎸 🪕 🎻 🎲 ♟️ 🎯 🎳 🎮 🎰 🧩'],
    ['Travel & Places', '🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🛺 🚨 🚔 🚍 🚘 🚖 🚡 🚠 🚟 🚃 🚋 🚞 🚝 🚄 🚅 🚈 🚂 🚆 🚇 🚊 🚉 ✈️ 🛫 🛬 🛩️ 💺 🛰️ 🚀 🛸 🚁 🛶 ⛵ 🚤 🛥️ 🛳️ ⛴️ 🚢 ⚓ ⛽ 🚧 🚦 🚥 🗺️ 🗿 🗽 🗼 🏰 🏯 🏟️ 🎡 🎢 🎠 ⛲ ⛱️ 🏖️ 🏝️ 🏜️ 🌋 ⛰️ 🏔️ 🗻 🏕️ ⛺ 🏠 🏡 🏘️ 🏚️ 🏗️ 🏭 🏢 🏬 🏣 🏤 🏥 🏦 🏨 🏪 🏫 🏩 💒 🏛️ ⛪ 🕌 🛕 🕍 ⛩️ 🕋 🌃 🏙️ 🌄 🌅 🌆 🌇 🌉 🎆 🎇'],
    ['Objects', '⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 💽 💾 💿 📀 📷 📸 📹 🎥 📞 ☎️ 📟 📠 📺 📻 🎙️ ⏱️ ⏲️ ⏰ 🕰️ ⌛ ⏳ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🧯 🛢️ 💸 💵 💴 💶 💷 🪙 💰 💳 💎 ⚖️ 🪜 🧰 🔧 🔨 ⚒️ 🛠️ ⛏️ 🔩 ⚙️ 🧱 ⛓️ 🧲 🔫 💣 🧨 🪓 🔪 🗡️ ⚔️ 🛡️ 🚬 🔮 📿 🧿 💈 ⚗️ 🔭 🔬 🕳️ 🩹 🩺 💊 💉 🩸 🧬 🦠 🧫 🧪 🌡️ 🧹 🧺 🧻 🚽 🚰 🚿 🛁 🧼 🪥 🧽 🔑 🗝️ 🚪 🪑 🛋️ 🛏️ 🧸 🖼️ 🛍️ 🎁 🎈 🎏 🎀 🎊 🎉 ✉️ 📦 📫 📝 📁 📂 📅 📆 📈 📉 📊 📋 📌 📍 📎 📏 📐 ✂️ 🗑️ 🔒 🔓 🔏 🔐 🔔 🔕 📖 📚 🔖 🔗'],
    ['Symbols', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 ☮️ ✝️ ☪️ 🕉️ ☸️ ✡️ 🔯 ☯️ ☦️ ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ 🆔 ⚛️ 🉑 ☢️ ☣️ 📴 📳 🈶 🆚 💮 🉐 ㊙️ ㊗️ 🅰️ 🅱️ 🆎 🆑 🅾️ 🆘 ❌ ⭕ 🛑 ⛔ 📛 🚫 💯 💢 ♨️ 🚷 🚯 🚳 🚱 🔞 📵 ❗ ❕ ❓ ❔ ‼️ ⁉️ 🔅 🔆 ⚠️ 🚸 🔱 ⚜️ 🔰 ♻️ ✅ 🈯 💹 ❇️ ✳️ ❎ 🌐 💠 Ⓜ️ 🌀 💤 🏧 🚾 ♿ 🅿️ 🛗 🈳 🈂️ 🛂 🛃 🛄 🛅 🚹 🚺 🚼 ⚧ 🚻 🚮 🎦 📶 🈁 🔣 ℹ️ 🔤 🔡 🔠 🆖 🆗 🆙 🆒 🆕 🆓 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟 🔢 #️⃣ *️⃣ ⏏️ ▶️ ⏸️ ⏯️ ⏹️ ⏺️ ⏭️ ⏮️ ⏩ ⏪ ⏫ ⏬ ◀️ 🔼 🔽 ➡️ ⬅️ ⬆️ ⬇️ ↗️ ↘️ ↙️ ↖️ ↕️ ↔️ ↪️ ↩️ ⤴️ ⤵️ 🔀 🔁 🔂 🔄 🔃 🎵 🎶 ➕ ➖ ➗ ✖️ ♾️ 💲 ™️ ©️ ®️ 〰️ ➰ ➿ 🔚 🔙 🔛 🔝 🔜 ✔️ ☑️ 🔘 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 🔺 🔻 🔸 🔹 🔶 🔷 🔳 🔲 ▪️ ▫️ ◾ ◽ ◼️ ◻️ ⬛ ⬜ 🟥 🟧 🟨 🟩 🟦 🟪 🟫'],
    ['Flags', '🏁 🚩 🎌 🏴 🏳️ 🏳️‍🌈 🏳️‍⚧️ 🏴‍☠️ 🇬🇭 🇺🇸 🇬🇧 🇨🇦 🇳🇬 🇿🇦 🇰🇪 🇪🇬 🇲🇦 🇸🇳 🇨🇮 🇨🇲 🇪🇹 🇹🇿 🇺🇬 🇫🇷 🇩🇪 🇮🇹 🇪🇸 🇵🇹 🇳🇱 🇧🇪 🇨🇭 🇸🇪 🇳🇴 🇩🇰 🇫🇮 🇮🇪 🇵🇱 🇺🇦 🇷🇺 🇹🇷 🇬🇷 🇸🇦 🇦🇪 🇮🇱 🇮🇳 🇵🇰 🇧🇩 🇨🇳 🇯🇵 🇰🇷 🇹🇭 🇻🇳 🇮🇩 🇵🇭 🇲🇾 🇸🇬 🇦🇺 🇳🇿 🇧🇷 🇦🇷 🇲🇽 🇨🇴 🇨🇱 🇵🇪 🇯🇲 🇹🇹 🇨🇺 🇭🇹']
  ].map(function (c) { return [c[0], c[1].split(' ')]; });
  var TONE = /^(👋|🤚|🖐|✋|🖖|🫱|🫲|🫳|🫴|👌|🤌|🤏|✌|🤞|🫰|🤟|🤘|🤙|👈|👉|👆|🖕|👇|☝|🫵|👍|👎|✊|👊|🤛|🤜|👏|🙌|🫶|👐|🤲|🙏|✍|💅|🤳|💪|🦵|🦶|👂|👃|👶|🧒|👦|👧|🧑|👱|👨|👩|🧓|👴|👵|🙍|🙎|🙅|🙆|💁|🙋|🧏|🙇|🤦|🤷|👮|💂|👷|🤴|👸|👳|👲|🧕|🤵|👰|🤰|🤱|👼|🎅|🤶|🦸|🦹|🧙|🧚|🧛|🧜|🧝|💆|💇|🚶|🏃|💃|🕺|🧖|🧘)\uFE0F?$/;
  function tones(e) { var b = e.replace(/\uFE0F/g, ''); return [e, b + '\u{1F3FB}', b + '\u{1F3FC}', b + '\u{1F3FD}', b + '\u{1F3FE}', b + '\u{1F3FF}']; }
  var EMOJI = EMO[0][1];

  /* ============================ styles ============================ */
  var CSS = [
    '#iokb{--u:min(1px,calc(100vw/390));position:fixed;left:0;right:0;bottom:0;z-index:2147483000;transform:translate3d(0,102%,0);transition:transform .34s cubic-bezier(.25,.8,.25,1);touch-action:none;user-select:none;-webkit-user-select:none;font-family:-apple-system,"SF Pro Text","Inter",system-ui,Roboto,sans-serif;-webkit-tap-highlight-color:transparent;--bg:rgba(209,212,217,.96);--key:#fff;--keysh:#8a8b8f;--sp:#acb2bc;--tx:#000;--sub:#6d6d72;--act:#d9dcE1;--bar:rgba(209,212,217,.0);--div:rgba(60,60,67,.22);--pop:#fff}',
    '#iokb.dark{--bg:rgba(44,44,46,.97);--key:#6a6a6c;--keysh:#1c1c1e;--sp:#444446;--tx:#fff;--sub:#aeaeb2;--act:#5a5a5c;--div:rgba(255,255,255,.18);--pop:#6a6a6c}',
    '#iokb.show{transform:none}',
    '#iokb .kbg{position:absolute;inset:0;background:var(--bg);-webkit-backdrop-filter:blur(30px) saturate(1.6);backdrop-filter:blur(30px) saturate(1.6)}',
    '#iokb .pred{position:relative;height:calc(44*var(--u));display:flex;align-items:center;color:var(--tx);font-size:calc(17*var(--u))}',
    '#iokb .pred .s{flex:1;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px;position:relative;line-height:calc(44*var(--u))}',
    '#iokb .pred .s+.s::before{content:"";position:absolute;left:0;top:25%;height:50%;width:1px;background:var(--div)}',
    '#iokb .pred .s.b{font-weight:600}',
    '#iokb .pred .s:active{background:var(--act);border-radius:8px}',
    '#iokb .rows{position:relative;padding:0 calc(3*var(--u))}',
    '#iokb .r{display:flex;height:calc(54*var(--u));align-items:stretch;justify-content:center}',
    '#iokb .k{padding:calc(6*var(--u)) calc(3*var(--u));display:flex;box-sizing:border-box;flex:1 1 0;min-width:0}',
    '#iokb .k .c{flex:1;border-radius:calc(5.5*var(--u));background:var(--key);box-shadow:0 1px 0 var(--keysh);display:flex;align-items:center;justify-content:center;color:var(--tx);font-size:calc(23*var(--u));font-weight:400;line-height:1;min-width:0;transition:background .05s}',
    '#iokb .k.sp .c{background:var(--sp);font-size:calc(16*var(--u))}',
    '#iokb .k.dn .c{background:var(--act)}',
    '#iokb .k.sp.dn .c{background:var(--key)}',
    '#iokb .k.ret.blue .c{background:#007aff;color:#fff;box-shadow:0 1px 0 #0057b8}',
    '#iokb .k.space .c{font-size:calc(16*var(--u));color:var(--tx)}',
    '#iokb .k svg{width:calc(22*var(--u));height:calc(22*var(--u));fill:var(--tx)}',
    '#iokb .k.on .c{background:#fff}#iokb.dark .k.on .c{background:#fff}#iokb .k.on svg{fill:#000}',
    '#iokb .bot{position:relative;height:calc(40*var(--u));display:flex;justify-content:space-between;align-items:center;padding:0 calc(22*var(--u)) calc(4*var(--u))}',
    '#iokb .bot .ic{width:calc(40*var(--u));height:calc(34*var(--u));display:flex;align-items:center;justify-content:center;color:var(--sub)}',
    '#iokb .bot svg{width:calc(24*var(--u));height:calc(24*var(--u));fill:none;stroke:var(--tx);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;opacity:.85}',
    '#iokb .bot .ic.off{opacity:.35}',
    '#iokb .pop{position:absolute;z-index:3;pointer-events:none;background:var(--pop);color:var(--tx);border-radius:calc(10*var(--u));box-shadow:0 2px 14px rgba(0,0,0,.35);display:none;align-items:center;justify-content:center;font-size:calc(38*var(--u));text-align:center}',
    '#iokb .acc{position:absolute;z-index:4;pointer-events:none;background:var(--pop);border-radius:calc(10*var(--u));box-shadow:0 2px 14px rgba(0,0,0,.35);display:none;padding:calc(4*var(--u));gap:calc(2*var(--u))}',
    '#iokb .acc i{font-style:normal;color:var(--tx);font-size:calc(26*var(--u));min-width:calc(34*var(--u));height:calc(46*var(--u));display:flex;align-items:center;justify-content:center;border-radius:calc(7*var(--u))}',
    '#iokb .acc i.on{background:#007aff;color:#fff}',
    '#iokb .emo{position:absolute;left:0;right:0;top:calc(44*var(--u));bottom:calc(40*var(--u));overflow-y:auto;display:none;flex-wrap:wrap;padding:calc(6*var(--u)) calc(8*var(--u));touch-action:pan-y;align-content:flex-start}',
    '#iokb .emo b{font-weight:400;width:12.5%;text-align:center;font-size:calc(30*var(--u));line-height:calc(46*var(--u))}',
    '#iokb .emo h6{width:100%;margin:calc(8*var(--u)) calc(4*var(--u)) calc(2*var(--u));font-size:calc(12.5*var(--u));font-weight:600;letter-spacing:.2px;color:var(--sub);text-transform:uppercase}',
    '#iokb .emo .none{width:100%;text-align:center;color:var(--sub);font-size:calc(14*var(--u));padding:calc(16*var(--u)) 0}',
    '#iokb .bot .cats{display:flex;flex:1;justify-content:space-around;align-items:center;margin:0 calc(4*var(--u))}',
    '#iokb .bot .cats .ic{width:calc(26*var(--u));opacity:.45}#iokb .bot .cats .ic.on{opacity:1}#iokb .bot .cats .ic.on svg{stroke:#007aff}#iokb .bot .cats svg{width:calc(21*var(--u));height:calc(21*var(--u))}',
    '#iokb.emoji .emo{display:flex}#iokb.emoji .rows{visibility:hidden}',
    '#iokb .pad{display:none;position:relative;padding:calc(8*var(--u)) calc(14*var(--u)) 0}',
    '#iokb.numpad .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(8*var(--u));padding-bottom:calc(6*var(--u))}',
    '#iokb.numpad .rows,#iokb.numpad .pred{display:none}',
    '#iokb .pad .p{height:calc(50*var(--u));border-radius:calc(8*var(--u));background:var(--key);box-shadow:0 1px 0 var(--keysh);display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--tx);font-size:calc(26*var(--u))}',
    '#iokb .pad .p small{font-size:calc(9*var(--u));letter-spacing:1.5px;font-weight:600;margin-top:-1px;height:calc(10*var(--u))}',
    '#iokb .pad .p.sp{background:var(--sp)}#iokb .pad .p.dn{filter:brightness(.88)}',
    '#iokb .pad .p svg{width:calc(24*var(--u));height:calc(24*var(--u));fill:var(--tx)}'
  ].join('\n');

  var SVG = {
    shift: '<svg viewBox="0 0 24 24"><path d="M12 3.2L2.6 13.4h5.2V20h8.4v-6.6h5.2z"/></svg>',
    shiftOff: '<svg viewBox="0 0 24 24"><path d="M12 4.6l7 7.8h-3.6V19H8.6v-6.6H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" style="stroke:var(--tx)"/></svg>',
    caps: '<svg viewBox="0 0 24 24"><path d="M12 2.4L2.8 12.2h5V17h8.4v-4.8h5z"/><rect x="8" y="19" width="8" height="2.2" rx="1"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M8.2 5h11.3a2 2 0 012 2v10a2 2 0 01-2 2H8.2a2 2 0 01-1.5-.7L1.6 12l5.1-6.3A2 2 0 018.2 5zm2.7 3.3l-.9.9 2.8 2.8-2.8 2.8.9.9 2.8-2.8 2.8 2.8.9-.9-2.8-2.8 2.8-2.8-.9-.9-2.8 2.8z" fill-rule="evenodd"/></svg>',
    smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.2 14.2c.9 1.5 2.2 2.3 3.8 2.3s2.9-.8 3.8-2.3"/><circle cx="9" cy="9.8" r=".6" fill="currentColor" style="fill:var(--tx)"/><circle cx="15" cy="9.8" r=".6" style="fill:var(--tx)"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.5 4 5.6 4 9s-1.2 6.5-4 9c-2.8-2.5-4-5.6-4-9s1.2-6.5 4-9z"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/></svg>'
  };

  /* ============================ keyboard core ============================ */
  function Keyboard(host, io) {
    // io: { insert(t), del(n), enter(), ctx() -> text before cursor, field() -> {kind,hint,ac,caps}, globe(), mic(), vibrate() }
    var root = document.createElement('div'); root.id = 'iokb';
    root.innerHTML = '<div class="kbg"></div><div class="pred"><div class="s"></div><div class="s b"></div><div class="s"></div></div><div class="rows"></div><div class="pad"></div><div class="emo"></div><div class="bot"></div><div class="pop"></div><div class="acc"></div>';
    var style = document.createElement('style'); style.textContent = CSS; root.appendChild(style);
    host.appendChild(root);
    var elPred = root.querySelectorAll('.pred .s'), elRows = root.querySelector('.rows'), elBot = root.querySelector('.bot'), elPop = root.querySelector('.pop'), elAcc = root.querySelector('.acc'), elEmo = root.querySelector('.emo'), elPad = root.querySelector('.pad');
    var S = { layer: 'l', shift: 0, auto: false, last: 0, corr: null, ignore: {}, sug: ['', '', ''], kind: 'text', hint: '', ac: true, held: null, timer: null, rep: null };
    var dark = false;
    function setDark(v) { dark = !!v; root.classList.toggle('dark', dark); }
    if (window.matchMedia) { var mq = window.matchMedia('(prefers-color-scheme: dark)'); setDark(mq.matches); try { mq.addEventListener('change', function (e) { setDark(e.matches); }); } catch (e) {} }

    /* ---- context helpers ---- */
    function ctx() { try { return io.ctx() || ''; } catch (e) { return ''; } }
    function curWord() { var m = /([A-Za-zÀ-ɏ'’]+)$/.exec(ctx()); return m ? m[1] : ''; }
    function prevWord() { var m = /([A-Za-zÀ-ɏ'’]+)[\s]+[A-Za-zÀ-ɏ'’]*$/.exec(ctx()); return m ? m[1] : ''; }
    function atSentenceStart() { var c = ctx(); return c === '' || /(^|[.!?]\s+|\n)$/.test(c) || /^\s*$/.test(c); }

    /* ---- build ---- */
    function key(cls, label, weight, id, svgHtml) {
      var k = document.createElement('div'); k.className = 'k ' + (cls || ''); k.style.flex = (weight || 1) + ' 1 0'; k.setAttribute('data-k', id);
      var c = document.createElement('div'); c.className = 'c'; if (svgHtml) c.innerHTML = svgHtml; else c.textContent = label; k.appendChild(c); return k;
    }
    function row(pad) { var r = document.createElement('div'); r.className = 'r'; if (pad) { r.style.paddingLeft = r.style.paddingRight = 'calc(' + pad + ' * var(--u))'; } return r; }
    function shiftIcon() { return S.shift === 2 ? SVG.caps : (S.shift === 1 ? SVG.shift : SVG.shiftOff); }
    function retLabel() { var h = S.hint; return { go: 'go', search: 'search', send: 'send', next: 'next', done: 'done', join: 'join', route: 'route', continue: 'continue', 'return': 'return' }[h] || 'return'; }
    function build() {
      elRows.innerHTML = ''; elBot.innerHTML = ''; elPad.innerHTML = '';
      root.classList.remove('numpad');
      if (S.kind === 'number' || S.kind === 'decimal' || S.kind === 'tel') { buildPad(); } else {
        var L = S.layer, r1 = row(), r2 = row(), r3 = row(), r4 = row(), i, k;
        var up = S.shift > 0, set1, set2, set3;
        if (L === 'l') { set1 = ROWS.l1; set2 = ROWS.l2; set3 = ROWS.l3; } else if (L === 'n') { set1 = ROWS.n1; set2 = ROWS.n2; set3 = ROWS.n3; } else { set1 = ROWS.s1; set2 = ROWS.s2; set3 = ROWS.s3; }
        function lt(ch) { return L === 'l' && up ? ch.toUpperCase() : ch; }
        for (i = 0; i < set1.length; i++) r1.appendChild(key('', lt(set1[i]), 1, set1[i]));
        for (i = 0; i < set2.length; i++) r2.appendChild(key('', lt(set2[i]), 1, set2[i]));
        if (L === 'l') r2.style.padding = '0 calc(19.2*var(--u))'; // half a key each side
        if (L === 'l') { r3.appendChild(key('sp shiftk' + (S.shift ? ' on' : ''), '', 1.5, 'shift', shiftIcon())); } else { r3.appendChild(key('sp', L === 'n' ? '#+=' : '123', 1.5, L === 'n' ? 'sym' : 'num')); }
        var set3k = L === 'l' ? set3 : set3;
        for (i = 0; i < set3k.length; i++) r3.appendChild(key('', lt(set3k[i]), L === 'l' ? 1 : 1.5 * 7 / 5 / 1.4 * 1, set3k[i]));
        if (L !== 'l') { Array.prototype.forEach.call(r3.querySelectorAll('.k:not(.sp)'), function (e) { e.style.flex = '1.4 1 0'; }); }
        r3.appendChild(key('sp del', '', 1.5, 'del', SVG.del));
        if (L === 'l') r3.style.padding = '0 calc(0*var(--u))';
        r4.appendChild(key('sp', L === 'l' ? '123' : 'ABC', 2.3, 'layer'));
        if (S.kind === 'email') { r4.appendChild(key('', '@', 1, '@')); r4.appendChild(key('', '.', 1, '.')); r4.appendChild(key('space', 'space', 3.5, 'space')); }
        else if (S.kind === 'url') { r4.appendChild(key('', '.', 1, '.')); r4.appendChild(key('', '/', 1, '/')); r4.appendChild(key('', '.com', 1.6, '.com')); r4.appendChild(key('space', 'space', 2.2, 'space')); }
        else r4.appendChild(key('space', 'space', 5.4, 'space'));
        var rk = key('sp ret' + (S.hint && S.hint !== 'return' && S.hint !== 'enter' && S.hint !== 'next' ? ' blue' : ''), retLabel(), 2.3, 'ret'); r4.appendChild(rk);
        elRows.appendChild(r1); elRows.appendChild(r2); elRows.appendChild(r3); elRows.appendChild(r4);
        elBot.innerHTML = '<div class="ic" data-k="emoji">' + (io.globe ? SVG.globe : SVG.smile) + '</div><div class="ic' + (io.mic ? '' : ' off') + '" data-k="mic">' + SVG.mic + '</div>';
      }
      root.style.setProperty('--kbh', root.offsetHeight + 'px');
      paintPred();
    }
    function buildPad() {
      root.classList.add('numpad');
      var tel = S.kind === 'tel', L = { '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL', '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ' }, i;
      for (i = 1; i <= 9; i++) { var p = document.createElement('div'); p.className = 'p'; p.setAttribute('data-k', String(i)); p.innerHTML = i + '<small>' + (tel && L[i] || '') + '</small>'; elPad.appendChild(p); }
      var a = document.createElement('div'); a.className = 'p sp'; a.setAttribute('data-k', tel ? '+' : (S.kind === 'decimal' ? '.' : '')); a.innerHTML = tel ? '+<small></small>' : (S.kind === 'decimal' ? '.' : ''); elPad.appendChild(a);
      var z = document.createElement('div'); z.className = 'p'; z.setAttribute('data-k', '0'); z.innerHTML = '0<small>' + (tel ? '+' : '') + '</small>'; elPad.appendChild(z);
      var d = document.createElement('div'); d.className = 'p sp'; d.setAttribute('data-k', 'del'); d.innerHTML = SVG.del; elPad.appendChild(d);
      elBot.innerHTML = '<div class="ic"></div><div class="ic"></div>';
    }
    var CATI = ['<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', '<circle cx="12" cy="12" r="9"/><path d="M8.2 14.2c.9 1.5 2.200 2.300 3.800 2.300s2.900-.8 3.800-2.300M9 9.800v.4M15 9.800v.4"/>', '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14M5 19c2-5 5-8 9-10"/>', '<path d="M6 3v7a3 3 0 006 0V3M9 3v18M17 3c-2 2-2.500 5-2.500 8H17v10"/>', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', '<path d="M3 15l2-6h14l2 6M3 15v4h3v-2h12v2h3v-4M7 13h.01M17 13h.01"/>', '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0012 3z"/>', '<path d="M8 4L4 8M5 5l5 5M13 13h6M16 10v6M5 15h5M5 19h6M14 18l4-3"/>', '<path d="M5 21V4M5 4h13l-2.500 4 2.500 4H5"/>'];
    var emoRecent = [], emoSel = 0;
    function loadRecent() { try { emoRecent = JSON.parse(localStorage.getItem('kb.emo.r') || '[]'); } catch (e) { emoRecent = []; } }
    function useEmoji(e) { loadRecent(); emoRecent = [e].concat(emoRecent.filter(function (x) { return x !== e; })).slice(0, 24); try { localStorage.setItem('kb.emo.r', JSON.stringify(emoRecent)); } catch (x) {} }
    function buildEmoji() {
      loadRecent(); var h = '', secs = EMO.slice();
      if (emoRecent.length) secs.unshift(['Frequently Used', emoRecent]);
      var off = emoRecent.length ? 0 : 1;
      secs.forEach(function (c, n) { h += '<h6 data-s="' + n + '">' + c[0] + '</h6>' + c[1].map(function (e) { return '<b data-e="' + e + '">' + e + '</b>'; }).join(''); });
      elEmo.innerHTML = h; elEmo.scrollTop = 0;
      root.classList.add('emoji');
      var icons = (emoRecent.length ? [0] : []).concat([1, 2, 3, 4, 5, 6, 7, 8]);
      var cats = icons.map(function (ci, n) { return '<div class="ic' + (n === 0 ? ' on' : '') + '" data-k="cat:' + n + '"><svg viewBox="0 0 24 24">' + CATI[ci] + '</svg></div>'; }).join('');
      elBot.innerHTML = '<div class="ic" data-k="abc" style="font-size:calc(17*var(--u));color:var(--tx);width:auto">ABC</div><div class="cats">' + cats + '</div><div class="ic" data-k="del">' + SVG.del.replace('<svg', '<svg style="fill:var(--tx);width:22px;height:22px"') + '</div>';
      elEmo.onscroll = function () {
        var hs = elEmo.querySelectorAll('h6'), cur = 0, i; for (i = 0; i < hs.length; i++) if (hs[i].offsetTop - elEmo.offsetTop <= elEmo.scrollTop + 8) cur = i;
        Array.prototype.forEach.call(elBot.querySelectorAll('.cats .ic'), function (c, n) { c.classList.toggle('on', n === cur); });
      };
    }

    /* ---- predictions ---- */
    function paintPred() {
      var w = curWord(), s = ['', '', ''], d = dict(), bold = 1;
      if (S.kind === 'password' || S.kind === 'number' || S.kind === 'decimal' || S.kind === 'tel') { elPred.forEach(function (e) { e.textContent = ''; }); S.sug = s; return; }
      if (w) {
        var lw = w.toLowerCase(), cands = [], seen = {}, i, c;
        function add(x) { if (x && !seen[x.toLowerCase()] && x.toLowerCase() !== lw) { seen[x.toLowerCase()] = 1; cands.push(matchCase(w, x)); } }
        var ac = autocorrect(w);
        var inDict = d.set.has(lw) || d.proper.has(w);
        if (ac && S.ac && !S.ignore[lw]) add(ac);
        if (!inDict) { var cr = corrections(lw, 3); for (i = 0; i < cr.length; i++) add(cr[i]); }
        var comp = complete(lw, 5); for (i = 0; i < comp.length; i++) add(comp[i]);
        if (inDict) { s[0] = cands[0] || ''; s[1] = w; s[2] = cands[1] || ''; bold = 1; }
        else { s[0] = '"' + w + '"'; s[1] = cands[0] || w; s[2] = cands[1] || ''; bold = 1; }
        S.sug = [inDict ? s[0] : w, s[1], s[2]];
      } else {
        var pw = prevWord().toLowerCase(), nx = NEXT[pw] || (atSentenceStart() ? ['I', 'The', "I'm"] : ['the', 'I', 'and']);
        if (atSentenceStart() && !NEXT[pw]) nx = ['I', 'The', "I'm"];
        s = [nx[0] || '', nx[1] || '', nx[2] || '']; S.sug = s.slice(); bold = -1;
      }
      for (var j = 0; j < 3; j++) { elPred[j].textContent = s[j]; elPred[j].classList.toggle('b', j === 1 && bold === 1); }
    }
    function applySuggestion(i) {
      var w = curWord(), t = S.sug[i]; if (!t) return;
      if (w) io.del(w.length);
      io.insert(t + ' '); S.corr = null; S.ignore[t.toLowerCase()] = 1; afterInsert(); autoShift();
    }

    /* ---- shift / auto-capitalise ---- */
    function autoShift() {
      if (S.layer !== 'l' || S.shift === 2) return;
      var f = io.field ? io.field() : {};
      var want = f.caps === 'none' ? false : (f.caps === 'words' ? /(^|\s)$/.test(ctx()) || ctx() === '' : (f.caps === 'characters' ? true : atSentenceStart()));
      if (S.kind === 'email' || S.kind === 'url' || S.kind === 'password') want = false;
      if (want && S.shift === 0) { S.shift = 1; S.auto = true; build(); } else if (!want && S.auto && S.shift === 1) { S.shift = 0; S.auto = false; build(); }
    }
    function afterInsert() { paintPred(); }

    /* ---- typing ---- */
    function type(ch) {
      if (io.vibrate) io.vibrate();
      var isLetter = /[A-Za-zÀ-ɏ]/.test(ch);
      if (/[ .,;:!?)]/.test(ch) && ch !== '') doCorrect(ch);
      if (S.layer === 'l' && S.shift && isLetter) ch = ch.toUpperCase();
      // lone "i" typed as lowercase letter becomes "I" when the word ends (handled by CONTR)
      io.insert(ch);
      S.corr = null;
      if (S.shift === 1) { S.shift = 0; S.auto = false; build(); }
      if (S.layer === 'n' && /[A-Za-z]/.test(ch) === false && S.kind !== 'email' && S.kind !== 'url' && /[ ]/.test(ch) === false) { /* iOS stays on the number layer for one punctuation key then returns after space */ }
      autoShift(); afterInsert();
    }
    function doCorrect(next) {
      var f = io.field ? io.field() : {};
      if (!S.ac || f.ac === false) return;
      var w = curWord(); if (!w) return;
      var lw = w.toLowerCase(); if (S.ignore[lw]) return;
      var c = autocorrect(w); if (!c || c === w) return;
      io.del(w.length); io.insert(c); S.corr = { orig: w, corr: c, tail: next };
    }
    function space() {
      if (io.vibrate) io.vibrate();
      var c = ctx(), now = Date.now();
      // double-space -> ". "
      if (now - S.last < 420 && /[A-Za-z0-9À-ɏ)"'”]\s$/.test(c) && !/\s\s$/.test(c) && S.kind !== 'email' && S.kind !== 'url' && S.kind !== 'password') {
        io.del(1); io.insert('. '); S.last = 0; S.corr = null; autoShift(); afterInsert(); return;
      }
      S.last = now;
      doCorrect(' ');
      io.insert(' ');
      if (S.layer !== 'l' && S.layer !== undefined && S.kind !== 'email') { /* stay */ }
      if (S.layer === 'n' || S.layer === 's') { S.layer = 'l'; build(); }
      autoShift(); afterInsert();
    }
    function backspace() {
      if (io.vibrate) io.vibrate();
      var cc = S.corr;
      if (cc && ctx().slice(-(cc.corr.length + cc.tail.length)) === cc.corr + cc.tail) {
        io.del(cc.corr.length + cc.tail.length); io.insert(cc.orig); S.ignore[cc.orig.toLowerCase()] = 1; S.corr = null; afterInsert(); autoShift(); return;
      }
      io.del(1); S.corr = null; afterInsert(); autoShift();
    }
    function ret() {
      if (io.vibrate) io.vibrate();
      doCorrect('\n'); io.enter(); S.corr = null; autoShift(); afterInsert();
    }

    /* ---- key press handling (pointer driven, hit area includes the gaps) ---- */
    function keyAt(x, y) {
      var el = document.elementFromPoint(x, y); if (!el) return null;
      var k = el.closest ? el.closest('[data-k],[data-e]') : null; if (k && root.contains(k)) return k;
      // gap between rows / above the top row: snap to the nearest key in the touched row
      var rr = root.getBoundingClientRect(); if (y < rr.top || y > rr.bottom) return null;
      return null;
    }
    function bubble(k) {
      if (!k || !k.classList.contains('k') || k.classList.contains('sp') || k.classList.contains('space')) { elPop.style.display = 'none'; return; }
      var r = k.getBoundingClientRect(), rr = root.getBoundingClientRect(), u = rr.width / 390;
      var w = r.width + 18 * u, h = r.height + 40 * u;
      elPop.textContent = k.querySelector('.c').textContent;
      elPop.style.cssText = 'display:flex;left:' + Math.max(2, Math.min(rr.width - w - 2, r.left - rr.left - 9 * u)) + 'px;top:' + (r.top - rr.top - 46 * u) + 'px;width:' + w + 'px;height:' + h + 'px';
    }
    function press(k) {
      var id = k.getAttribute('data-k'), e = k.getAttribute('data-e');
      if (e) { io.insert(e); useEmoji(e); afterInsert(); return; }
      if (id && id.indexOf('cat:') === 0) { var hs = elEmo.querySelectorAll('h6'), h6 = hs[+id.slice(4)]; if (h6) elEmo.scrollTo({ top: h6.offsetTop - elEmo.offsetTop - 2, behavior: 'smooth' }); return; }
      if (id === 'del') { backspace(); return; }
      if (id === 'space') { space(); return; }
      if (id === 'ret') { ret(); return; }
      if (id === 'shift') {
        var now = Date.now();
        if (S.shift === 2) S.shift = 0; else if (S.shift === 1 && now - S.last < 350 && !S.auto) S.shift = 2; else S.shift = S.shift ? 0 : 1;
        S.auto = false; S.last = now; build(); return;
      }
      if (id === 'layer') { S.layer = S.layer === 'l' ? 'n' : 'l'; S.shift = 0; build(); if (S.layer === 'l') autoShift(); return; }
      if (id === 'num') { S.layer = 'n'; build(); return; }
      if (id === 'sym') { S.layer = 's'; build(); return; }
      if (id === 'emoji') { if (io.globe) { io.globe(); return; } buildEmoji(); return; }
      if (id === 'abc') { root.classList.remove('emoji'); build(); return; }
      if (id === 'mic') { if (io.mic) io.mic(); return; }
      if (id === '' || id == null) return;
      if (S.kind === 'number' || S.kind === 'decimal' || S.kind === 'tel') { if (io.vibrate) io.vibrate(); io.insert(id); return; }
      type(id);
    }
    var cur = null, accShown = false, accIdx = -1, accList = [];
    function clearHold() { if (S.timer) { clearTimeout(S.timer); S.timer = null; } if (S.rep) { clearInterval(S.rep); S.rep = null; } }
    function hideAcc() { elAcc.style.display = 'none'; accShown = false; accIdx = -1; }
    function showAcc(k, list) {
      var base = k.getAttribute('data-k') || ''; var lst = list || ACCENT[base.toLowerCase()]; if (!lst || S.layer === undefined) return false;
      accList = Array.from(lst); if (!list && S.layer === 'l' && S.shift) accList = accList.map(function (c) { return c.toUpperCase(); });
      elAcc.innerHTML = accList.map(function (c) { return '<i>' + c + '</i>'; }).join('');
      var r = k.getBoundingClientRect(), rr = root.getBoundingClientRect(), u = rr.width / 390, w = accList.length * 36 * u + 8 * u;
      elAcc.style.display = 'flex'; elAcc.style.left = Math.max(2, Math.min(rr.width - w - 2, r.left - rr.left - (r.left > rr.width / 2 ? w - r.width : 0))) + 'px'; elAcc.style.top = (r.top - rr.top - 58 * u) + 'px';
      accShown = true; elPop.style.display = 'none'; accIdx = 0; Array.prototype.forEach.call(elAcc.children, function (c, i) { c.classList.toggle('on', i === 0); }); return true;
    }
    root.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var pr = e.target.closest && e.target.closest('.pred .s');
      if (pr) { var idx = Array.prototype.indexOf.call(elPred, pr); if (idx >= 0) { pr.classList.add('dn'); applySuggestion(idx); } return; }
      var k = keyAt(e.clientX, e.clientY); if (!k) return;
      try { root.setPointerCapture(e.pointerId); } catch (x) {}
      cur = k; k.classList.add('dn'); bubble(k); clearHold();
      var id = k.getAttribute('data-k');
      if (id === 'del') { backspace(); S.timer = setTimeout(function () { S.rep = setInterval(backspace, 60); }, 420); cur = null; k.classList.remove('dn'); return; }
      var em = k.getAttribute('data-e'); if (em && TONE.test(em)) S.timer = setTimeout(function () { showAcc(k, tones(em)); }, 430);
      if (k.classList.contains('k') && !k.classList.contains('sp') && ACCENT[(id || '').toLowerCase()]) S.timer = setTimeout(function () { showAcc(k); }, 430);
    }, { passive: false });
    root.addEventListener('pointermove', function (e) {
      if (accShown) {
        var el = document.elementFromPoint(e.clientX, e.clientY), i = el && el.parentNode === elAcc ? Array.prototype.indexOf.call(elAcc.children, el) : -1;
        // accent strip ignores pointer events, so pick by x
        var ar = elAcc.getBoundingClientRect(), idx = Math.floor((e.clientX - ar.left - 4) / Math.max(1, (ar.width - 8) / accList.length)); idx = Math.max(0, Math.min(accList.length - 1, idx));
        accIdx = idx; Array.prototype.forEach.call(elAcc.children, function (c, j) { c.classList.toggle('on', j === idx); }); return;
      }
      if (!cur) return;
      var k = keyAt(e.clientX, e.clientY);
      if (k !== cur) { cur.classList.remove('dn'); clearHold(); cur = k; if (k) { k.classList.add('dn'); bubble(k); } else elPop.style.display = 'none'; }
    });
    function up(e) {
      clearHold(); elPop.style.display = 'none';
      var pr = root.querySelector('.pred .s.dn'); if (pr) pr.classList.remove('dn');
      if (accShown) { var ch = accList[accIdx]; hideAcc(); if (cur) cur.classList.remove('dn'); cur = null; if (ch) { if (io.vibrate) io.vibrate(); io.insert(ch); S.corr = null; if (S.shift === 1) { S.shift = 0; S.auto = false; build(); } autoShift(); afterInsert(); } return; }
      if (!cur) return;
      var k = cur; cur.classList.remove('dn'); cur = null; if (e && e.type === 'pointercancel') return; press(k);
    }
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    return {
      el: root,
      configure: function (f) {
        f = f || {}; var changed = (S.kind !== (f.kind || 'text')) || (S.hint !== (f.hint || ''));
        S.kind = f.kind || 'text'; S.hint = f.hint || ''; S.ac = f.ac !== false; S.layer = (S.kind === 'tel' || S.kind === 'number') ? 'l' : 'l';
        root.classList.remove('emoji'); S.shift = 0; S.auto = false; S.corr = null; S.ignore = {};
        build(); autoShift();
      },
      refresh: function () { paintPred(); autoShift(); },
      setDark: setDark, height: function () { return root.offsetHeight; }
    };
  }

  /* ============================ launcher integration ============================ */
  var IOSKB = { Keyboard: Keyboard, dict: dict, autocorrect: autocorrect, complete: complete };

  function fieldKind(el) {
    var t = (el.getAttribute('type') || 'text').toLowerCase(), im = (el.getAttribute('data-kbkind') || el.getAttribute('data-inputmode') || el.getAttribute('data-im') || '').toLowerCase();
    if (im) return im;
    if (t === 'password') return 'password'; if (t === 'email') return 'email'; if (t === 'url') return 'url';
    if (t === 'number') return 'number'; if (t === 'tel') return 'tel';
    return 'text';
  }
  function isTextField(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    var tn = el.tagName; if (tn === 'TEXTAREA') return !el.readOnly && !el.disabled;
    if (tn !== 'INPUT') return false;
    var t = (el.getAttribute('type') || 'text').toLowerCase();
    return ['text', 'search', 'password', 'email', 'url', 'number', 'tel', ''].indexOf(t) >= 0 && !el.readOnly && !el.disabled;
  }
  IOSKB.attach = function () {
    if (IOSKB._on) return; IOSKB._on = true;
    var target = null, kb = null, hideT = null;
    function before() {
      var el = target; if (!el) return '';
      try {
        if (el.isContentEditable) { var s = window.getSelection(); if (!s.rangeCount) return ''; var r = s.getRangeAt(0).cloneRange(); r.setStart(el, 0); return r.toString(); }
        var p = el.selectionStart; if (p == null) return el.value || ''; return (el.value || '').slice(0, p);
      } catch (e) { return el.value || ''; }
    }
    function fire(el, t, type) { try { el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: type || 'insertText', data: t == null ? null : t })); } catch (e) { el.dispatchEvent(new Event('input', { bubbles: true, composed: true })); } }
    var io = {
      ctx: before,
      field: function () { var el = target; return el ? { caps: el.getAttribute('autocapitalize') || (el.tagName === 'TEXTAREA' ? 'sentences' : 'none'), ac: acOn(el) } : {}; },
      insert: function (t) {
        var el = target; if (!el) return;
        if (el.isContentEditable) { document.execCommand('insertText', false, t); return; }
        try { var s = el.selectionStart, e2 = el.selectionEnd; if (s == null) throw 0; el.setRangeText(t, s, e2, 'end'); } catch (e) { el.value = (el.value || '') + t; }
        fire(el, t);
      },
      del: function (n) {
        var el = target; if (!el) return;
        if (el.isContentEditable) { for (var i = 0; i < n; i++) document.execCommand('delete'); return; }
        try {
          var s = el.selectionStart, e2 = el.selectionEnd; if (s == null) throw 0;
          if (s !== e2) { el.setRangeText('', s, e2, 'end'); }
          else if (s > 0) { var cut = n; var v = el.value; if (n === 1 && s > 1 && /[\uD800-\uDBFF]/.test(v[s - 2]) && /[\uDC00-\uDFFF]/.test(v[s - 1])) cut = 2; el.setRangeText('', Math.max(0, s - cut), s, 'end'); }
        } catch (e) { el.value = (el.value || '').slice(0, Math.max(0, (el.value || '').length - n)); }
        fire(el, null, 'deleteContentBackward');
      },
      enter: function () {
        var el = target; if (!el) return;
        if (el.tagName === 'TEXTAREA') { io.insert('\n'); return; }
        if (el.isContentEditable) { document.execCommand('insertLineBreak'); return; }
        ['keydown', 'keypress', 'keyup'].forEach(function (n) { el.dispatchEvent(new KeyboardEvent(n, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, composed: true })); });
        var h = (el.getAttribute('enterkeyhint') || '').toLowerCase();
        if (h === 'done' || h === 'go' || h === 'search' || h === 'send') el.blur();
      },
      vibrate: function () { try { navigator.vibrate && navigator.vibrate(6); } catch (e) {} },
      mic: window.Android && window.Android.dictate ? function () { window.Android.dictate(); } : null
    };
    function acOn(el) {
      if (el.getAttribute('autocorrect') === 'off' || el.getAttribute('spellcheck') === 'false' || el.hasAttribute('data-nocorrect')) return false;
      var k = fieldKind(el); if (k !== 'text') return false;
      return el.tagName === 'TEXTAREA' || el.isContentEditable || el.hasAttribute('data-ac') || (el.getAttribute('type') || '') === 'search';
    }
    function ensure() { if (!kb) { kb = Keyboard(document.body, io); } return kb; }
    function setPad(h) {
      document.documentElement.style.setProperty('--kbh', h + 'px'); document.body.classList.toggle('kb', h > 0);
    }
    function showFor(el) {
      clearTimeout(hideT); target = el; var k = ensure();
      k.configure({ kind: fieldKind(el), hint: (el.getAttribute('enterkeyhint') || (el.tagName === 'TEXTAREA' ? 'return' : '')).toLowerCase(), ac: acOn(el) });
      k.el.classList.add('show'); setPad(k.height());
      setTimeout(function () { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }, 60);
    }
    function hideKb() { if (!kb) return; kb.el.classList.remove('show'); setPad(0); target = null; }
    function suppress(el) { try { if (el.getAttribute('inputmode') !== 'none') el.setAttribute('inputmode', 'none'); } catch (e) {} }
    function pathEl(e) { var p = e.composedPath ? e.composedPath() : []; return p.length ? p[0] : e.target; }
    ['pointerdown', 'touchstart', 'mousedown', 'focusin'].forEach(function (n) {
      document.addEventListener(n, function (e) { var el = pathEl(e); if (isTextField(el)) suppress(el); }, true);
    });
    document.addEventListener('focusin', function (e) { var el = pathEl(e); if (isTextField(el)) { suppress(el); showFor(el); } }, true);
    document.addEventListener('focusout', function (e) {
      var el = pathEl(e); if (el !== target) return;
      hideT = setTimeout(function () {
        var a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
        if (!isTextField(a)) hideKb();
      }, 60);
    }, true);
    // the selection moves while typing: refresh suggestions when the caret moves by touch
    document.addEventListener('selectionchange', function () { if (kb && target) kb.refresh(); });
    var st = document.createElement('style');
    st.textContent = 'body.kb .sheet{padding-bottom:calc(40px + var(--kbh,0px))!important}body.kb #stHost,body.kb #phHost,body.kb #storeHost,body.kb #ccHost,body.kb #weatherHost,body.kb #musicHost,body.kb #biHost{bottom:var(--kbh,0px)!important}';
    document.head.appendChild(st);
    IOSKB.hide = hideKb;
  };

  /* ============================ Android input-method service ============================ */
  IOSKB.mountIME = function (bridge) {
    var ctxText = '', field = { kind: 'text', hint: '', ac: true, caps: 'sentences' }, kb;
    var io = {
      ctx: function () { return ctxText; },
      field: function () { return field; },
      insert: function (t) { ctxText = (ctxText + t).slice(-80); bridge.commit(t); },
      del: function (n) { ctxText = ctxText.slice(0, Math.max(0, ctxText.length - n)); bridge.del(n); },
      enter: function () { bridge.enter(); },
      globe: function () { bridge.switchIme(); },
      vibrate: function () { try { bridge.vibrate && bridge.vibrate(); } catch (e) {} },
      mic: null
    };
    kb = Keyboard(document.body, io);
    kb.el.classList.add('show'); kb.el.style.transition = 'none';
    document.body.style.cssText = 'margin:0;background:transparent;overflow:hidden';
    window.IOSKB_IME = {
      field: function (f) { field = f || field; ctxText = (f && f.before) || ''; kb.configure({ kind: field.kind, hint: field.hint, ac: field.ac }); bridge.resize && bridge.resize(Math.ceil(kb.height())); },
      ctx: function (t) { ctxText = t || ''; kb.refresh(); },
      dark: function (v) { kb.setDark(v); }
    };
    kb.configure(field); setTimeout(function () { bridge.resize && bridge.resize(Math.ceil(kb.height())); }, 50);
  };

  window.IOSKB = IOSKB;
})();
