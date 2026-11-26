/* Échange 45 · shared engine for every lesson in /french/echange-45/
   Tabs, French audio, exercise sets (choice, fill, match, stream, order, speak, flash),
   a review deck of mistakes per lesson, and XP shared across the unit.
   Each page: <body data-store="…" data-slug="…">, then Kit.mount({setId:{…}}). */
(function () {
"use strict";

var LESSONS = [
  { slug: "se-ou-pas-se",         t: "Se ou pas se ?",            s: "Verbes pronominaux · accord" },
  { slug: "questions",            t: "Pardon ?",                   s: "Questions · lequel" },
  { slug: "le-temps-qui-passe",   t: "Le temps qui passe",         s: "Pendant, depuis, dans…" },
  { slug: "fabrique-a-noms",      t: "La fabrique à noms",         s: "Adjectif → nom" },
  { slug: "sens-et-corps",        t: "Les cinq sens et le corps",  s: "Sens · nez · mains" },
  { slug: "meteo-betes-fleurs",   t: "Météo, bêtes et fleurs",     s: "Nuances · images" },
  { slug: "bistrot-et-coulisses", t: "Du bistrot aux coulisses",   s: "Argot · politique" }
];
LESSONS.forEach(function (l) { l.href = "/french/echange-45/" + l.slug + "/"; l.store = "e45-" + l.slug; });

var B = document.body, STORE = B.dataset.store || "e45-misc", SLUG = B.dataset.slug || "";

/* ---------- storage ---------- */
function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
var weak = get(STORE, {}), cards = get(STORE + "-cards", {});
if (typeof weak !== "object" || Array.isArray(weak)) weak = {};
function plain(h) { var d = document.createElement("div"); d.innerHTML = String(h == null ? "" : h); return (d.textContent || "").replace(/\s+/g, " ").trim(); }
function miss(key, card) {
  weak[key] = Math.min((weak[key] || 0) + 1, 3);
  if (card) cards[key] = { q: card.q, a: card.a, n: card.n || "" };
  put(STORE, weak); put(STORE + "-cards", cards); badge();
}
function hit(key) {
  if (weak[key] > 0) { weak[key]--; if (!weak[key]) delete weak[key]; put(STORE, weak); badge(); }
}
function dueCount() { var n = 0; for (var k in weak) if (weak[k] > 0 && cards[k]) n++; return n; }

/* ---------- XP and encouragement ---------- */
var XPK = "e45-xp", xp = +get(XPK, 0) || 0;
var LEVELS = [[0, "Touriste"], [150, "Habitué"], [400, "Pilier de bistrot"], [900, "Fin connaisseur"], [1800, "Immortel de l'Académie"]];
function level() { var l = LEVELS[0]; LEVELS.forEach(function (x) { if (xp >= x[0]) l = x; }); return l[1]; }
function renderXP() { var el = document.getElementById("xp"); if (el) el.innerHTML = "<b>" + xp + " XP</b>" + level(); }
function gain(n) {
  var before = level(); xp += n; put(XPK, xp); renderXP();
  if (level() !== before) toast("Nouveau titre : " + level() + " 🎉");
}
var run = 0;
var CHEERS = { 3: "3 d'affilée : au poil !", 5: "5 de suite : tu as la main heureuse.", 8: "8 ! Tu mènes ces exercices par le bout du nez.", 12: "12 sans faute : les doigts dans le nez.", 20: "20 ! L'Académie te réserve un fauteuil." };
var OOPS = ["Aïe. Ça te pendait au nez.", "Raté, mais c'est en se trompant qu'on apprend (avec se !).", "Pas de panique : ne t'affole pas.", "On ne va pas en faire tout un fromage.", "Même Molière hésitait. Enfin… peut-être."];
function right() { run++; if (CHEERS[run]) toast(CHEERS[run]); }
function wrong() { if (run >= 5) toast("Série de " + run + " cassée. On repart !"); else if (Math.random() < .22) toast(OOPS[Math.floor(Math.random() * OOPS.length)]); run = 0; }
var tEl, tTimer;
function toast(msg) {
  if (!tEl) { tEl = document.createElement("div"); tEl.className = "toast"; tEl.setAttribute("role", "status"); document.body.appendChild(tEl); }
  tEl.textContent = msg; tEl.classList.add("on"); clearTimeout(tTimer);
  tTimer = setTimeout(function () { tEl.classList.remove("on"); }, 2200);
}

/* ---------- audio ---------- */
var SP = "speechSynthesis" in window, voice = null;
function pickVoice() {
  if (!SP) return;
  var vs = speechSynthesis.getVoices().filter(function (v) { return /^fr/i.test(v.lang); });
  function by(re) { return vs.filter(function (v) { return re.test(v.lang); }); }
  var good = vs.filter(function (v) { return /Google|Amélie|Thomas|Audrey|Marie|Natural|Premium|Enhanced/i.test(v.name); });
  voice = by(/fr-CH/i)[0] || good.filter(function (v) { return /fr-FR/i.test(v.lang); })[0] || by(/fr-FR/i)[0] || vs[0] || null;
}
if (SP) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speakable(t) {
  return plain(t).replace(/_{2,}/g, "…").replace(/\bqqn\b/g, "quelqu'un").replace(/\bqqch\b/g, "quelque chose").replace(/[→↔⚠️✅❌]/g, " ");
}
function say(t, rate, onend) {
  if (!SP) { if (onend) onend(); return; }
  speechSynthesis.cancel();
  var u = new SpeechSynthesisUtterance(speakable(t));
  u.lang = "fr-FR"; if (voice) u.voice = voice; u.rate = rate || .95;
  if (onend) { u.onend = onend; u.onerror = onend; }
  speechSynthesis.speak(u);
}
document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-say]");
  if (b) { e.preventDefault(); say(b.getAttribute("data-say") || b.textContent, b.hasAttribute("data-slow") ? .65 : .95); }
});
function sayBtn(text, slow) {
  if (!SP) return "";
  return '<button type="button" class="say" aria-label="Écouter' + (slow ? " lentement" : "") + '" data-say="' + esc(speakable(text)) + '"' + (slow ? " data-slow" : "") + ">" + (slow ? "🐢" : "▶") + "</button>";
}
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
function wireTts(root) {
  (root || document).querySelectorAll(".tts:not([data-w])").forEach(function (el) {
    el.setAttribute("data-w", "1");
    if (!SP) return;
    var t = el.getAttribute("data-t") || el.textContent;
    el.insertAdjacentHTML("afterend", sayBtn(t));
  });
}

/* ---------- answer checking ---------- */
function norm(s) {
  return String(s).normalize("NFC").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[«»"“”]/g, "")
    .replace(/\s+([?!.,;:])/g, "$1").replace(/\s+/g, " ").trim().replace(/[.?!…;:,]+$/, "").trim();
}
function fold(s) { return norm(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/-/g, " ").replace(/\s+/g, " "); }
function arr(a) { return Array.isArray(a) ? a : [a]; }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ---------- set shell and score ---------- */
function shell(el, def, total) {
  el.classList.add("set");
  el.innerHTML = '<div class="set-h"><div>' + (def.src ? '<span class="src">' + def.src + "</span>" : "") +
    "<h3>" + def.title + "</h3>" + (def.instr ? '<p class="instr">' + def.instr + "</p>" : "") + "</div>" +
    (total ? '<div class="score"><span class="sc">0 / ' + total + '</span><span class="bar"><i></i></span><button type="button" class="btn sm ghost rs" title="Recommencer" aria-label="Recommencer">↺</button></div>' : "") +
    '</div><div class="set-b"></div>';
  var st = { ok: 0, done: 0, total: total, res: [] };
  st.update = function () {
    var sc = el.querySelector(".sc"); if (!sc) return;
    sc.textContent = st.ok + " / " + st.total;
    el.querySelector(".bar i").style.width = (100 * st.ok / st.total) + "%";
    if (st.done === st.total && !st.fin) {
      st.fin = true;
      var pct = st.ok / st.total;
      toast(pct === 1 ? "Parfait : " + st.ok + "/" + st.total + " !" : pct >= .7 ? "Bien joué : " + st.ok + "/" + st.total : st.ok + "/" + st.total + ". Les erreurs t'attendent dans « Révision ».");
      if (pct === 1) gain(15);
      if (def.done) def.done(st.res, el);
    }
  };
  var rs = el.querySelector(".rs"); if (rs) rs.onclick = function () { render(el, def); };
  return { body: el.querySelector(".set-b"), st: st };
}

/* ---------- choice ---------- */
function rChoice(el, def, id) {
  var items = def.shuffle ? shuffle(def.items) : def.items;
  var sh = shell(el, def, items.length), st = sh.st;
  items.forEach(function (it, i) {
    var key = id + ":" + (def.items.indexOf(it));
    var opts = it.o || def.o, d = document.createElement("div"); d.className = "item";
    var hasAudio = it.audio != null;
    d.innerHTML = '<p class="q"><span class="num">' + (i + 1) + ".</span>" +
      (hasAudio ? '<button type="button" class="btn sm solid au">▶ Écouter</button> <span class="qt blur">' + (it.q || it.audio) + "</span>" : it.q) +
      "</p>" + '<div class="opts"></div><div class="note"></div>';
    var box = d.querySelector(".opts");
    var list = def.keep || it.keep ? opts : shuffle(opts);
    list.forEach(function (o) {
      var b = document.createElement("button"); b.type = "button"; b.className = "opt"; b.innerHTML = o;
      b.onclick = function () {
        var good = arr(it.a).indexOf(o) > -1;
        box.querySelectorAll(".opt").forEach(function (x) {
          x.disabled = true;
          if (arr(it.a).indexOf(x.innerHTML) > -1 || arr(it.a).map(plain).indexOf(plain(x.innerHTML)) > -1) x.classList.add("ok");
          else if (x === b) x.classList.add("bad"); else x.classList.add("dim");
        });
        if (good) { st.ok++; gain(10); right(); hit(key); }
        else { wrong(); miss(key, { q: it.q || it.audio, a: arr(it.a)[0], n: it.n }); }
        st.done++; st.res.push({ it: it, ok: good });
        var qt = d.querySelector(".qt"); if (qt) qt.classList.remove("blur");
        var n = d.querySelector(".note");
        n.innerHTML = (good ? '<b class="v">✓ </b>' : '<b class="x">✗ </b><b>' + arr(it.a)[0] + "</b>. ") + (it.n || "") + (it.say ? " " + sayBtn(it.say) : "");
        n.classList.add("on"); st.update();
      };
      box.appendChild(b);
    });
    var au = d.querySelector(".au"); if (au) au.onclick = function () { say(it.audio, def.rate || .9); };
    sh.body.appendChild(d);
  });
}

/* ---------- fill ---------- */
function rFill(el, def, id) {
  var items = def.shuffle ? shuffle(def.items) : def.items;
  var sh = shell(el, def, items.length), st = sh.st;
  items.forEach(function (it, i) {
    var key = id + ":" + def.items.indexOf(it), tries = 0, closed = false;
    var d = document.createElement("div"); d.className = "item";
    var parts = String(it.q).split(/_{3,}/);
    var w = Math.max.apply(null, arr(it.a).map(function (a) { return a.length; }));
    var inp = '<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="fr" aria-label="Réponse"' +
      (parts.length > 1 ? ' style="--w:' + Math.min(Math.max(w * 11 + 40, 110), 420) + 'px"' : ' class="wide"') + ">";
    d.innerHTML = '<div class="q"><span class="num">' + (i + 1) + ".</span>" +
      (parts.length > 1 ? '<span class="fill">' + parts[0] + inp + parts.slice(1).join("") + "</span>" : parts[0] + '<div class="fill" style="margin-top:8px">' + inp + "</div>") +
      '</div><div class="acts"><button type="button" class="btn sm solid ck">Vérifier</button><button type="button" class="btn sm ghost hn">Indice</button><button type="button" class="btn sm ghost sl">Solution</button></div><div class="note"></div>';
    var input = d.querySelector("input"), note = d.querySelector(".note");
    function finish(ok, msg) {
      closed = true; input.disabled = true;
      d.querySelectorAll(".acts button").forEach(function (b) { b.disabled = true; });
      st.done++; if (ok) st.ok++; st.res.push({ it: it, ok: ok });
      note.innerHTML = msg + (it.n ? " " + it.n : "") + " " + sayBtn(fullSentence(it));
      note.classList.add("on"); st.update();
    }
    function check() {
      if (closed) return;
      var v = input.value; if (!v.trim()) { input.focus(); return; }
      var ans = arr(it.a), n = norm(v), f = fold(v);
      if (ans.some(function (a) { return norm(a) === n; })) {
        input.className = "ok"; if (tries === 0) { gain(10); hit(key); } else gain(4); right();
        finish(true, '<b class="v">✓ ' + (tries ? "Corrigé, bravo." : "Exact.") + "</b>");
      } else if (ans.some(function (a) { return fold(a) === f; })) {
        input.className = "near"; wrong(); miss(key, { q: it.q, a: ans[0], n: "Attention aux accents ou aux traits d'union. " + (it.n || "") });
        finish(false, '<b class="x">Presque :</b> attention aux accents ou aux traits d\'union → <b>' + ans[0] + "</b>.");
      } else {
        tries++; input.className = "bad"; input.classList.add("shake");
        setTimeout(function () { input.classList.remove("shake"); }, 400);
        if (tries >= 2) { wrong(); miss(key, { q: it.q, a: ans[0], n: it.n }); finish(false, '<b class="x">✗</b> La réponse : <b>' + ans[0] + "</b>."); }
        else { note.innerHTML = "Pas tout à fait. Encore un essai" + (it.h ? " : " + it.h : "") + "."; note.classList.add("on"); input.select(); }
      }
    }
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); check(); } });
    d.querySelector(".ck").onclick = check;
    d.querySelector(".hn").onclick = function () {
      var a = arr(it.a)[0]; note.innerHTML = "💡 " + (it.h || ("Ça commence par « " + a.slice(0, Math.max(2, Math.ceil(a.length / 4))) + "… »")); note.classList.add("on"); input.focus();
    };
    d.querySelector(".sl").onclick = function () {
      if (closed) return; input.value = arr(it.a)[0]; input.className = "bad"; wrong();
      miss(key, { q: it.q, a: arr(it.a)[0], n: it.n }); finish(false, "La réponse : <b>" + arr(it.a)[0] + "</b>.");
    };
    sh.body.appendChild(d);
  });
}
function fullSentence(it) {
  var a = arr(it.a)[0], parts = String(it.q).split(/_{3,}/);
  return parts.length > 1 ? parts[0] + a + parts.slice(1).join("") : a;
}

/* ---------- match ---------- */
function rMatch(el, def, id) {
  var per = def.per || 6, pairs = def.shuffle === false ? def.pairs.slice() : shuffle(def.pairs), rounds = [];
  for (var i = 0; i < pairs.length; i += per) rounds.push(pairs.slice(i, i + per));
  var sh = shell(el, def, pairs.length), st = sh.st, r = 0;
  function round() {
    var set = rounds[r], left = null, right_ = null, done = 0, bad = {};
    sh.body.innerHTML = '<div class="match"><div class="col L"></div><div class="col R"></div></div><div class="note on" style="display:none"></div><div class="round"><span>Manche ' + (r + 1) + " / " + rounds.length + "</span></div>";
    var L = sh.body.querySelector(".L"), R = sh.body.querySelector(".R"), note = sh.body.querySelector(".note");
    function mk(col, txt, idx, side) {
      var b = document.createElement("button"); b.type = "button"; b.className = "tile"; b.innerHTML = txt; b.dataset.i = idx; b.dataset.s = side;
      b.onclick = function () { pick(b); }; col.appendChild(b);
    }
    set.forEach(function (p, k) { mk(L, p[0], k, "L"); });
    shuffle(set.map(function (p, k) { return k; })).forEach(function (k) { mk(R, set[k][1], k, "R"); });
    function pick(b) {
      if (b.classList.contains("done")) return;
      if (b.dataset.s === "L") { if (left) left.classList.remove("sel"); left = b; } else { if (right_) right_.classList.remove("sel"); right_ = b; }
      b.classList.add("sel");
      if (left && right_) {
        var a = left, c = right_; left = right_ = null;
        var p = set[+a.dataset.i], key = id + ":" + def.pairs.indexOf(p);
        if (a.dataset.i === c.dataset.i) {
          a.className = c.className = "tile done"; a.disabled = c.disabled = true; done++;
          if (!bad[a.dataset.i]) { st.ok++; gain(8); hit(key); right(); }
          st.done++; st.res.push({ it: p, ok: !bad[a.dataset.i] });
          note.style.display = "block"; note.innerHTML = '<b class="v">✓</b> <b>' + p[0] + "</b> → " + p[1] + (p[2] ? ". " + p[2] : "") + " " + sayBtn(p[3] || (p[0] + " " + p[1]));
          if (SP && def.speak !== false) say(p[3] || plain(p[0]) + ", " + plain(p[1]), 1);
          st.update();
          if (done === set.length && r < rounds.length - 1) {
            var nx = document.createElement("button"); nx.type = "button"; nx.className = "btn solid sm"; nx.textContent = "Manche suivante →";
            nx.onclick = function () { r++; round(); }; sh.body.querySelector(".round").appendChild(nx);
          }
        } else {
          a.classList.remove("sel"); c.classList.remove("sel"); c.classList.add("bad", "shake");
          setTimeout(function () { c.classList.remove("bad", "shake"); }, 450);
          if (!bad[a.dataset.i]) { bad[a.dataset.i] = 1; wrong(); miss(key, { q: p[0], a: p[1], n: p[2] }); }
        }
      }
    }
  }
  round();
}

/* ---------- stream: sort one card at a time, with a 60-second challenge ---------- */
var activeStream = null;
document.addEventListener("keydown", function (e) {
  if (!activeStream || /input|textarea/i.test((e.target.tagName || ""))) return;
  if (!activeStream.el.closest("section.view.on")) return;
  var n = parseInt(e.key, 10);
  if (n >= 1 && n <= 9) { activeStream.choose(n - 1); e.preventDefault(); }
  else if ((e.key === "Enter" || e.key === " ") && activeStream.next) { activeStream.next(); e.preventDefault(); }
});
function rStream(el, def, id) {
  var sh = shell(el, def, 0), bestK = "e45-best-" + id, T = def.timer || 60;
  function menu() {
    var best = get(bestK, 0);
    sh.body.innerHTML = '<div class="stream"><div class="modes"><button type="button" class="btn solid pr">S\'entraîner (' + def.items.length + ' cartes)</button><button type="button" class="btn ch">⏱ Défi ' + T + " s</button></div>" +
      '<p class="mini">Clavier : touches 1' + (def.buckets.length > 1 ? "–" + def.buckets.length : "") + " pour répondre, Entrée pour continuer." + (best ? " Record : <b>" + best + "</b>" : "") + "</p></div>";
    sh.body.querySelector(".pr").onclick = function () { play(false); };
    sh.body.querySelector(".ch").onclick = function () { play(true); };
  }
  function play(timed) {
    var deck = shuffle(def.items), i = 0, ok = 0, seen = 0, misses = [], left = T, tick = null, locked = false;
    sh.body.innerHTML = '<div class="stream"><div class="hud">' + (timed ? '<span class="timer">' + T + "</span>" : "") + "<span><b class=\"okn\">0</b> justes</span><span class=\"pos\"></span></div>" +
      '<div class="flash-card" aria-live="polite"><div class="big"></div><div class="sub"></div></div><div class="buckets"></div><div class="note"></div><div class="nxw"></div></div>';
    var card = sh.body.querySelector(".flash-card"), big = card.querySelector(".big"), sub = card.querySelector(".sub"),
        bx = sh.body.querySelector(".buckets"), note = sh.body.querySelector(".note"), nxw = sh.body.querySelector(".nxw");
    def.buckets.forEach(function (b, k) {
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "bucket"; btn.innerHTML = b + "<kbd>" + (k + 1) + "</kbd>";
      btn.onclick = function () { choose(k); }; bx.appendChild(btn);
    });
    var api = { el: el, choose: choose, next: null }; activeStream = api;
    function show() {
      if (i >= deck.length) { if (timed) deck = deck.concat(shuffle(def.items)); else return end(); }
      var it = deck[i]; locked = false; card.className = "flash-card"; big.innerHTML = it.t; sub.innerHTML = it.s || "";
      note.classList.remove("on"); nxw.innerHTML = ""; api.next = null;
      sh.body.querySelector(".pos").textContent = timed ? "" : (i + 1) + " / " + deck.length;
      if (def.speakCards && SP) say(it.t, 1);
    }
    function choose(k) {
      if (locked) return; locked = true;
      var it = deck[i], good = it.b === k, key = id + ":" + def.items.indexOf(it); seen++;
      card.className = "flash-card " + (good ? "good" : "wrong");
      if (good) { ok++; gain(timed ? 4 : 6); right(); hit(key); }
      else { wrong(); misses.push(it); miss(key, { q: it.t + (it.s ? " (" + plain(it.s) + ")" : "") + " → " + def.buckets.join(" / ") + " ?", a: plain(def.buckets[it.b]), n: it.n }); }
      sh.body.querySelector(".okn").textContent = ok;
      if (timed) { i++; setTimeout(show, good ? 260 : 650); return; }
      note.innerHTML = (good ? '<b class="v">✓ ' : '<b class="x">✗ ') + plain(def.buckets[it.b]) + ".</b> " + (it.n || "");
      note.classList.add("on");
      var nb = document.createElement("button"); nb.type = "button"; nb.className = "btn solid"; nb.textContent = "Suivant →";
      api.next = function () { i++; show(); }; nb.onclick = api.next; nxw.appendChild(nb);
      if (good && !it.n) setTimeout(function () { if (api.next && deck[i] === it) api.next(); }, 700);
    }
    function end() {
      clearInterval(tick); activeStream = null;
      var best = get(bestK, 0), rec = timed && ok > best; if (rec) put(bestK, ok);
      var acc = seen ? Math.round(100 * ok / seen) : 0;
      sh.body.innerHTML = '<div class="stream"><div class="result"><div class="big">' + ok + "</div>" +
        (timed ? (rec ? "Nouveau record ! 🏆" : "Record : " + Math.max(best, ok)) + " · " : "") + acc + "% de justes</div>" +
        (misses.length ? '<div class="card" style="text-align:left"><h4>À retenir</h4>' + misses.slice(0, 12).map(function (m) { return "<p><b>" + plain(m.t) + "</b> → " + plain(def.buckets[m.b]) + (m.n ? '. <span class="mini">' + m.n + "</span>" : "") + "</p>"; }).join("") + "</div>" : "") +
        '<div class="modes"><button type="button" class="btn solid ag">Rejouer</button><button type="button" class="btn mn">Menu</button></div></div>';
      sh.body.querySelector(".ag").onclick = function () { play(timed); };
      sh.body.querySelector(".mn").onclick = menu;
      if (timed && ok >= 10) gain(10);
    }
    if (timed) {
      tick = setInterval(function () {
        left--; var t = sh.body.querySelector(".timer"); if (t) t.textContent = left;
        if (left <= 0) end();
      }, 1000);
    }
    show();
  }
  menu();
}

/* ---------- order: tap words into the right sequence ---------- */
function rOrder(el, def, id) {
  var sh = shell(el, def, def.items.length), st = sh.st;
  def.items.forEach(function (it, i) {
    var key = id + ":" + i, d = document.createElement("div"), closed = false; d.className = "item";
    d.innerHTML = '<p class="q"><span class="num">' + (i + 1) + ".</span>" + it.t + "</p>" +
      '<div class="slots"><span class="ph">Touchez les mots dans l\'ordre…</span></div>' + (it.lo ? '<div class="scale-ends"><span>← ' + it.lo + "</span><span>" + it.hi + " →</span></div>" : "") +
      '<div class="pool"></div><div class="acts"><button type="button" class="btn sm solid ck">Vérifier</button><button type="button" class="btn sm ghost cl">Effacer</button></div><div class="note"></div>';
    var slots = d.querySelector(".slots"), pool = d.querySelector(".pool"), note = d.querySelector(".note"), chosen = [];
    var words = it.seq.map(function (w, k) { return { w: w, k: k }; }), sh_ = shuffle(words);
    if (sh_.length > 1 && sh_.every(function (x, k) { return x.k === k; })) sh_.reverse();
    sh_.forEach(function (x) {
      var b = document.createElement("button"); b.type = "button"; b.className = "word"; b.innerHTML = x.w;
      b.onclick = function () {
        if (closed) return; b.classList.add("used"); chosen.push({ x: x, src: b }); draw();
      };
      pool.appendChild(b);
    });
    function draw() {
      slots.innerHTML = chosen.length ? "" : '<span class="ph">Touchez les mots dans l\'ordre…</span>';
      chosen.forEach(function (c, k) {
        var s = document.createElement("button"); s.type = "button"; s.className = "word"; s.innerHTML = c.x.w;
        s.onclick = function () { if (closed) return; c.src.classList.remove("used"); chosen.splice(k, 1); draw(); };
        slots.appendChild(s);
      });
    }
    d.querySelector(".cl").onclick = function () { if (closed) return; chosen.forEach(function (c) { c.src.classList.remove("used"); }); chosen = []; draw(); };
    d.querySelector(".ck").onclick = function () {
      if (closed || chosen.length < it.seq.length) { toast("Placez tous les mots d'abord."); return; }
      closed = true;
      var got = chosen.map(function (c) { return plain(c.x.w); }).join(" | "), want = it.seq.map(plain).join(" | "), good = got === want;
      slots.classList.add(good ? "ok" : "bad");
      if (good) { st.ok++; gain(12); right(); hit(key); } else { wrong(); miss(key, { q: it.t, a: it.seq.map(plain).join(" → "), n: it.n }); }
      st.done++; st.res.push({ it: it, ok: good });
      note.innerHTML = (good ? '<b class="v">✓ Dans le bon ordre.</b> ' : '<b class="x">✗ Le bon ordre :</b> <b>' + it.seq.join(" → ") + "</b>. ") + (it.n || "") + " " + sayBtn(it.seq.map(plain).join(", "));
      note.classList.add("on"); d.querySelectorAll(".acts button").forEach(function (b) { b.disabled = true; }); st.update();
    };
    sh.body.appendChild(d);
  });
}

/* ---------- speak: prompt, say it aloud, reveal the model; hands-free commute mode ---------- */
function rSpeak(el, def, id) {
  var sh = shell(el, def, 0), i = 0, items = def.items, auto = false, timer = null;
  sh.body.innerHTML = '<div class="speak"><div class="pos"></div><div class="prompt"></div><div class="cue"></div>' +
    '<div class="acts"><button type="button" class="btn sm ghost hear">▶ Consigne</button><button type="button" class="btn solid rv">Je l\'ai dit à voix haute → voir le modèle</button></div>' +
    '<div class="model"><div class="fr"></div><div class="mini tip"></div><div class="acts"><button type="button" class="btn sm ghost p1">▶ Modèle</button><button type="button" class="btn sm ghost p2">🐢 Lentement</button><button type="button" class="btn sm ghost ez">C\'était facile ✓</button><button type="button" class="btn sm ghost hd">À revoir ↺</button></div></div>' +
    '<div class="acts" style="justify-content:space-between;margin-top:14px"><button type="button" class="btn sm ghost pv">← Précédent</button><button type="button" class="btn sm ghost nx">Suivant →</button></div>' +
    '<div class="trajet"><button type="button" class="btn sm tj">🎧 Mode trajet (mains libres)</button> <span>Lit la consigne, vous laisse ' + (def.gap || 8) + " secondes pour répondre à voix haute, puis lit le modèle. Idéal en voiture.</span></div></div>";
  var $ = function (s) { return sh.body.querySelector(s); };
  function show() {
    var it = items[i];
    $(".pos").textContent = "Situation " + (i + 1) + " / " + items.length;
    $(".prompt").innerHTML = it.p; $(".cue").innerHTML = it.en || "";
    $(".model").classList.remove("on"); $(".model .fr").innerHTML = it.m; $(".tip").innerHTML = it.t || "";
    $(".pv").disabled = i === 0; $(".nx").disabled = i === items.length - 1;
  }
  $(".hear").onclick = function () { say(items[i].p, .9); };
  $(".rv").onclick = function () { $(".model").classList.add("on"); say(items[i].m, .95); };
  $(".p1").onclick = function () { say(items[i].m, .95); };
  $(".p2").onclick = function () { say(items[i].m, .65); };
  $(".ez").onclick = function () { gain(6); hit(id + ":" + i); if (i < items.length - 1) { i++; show(); } else toast("Toutes les situations faites. Bravo !"); };
  $(".hd").onclick = function () { var it = items[i]; miss(id + ":" + i, { q: "À l'oral : " + plain(it.p), a: plain(it.m), n: it.t }); toast("Ajouté à la révision."); if (i < items.length - 1) { i++; show(); } };
  $(".pv").onclick = function () { if (i > 0) { i--; show(); } };
  $(".nx").onclick = function () { if (i < items.length - 1) { i++; show(); } };
  function stop() { auto = false; clearTimeout(timer); if (SP) speechSynthesis.cancel(); $(".tj").textContent = "🎧 Mode trajet (mains libres)"; }
  function loop() {
    if (!auto) return; show();
    say(items[i].p, .9, function () {
      if (!auto) return;
      timer = setTimeout(function () {
        if (!auto) return; $(".model").classList.add("on");
        say(items[i].m, .9, function () {
          if (!auto) return;
          timer = setTimeout(function () { if (!auto) return; if (i < items.length - 1) { i++; loop(); } else stop(); }, 1800);
        });
      }, (def.gap || 8) * 1000);
    });
  }
  $(".tj").onclick = function () { if (!SP) { toast("Pas de voix française dans ce navigateur."); return; } if (auto) stop(); else { auto = true; this.textContent = "■ Arrêter le mode trajet"; loop(); } };
  if (!SP) { $(".hear").hidden = true; $(".p1").hidden = true; $(".p2").hidden = true; }
  show();
}

/* ---------- flash cards ---------- */
function rFlash(el, def, id) {
  var sh = shell(el, def, 0), deck, i, back;
  function start() { deck = def.shuffle === false ? def.cards.slice() : shuffle(def.cards); i = 0; draw(); }
  function draw() {
    if (i >= deck.length) {
      sh.body.innerHTML = '<div class="empty"><span class="big">✓</span>Paquet terminé.<div class="modes" style="margin-top:12px"><button type="button" class="btn solid ag">Encore un tour</button></div></div>';
      sh.body.querySelector(".ag").onclick = start; return;
    }
    var c = deck[i]; back = false;
    sh.body.innerHTML = '<p class="mini" style="text-align:center">' + (i + 1) + " / " + deck.length + " · touchez la carte pour la retourner</p>" +
      '<div class="flip" role="button" tabindex="0" aria-label="Retourner la carte"><div class="face"><div class="big">' + c.f + '</div><div class="mini">' + (c.fs || "") + "</div></div></div>" +
      '<div class="modes"><button type="button" class="btn sm ghost au">▶ Écouter</button><button type="button" class="btn sm ghost kn">Je savais ✓</button><button type="button" class="btn sm ghost no">À revoir ↺</button></div>';
    var fl = sh.body.querySelector(".flip");
    function flip() {
      back = !back;
      fl.innerHTML = back ? '<div class="face back"><div class="big">' + c.b + "</div>" + (c.x ? '<div class="ex">' + c.x + "</div>" : "") + "</div>"
        : '<div class="face"><div class="big">' + c.f + '</div><div class="mini">' + (c.fs || "") + "</div></div>";
    }
    fl.onclick = flip; fl.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
    sh.body.querySelector(".au").onclick = function () { say(def.sayBack ? c.b + ". " + (c.x || "") : c.f + ". " + (c.x || ""), .95); };
    sh.body.querySelector(".kn").onclick = function () { gain(3); hit(id + ":" + def.cards.indexOf(c)); i++; draw(); };
    sh.body.querySelector(".no").onclick = function () { miss(id + ":" + def.cards.indexOf(c), { q: c.f, a: plain(c.b), n: c.x ? plain(c.x) : "" }); i++; draw(); };
    if (!SP) sh.body.querySelector(".au").hidden = true;
  }
  start();
}

/* ---------- review deck ---------- */
function rReview(el) {
  var keys = Object.keys(weak).filter(function (k) { return weak[k] > 0 && cards[k]; });
  keys = shuffle(keys).sort(function (a, b) { return weak[b] - weak[a]; });
  el.innerHTML = "";
  if (!keys.length) {
    el.innerHTML = '<div class="card empty"><span class="big">Rien à revoir.</span>Chaque erreur faite dans cette leçon arrive ici, et repart quand vous la réussissez. Allez tenter un défi chronométré !</div>';
    return;
  }
  var i = 0, box = document.createElement("div"); box.className = "card"; el.appendChild(box);
  function draw() {
    keys = keys.filter(function (k) { return weak[k] > 0; });
    if (!keys.length) { rReview(el); toast("Révision terminée. Impeccable !"); return; }
    if (i >= keys.length) i = 0;
    var k = keys[i], c = cards[k];
    box.innerHTML = '<p class="mini">' + keys.length + " carte" + (keys.length > 1 ? "s" : "") + " à revoir · " + "●".repeat(weak[k]) + " (plus il y a de points, plus vous l'avez ratée)</p>" +
      '<p class="q fr" style="font-size:clamp(19px,2.4vw,24px)">' + plain(c.q) + "</p>" +
      '<div class="acts"><button type="button" class="btn solid sh">Voir la réponse</button></div><div class="note"></div>';
    box.querySelector(".sh").onclick = function () {
      var n = box.querySelector(".note");
      n.innerHTML = "<b>" + c.a + "</b>" + (c.n ? "<br>" + c.n : "") + " " + sayBtn(c.a); n.classList.add("on");
      var a = box.querySelector(".acts");
      a.innerHTML = '<button type="button" class="btn solid ok">Je l\'avais ✓</button><button type="button" class="btn again">Encore ↺</button>';
      a.querySelector(".ok").onclick = function () { hit(k); gain(5); draw(); };
      a.querySelector(".again").onclick = function () { i++; draw(); };
    };
  }
  draw();
  var clr = document.createElement("p"); clr.className = "mini"; clr.style.textAlign = "center";
  clr.innerHTML = '<button type="button" class="btn sm ghost">Vider la révision de cette leçon</button>';
  clr.querySelector("button").onclick = function () {
    if (confirm("Effacer toutes les cartes à revoir de cette leçon ?")) { weak = {}; cards = {}; put(STORE, weak); put(STORE + "-cards", cards); badge(); rReview(el); }
  };
  el.appendChild(clr);
}
function badge() {
  document.querySelectorAll("[data-review-badge]").forEach(function (b) { var n = dueCount(); b.textContent = n; b.hidden = !n; });
}

/* ---------- tabs ---------- */
function tabs() {
  var links = [].slice.call(document.querySelectorAll(".tabs a")), views = [].slice.call(document.querySelectorAll("section.view"));
  if (!views.length) return;
  function show(id, scroll) {
    var v = document.getElementById(id); if (!v || !v.classList.contains("view")) v = views[0];
    views.forEach(function (x) { x.classList.toggle("on", x === v); });
    links.forEach(function (a) { var on = a.getAttribute("href") === "#" + v.id; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    v.querySelectorAll("[data-review]").forEach(rReview);
    if (scroll) { var m = document.querySelector("main"); if (m && window.scrollY > m.offsetTop) window.scrollTo({ top: m.offsetTop - 8 }); }
    if (SP) speechSynthesis.cancel();
  }
  links.forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); var id = a.getAttribute("href").slice(1); history.replaceState(null, "", "#" + id); show(id, true); }); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-go]");
    if (a) { e.preventDefault(); var id = a.getAttribute("data-go"); history.replaceState(null, "", "#" + id); show(id, true); }
  });
  window.addEventListener("hashchange", function () { show(location.hash.slice(1)); });
  show(location.hash.slice(1));
  if (location.hash) { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; window.scrollTo(0, 0); window.addEventListener("load", function () { setTimeout(function () { window.scrollTo(0, 0); }, 0); }); }
}

/* ---------- pager between lessons ---------- */
function pager() {
  var i = -1; LESSONS.forEach(function (l, k) { if (l.slug === SLUG) i = k; });
  if (i < 0) return;
  var p = LESSONS[i - 1], n = LESSONS[i + 1], nav = document.createElement("nav");
  nav.className = "pager"; nav.setAttribute("aria-label", "Leçons de l'Échange 45");
  nav.innerHTML = (p ? '<a href="' + p.href + '"><small>← Leçon ' + i + "</small><strong>" + p.t + "</strong></a>" : "<span></span>") +
    '<a class="hub" href="/french/echange-45/"><strong>Échange 45</strong></a>' +
    (n ? '<a class="nx" href="' + n.href + '"><small>Leçon ' + (i + 2) + " →</small><strong>" + n.t + "</strong></a>" : '<a class="nx" href="/french/"><small>Fin de l\'unité →</small><strong>Le Salon</strong></a>');
  var m = document.querySelector("main"); if (m) m.appendChild(nav);
}

/* ---------- mount ---------- */
var R = { choice: rChoice, fill: rFill, match: rMatch, stream: rStream, order: rOrder, speak: rSpeak, flash: rFlash };
var DEFS = {};
function render(el, def) { el.innerHTML = ""; el.className = ""; R[def.type](el, def, el.getAttribute("data-set")); wireTts(el); }
function mount(sets) {
  for (var k in sets) DEFS[k] = sets[k];
  document.querySelectorAll("[data-set]").forEach(function (el) {
    var def = DEFS[el.getAttribute("data-set")];
    if (def && R[def.type]) render(el, def);
  });
  wireTts(document); renderXP(); badge(); tabs(); pager();
}

window.Kit = { _defs: DEFS, mount: mount, say: say, toast: toast, LESSONS: LESSONS, get: get, put: put, gain: gain, plain: plain, sayBtn: sayBtn };
})();
