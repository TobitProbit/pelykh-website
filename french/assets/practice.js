/* Le Salon · practice widgets, loaded on demand by Salon.need().
   - review(el, opts): spaced-repetition review of the Salon deck (type the answer or reveal, then grade)
   - studio(el, opts): speaking practice, prompt → say it aloud → (optional) pronunciation check → model → grade
   - player(el, opts): hands-free audio, "trajet" (prompt, pause to answer, model twice) and "écoute" (listen only)
   Needs /french/salon.js. */
(function () {
"use strict";
var S = window.Salon, D = document, esc = S.esc, plain = S.plain;

/* ---------------------------------------------------------------- answer checking */
function norm(s) {
  return String(s).normalize("NFC").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[«»"“”]/g, "").replace(/ /g, " ")
    .replace(/\s*'\s*/g, "'").replace(/\s+([?!.,;:])/g, "$1").replace(/\s+/g, " ").trim().replace(/[.?!…;:,]+$/, "").trim();
}
function bare(s) { return norm(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/-/g, " ").replace(/\s+/g, " "); }
function answers(c) { var a = Array.isArray(c.a) ? c.a : String(c.a).split(/\s+\/\s+/); return a.map(plain).filter(Boolean); }
function check(v, list) {
  var n = norm(v), b = bare(v);
  if (!n) return "empty";
  if (list.some(function (a) { return norm(a) === n || norm(a.replace(/\s*\(.*?\)\s*/g, " ")) === n; })) return "ok";
  if (list.some(function (a) { return bare(a) === b; })) return "near";
  return "bad";
}
function typable(c) {
  if (c.k === "o") return false;
  var a = answers(c); if (!a.length) return false;
  return Math.max.apply(null, a.map(function (x) { return x.length; })) <= 48 && !/→/.test(a[0]);
}
var ACC = ["é", "è", "ê", "à", "â", "ç", "ô", "î", "û", "ù", "ë", "ï", "œ"];
function accentBar(input) {
  var d = D.createElement("div"); d.className = "accents";
  ACC.forEach(function (ch) {
    var b = D.createElement("button"); b.type = "button"; b.textContent = ch;
    b.addEventListener("mousedown", function (e) { e.preventDefault(); });
    b.onclick = function () { var s = input.selectionStart == null ? input.value.length : input.selectionStart, e = input.selectionEnd == null ? s : input.selectionEnd; input.value = input.value.slice(0, s) + ch + input.value.slice(e); input.focus(); input.setSelectionRange(s + 1, s + 1); };
    d.appendChild(b);
  });
  return d;
}
function lessonLink(slug) {
  var l = S.BY[slug]; if (!l) return esc(slug);
  return '<a href="' + l.href + '">' + esc(l.t) + "</a>";
}
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function sayBtn(t, slow) { return S.canSpeak ? '<button type="button" class="say" data-say="' + esc(S.speakable(t)) + '"' + (slow ? " data-slow" : "") + ' aria-label="Écouter">' + (slow ? "🐢" : "▶") + "</button>" : ""; }
D.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-say]");
  if (b && !window.Kit && !window.__salonOwnSay) { e.preventDefault(); S.say(b.getAttribute("data-say"), b.hasAttribute("data-slow") ? 0.65 : 0.95); }
});

/* ================================================================== REVIEW */
function review(el, o) {
  o = o || {};
  var filter = {}; if (o.l) filter.l = o.l; if (o.unit) filter.unit = o.unit; if (o.k) filter.k = o.k;
  var limit = o.limit || 20, queue, i, stats, ahead = false;
  function start(practiceAhead) {
    ahead = !!practiceAhead;
    var due = S.srs.due(filter);
    if (ahead) {
      due = S.srs.all(filter).sort(function (a, b) { return S.srs.retrievability(a) - S.srs.retrievability(b); });
    }
    queue = due.slice(0, limit).map(function (c) { return c.id; });
    i = 0; stats = { n: 0, ok: 0, again: 0 };
    if (!queue.length) return empty();
    draw();
  }
  function empty() {
    var all = S.srs.all(filter), nextDue = all.map(function (c) { return c.due; }).filter(function (x) { return x > Date.now(); }).sort()[0];
    el.innerHTML = '<div class="done-box"><span class="big">✓</span><b>Rien à revoir' + (o.l ? " dans cette leçon" : "") + " pour l'instant.</b>" +
      "<p class=\"mini\">" + (all.length ? all.length + " carte" + (all.length > 1 ? "s" : "") + " dans le paquet. Prochaine dans " + (nextDue ? S.human(nextDue - Date.now()) : "—") + "." :
      "Chaque erreur faite dans une leçon devient une carte ici. Elle revient juste avant que vous l'oubliiez.") + "</p>" +
      (all.length ? '<div class="modes"><button type="button" class="btn ahead">Réviser quand même les plus fragiles</button></div>' : "") + "</div>";
    var b = el.querySelector(".ahead"); if (b) b.onclick = function () { start(true); };
    if (o.onEmpty) o.onEmpty();
  }
  function finish() {
    var pct = stats.n ? Math.round(100 * stats.ok / stats.n) : 0;
    el.innerHTML = '<div class="done-box"><span class="big">' + pct + "%</span><b>" + stats.n + " carte" + (stats.n > 1 ? "s" : "") + " révisée" + (stats.n > 1 ? "s" : "") + ".</b>" +
      '<p class="mini">' + (stats.again ? stats.again + " à revoir dans quelques minutes. " : "") + "Les cartes reviendront juste avant l'oubli : c'est l'espacement qui fixe la mémoire.</p>" +
      '<div class="modes">' + (S.srs.count(filter) ? '<button type="button" class="btn solid more">Continuer (' + S.srs.count(filter) + ")</button>" : "") + "</div></div>";
    var m = el.querySelector(".more"); if (m) m.onclick = function () { start(false); };
    if (o.onDone) o.onDone(stats);
  }
  function draw() {
    if (i >= queue.length) return finish();
    var all = S.srs.all(filter), c = null;
    for (var k = 0; k < all.length; k++) if (all[k].id === queue[i]) c = all[k];
    if (!c) { i++; return draw(); }
    var typed = typable(c) && !o.reveal, ans = answers(c), oral = c.k === "o";
    el.innerHTML = '<div class="rv"><div class="rv-top"><span>' + (i + 1) + " / " + queue.length + (ahead ? " · en avance" : "") + "</span>" +
      "<span>" + (c.lp ? "Ratée " + c.lp + "× · " : "") + (c.r ? "vue " + c.r + "×" : "nouvelle") + "</span></div>" +
      '<div class="rv-bar"><i style="width:' + (100 * i / queue.length) + '%"></i></div>' +
      '<div class="rv-card"><div class="rv-src">' + lessonLink(c.l) + (oral ? " · à l'oral" : "") + "</div>" +
      '<div class="rv-q">' + esc(c.q) + (oral ? "" : " " + sayBtn(c.q.replace(/_{2,}/g, "…"))) + "</div>" +
      (oral ? '<p class="mini">Dites la phrase à voix haute, en entier, avant de retourner la carte.</p>' : "") +
      (typed ? '<div class="rv-in"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="fr" aria-label="Votre réponse" placeholder="Votre réponse…"><button type="button" class="btn solid ck">Vérifier</button><button type="button" class="btn ghost dk">Je ne sais pas</button></div>' :
        '<div class="acts"><button type="button" class="btn solid rv-show">Voir la réponse</button>' + (oral && S.canListen() && S.read().set.mic ? ' <button type="button" class="btn mic">🎙 Répondre</button>' : "") + "</div>") +
      '<div class="heard" hidden></div><div class="rv-back" hidden></div></div>' +
      '<div class="grades" hidden></div><p class="kbdh">' + (typed ? "Entrée : vérifier puis valider" : "Espace : retourner") + " · 1 à 4 : noter</p></div>";
    var card = el.querySelector(".rv-card"), back = el.querySelector(".rv-back"), grades = el.querySelector(".grades"), suggested = 3;
    function reveal(verdict) {
      back.hidden = false;
      back.innerHTML = '<div class="rv-a">' + esc(ans[0] || "") + " " + sayBtn(c.say || ans[0] || "") + (oral ? sayBtn(c.say || ans[0] || "", true) : "") + "</div>" +
        (ans.length > 1 ? '<div class="mini">Aussi : ' + ans.slice(1, 4).map(esc).join(" · ") + "</div>" : "") +
        (c.n ? '<div class="rv-n">' + esc(c.n) + "</div>" : "");
      if (verdict) card.classList.add(verdict === "ok" ? "ok" : "bad");
      var labels = ["Encore", "Difficile", "Bien", "Facile"];
      grades.hidden = false;
      grades.innerHTML = labels.map(function (lb, k) { return '<button type="button" class="g' + (k + 1) + '" data-g="' + (k + 1) + '">' + lb + "<small>" + S.human(S.srs.preview(c, k + 1)) + "</small></button>"; }).join("");
      grades.querySelectorAll("button").forEach(function (b) { b.onclick = function () { grade(+b.dataset.g); }; });
      var sb = grades.querySelector(".g" + suggested); if (sb) { sb.style.boxShadow = "0 0 0 3px var(--blue-soft)"; setTimeout(function () { sb.focus(); }, 30); }
      if (!typed && S.canSpeak && oral) S.say(c.say || ans[0], 0.95);
    }
    function grade(g) {
      S.srs.grade(c.id, g);
      stats.n++; if (g > 1) stats.ok++; else stats.again++;
      S.answer(c.l, g > 1, { xp: g > 1 ? 8 : 2, review: true });
      if (g === 1 && queue.length < limit + 10) queue.splice(Math.min(queue.length, i + 4), 0, c.id);
      i++; draw();
    }
    if (typed) {
      var inp = el.querySelector("input"), done = false;
      el.querySelector(".rv-in").after(accentBar(inp));
      var go = function () {
        if (done) return; var r = check(inp.value, ans); if (r === "empty") { inp.focus(); return; }
        done = true; inp.disabled = true; inp.className = r === "ok" ? "ok" : r === "near" ? "near" : "bad";
        el.querySelectorAll(".rv-in button").forEach(function (b) { b.disabled = true; });
        suggested = r === "ok" ? 3 : r === "near" ? 2 : 1;
        if (r === "near") back.insertAdjacentHTML("beforebegin", '<p class="mini"><b>Presque :</b> attention aux accents ou aux traits d\'union.</p>');
        if (r === "bad") back.insertAdjacentHTML("beforebegin", '<p class="mini">Vous avez écrit « ' + esc(inp.value) + ' ». <button type="button" class="btn sm ghost mine">J\'avais juste (autre formulation)</button></p>');
        reveal(r === "ok" ? "ok" : "bad");
        var mine = el.querySelector(".mine"); if (mine) mine.onclick = function () { suggested = 3; card.classList.remove("bad"); card.classList.add("ok"); mine.remove(); var sb = grades.querySelector(".g3"); if (sb) sb.focus(); };
        if (S.canSpeak) S.say(c.say || (c.q.indexOf("___") > -1 ? c.q.replace(/_{2,}/, ans[0]) : ans[0]), 0.95);
      };
      el.querySelector(".ck").onclick = go;
      el.querySelector(".dk").onclick = function () { inp.value = inp.value || " "; done = true; inp.disabled = true; suggested = 1; reveal("bad"); };
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
      setTimeout(function () { inp.focus(); }, 30);
    } else {
      el.querySelector(".rv-show").onclick = function () { this.parentNode.hidden = true; reveal(); };
      var mic = el.querySelector(".mic");
      if (mic) mic.onclick = function () { listenInto(mic, el.querySelector(".heard"), ans[0], function (score) { suggested = score >= 85 ? 3 : score >= 60 ? 2 : 1; mic.parentNode.hidden = true; reveal(); }); };
    }
  }
  function key(e) {
    if (!el.isConnected) { D.removeEventListener("keydown", key); return; }
    if (/input|textarea|select/i.test(e.target.tagName) && !e.target.disabled) return;
    var g = el.querySelector(".grades:not([hidden])");
    if (g && /^[1-4]$/.test(e.key)) { var b = g.querySelector('[data-g="' + e.key + '"]'); if (b) { e.preventDefault(); b.click(); } return; }
    if (e.key === " " && el.querySelector(".rv-show")) { var s = el.querySelector(".rv-show"); if (s && !s.parentNode.hidden) { e.preventDefault(); s.click(); } }
  }
  if (el._sxKey) D.removeEventListener("keydown", el._sxKey);
  el._sxKey = key; D.addEventListener("keydown", key);
  start(false);
  return { restart: function () { start(false); } };
}

/* ---------------------------------------------------------------- pronunciation check */
function listenInto(btn, box, model, after) {
  var label = btn.innerHTML, stopper;
  if (btn.classList.contains("rec")) { return; }
  btn.classList.add("rec"); btn.innerHTML = "● J'écoute… (parlez)";
  box.hidden = false; box.innerHTML = '<span class="mini">Parlez maintenant, puis faites une pause.</span>';
  stopper = S.listen({
    oninterim: function (t) { box.innerHTML = "<span class=\"mini\">J'entends :</span> " + esc(t); },
    onresult: function (t) {
      btn.classList.remove("rec"); btn.innerHTML = label;
      if (!t) { box.innerHTML = '<span class="mini">Rien entendu. Vérifiez le micro, puis réessayez.</span>'; return; }
      var r = S.compare(t, model);
      box.innerHTML = '<div><span class="sc" style="color:' + (r.score >= 85 ? "var(--green)" : r.score >= 60 ? "#9a5d00" : "var(--red)") + '">' + r.score + "%</span> " +
        '<span class="mini">' + (r.score >= 85 ? "Très clair." : r.score >= 60 ? "Compris en partie. Les mots manquants sont marqués." : "Pas encore. Écoutez le modèle et répétez-le.") + "</span></div>" +
        '<div class="mini">Entendu : « ' + esc(t) + " »</div>" + '<div style="margin-top:4px">Modèle : ' + r.html + "</div>";
      if (after) after(r.score);
    },
    onerror: function (err) {
      btn.classList.remove("rec"); btn.innerHTML = label;
      box.innerHTML = '<span class="mini">' + (err === "not-allowed" || err === "service-not-allowed" ? "Le micro est bloqué pour ce site. Autorisez-le dans les réglages du navigateur." :
        err === "unsupported" ? "Ce navigateur ne reconnaît pas la parole. Chrome ou Safari le font." : "La reconnaissance a échoué (" + esc(err) + "). Réessayez.") + "</span>";
    }
  });
  setTimeout(function () { if (btn.classList.contains("rec") && stopper) stopper(); }, 12000);
}

/* ================================================================== STUDIO */
function studio(el, o) {
  var items = o.items || [], i = 0, micOn = S.canListen() && S.read().set.mic;
  if (!items.length) { el.innerHTML = '<div class="done-box"><b>Aucune situation à l\'oral ici.</b></div>'; return; }
  el.innerHTML = '<div class="studio"><div class="rv-top"><span class="pos"></span><span class="src"></span></div><div class="rv-bar"><i></i></div>' +
    '<div class="rv-card"><div class="st-prompt"></div><div class="st-cue"></div>' +
    '<div class="acts"><button type="button" class="btn sm ghost hear">▶ Consigne</button>' + (micOn ? '<button type="button" class="btn mic">🎙 Répondre</button>' : "") +
    '<button type="button" class="btn solid rvl">Je l\'ai dit → voir le modèle</button></div>' +
    '<div class="heard" hidden></div>' +
    '<div class="st-model"><div class="fr"></div><div class="mini tip"></div>' +
    '<div class="acts"><button type="button" class="btn sm ghost p1">▶ Modèle</button><button type="button" class="btn sm ghost p2">🐢 Lentement</button><button type="button" class="btn sm ghost sh">🔁 Shadowing ×3</button></div>' +
    '<div class="acts" style="margin-top:12px"><button type="button" class="btn sm solid ez">Bien dit ✓</button><button type="button" class="btn sm hd">À revoir ↺</button></div></div></div>' +
    '<div class="acts" style="justify-content:space-between;margin-top:12px"><button type="button" class="btn sm ghost pv">← Précédente</button><button type="button" class="btn sm ghost nx">Suivante →</button></div>' +
    (!micOn && S.canListen() ? '<p class="kbdh">Astuce : activez la vérification de la prononciation dans les réglages du Salon pour qu\'un bouton 🎙 apparaisse.</p>' : "") + "</div>";
  var $ = function (s) { return el.querySelector(s); };
  function cur() { return items[i]; }
  function show() {
    var it = cur();
    $(".pos").textContent = "Situation " + (i + 1) + " / " + items.length;
    $(".src").innerHTML = it.l ? lessonLink(it.l) : "";
    $(".rv-bar i").style.width = (100 * i / items.length) + "%";
    $(".st-prompt").innerHTML = esc(plain(it.p)); $(".st-cue").innerHTML = it.en ? esc(it.en) : "";
    $(".st-model").classList.remove("on"); $(".st-model .fr").innerHTML = esc(plain(it.m)); $(".tip").innerHTML = it.t ? esc(plain(it.t)) : "";
    $(".heard").hidden = true; $(".pv").disabled = i === 0; $(".nx").disabled = i === items.length - 1;
    $(".rvl").parentNode.hidden = false;
  }
  function open() { $(".st-model").classList.add("on"); $(".rvl").parentNode.hidden = true; S.say(cur().m, 0.95); }
  $(".hear").onclick = function () { if (cur().pl === "en") S.sayEn(cur().p); else S.say(cur().p, 0.9); };
  $(".rvl").onclick = open;
  if ($(".mic")) $(".mic").onclick = function () { listenInto($(".mic"), $(".heard"), cur().m, function () { open(); }); };
  $(".p1").onclick = function () { S.say(cur().m, 0.95); };
  $(".p2").onclick = function () { S.say(cur().m, 0.65); };
  $(".sh").onclick = function () { var n = 0, m = cur().m; (function again() { if (n++ < 3) S.say(m, 0.9, function () { setTimeout(again, 1600); }); })(); };
  function nextOne() { if (i < items.length - 1) { i++; show(); } else { el.querySelector(".studio").innerHTML = '<div class="done-box"><span class="big">🗣</span><b>' + items.length + " situations dites à voix haute.</b><p class=\"mini\">Celles marquées « à revoir » reviendront dans la révision.</p></div>"; if (o.onDone) o.onDone(); } }
  function okey(it) { return it.rk || ("oral:" + (it.key || S.hash(it.m))); }
  $(".ez").onclick = function () { var it = cur(); S.answer(it.l, true, { key: okey(it), xp: 6, review: true }); nextOne(); };
  $(".hd").onclick = function () { var it = cur(); S.answer(it.l, false, { key: okey(it), review: true, card: { q: "🗣 " + plain(it.p), a: plain(it.m), n: it.t || "", k: "o" }, xp: 2 }); S.toast("Ajoutée à la révision orale."); nextOne(); };
  $(".pv").onclick = function () { if (i > 0) { i--; show(); } };
  $(".nx").onclick = function () { if (i < items.length - 1) { i++; show(); } };
  show();
}

/* ================================================================== PLAYER (trajet / écoute) */
var lock = null;
function wake(on) {
  try {
    if (on && "wakeLock" in navigator && !lock) navigator.wakeLock.request("screen").then(function (l) { lock = l; l.addEventListener("release", function () { lock = null; }); }).catch(function () {});
    if (!on && lock) { lock.release(); lock = null; }
  } catch (e) {}
}
var actx = null;
function beep() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    var o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 660; o.type = "sine";
    g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.12, actx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.25);
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.3);
  } catch (e) {}
}
function player(el, o) {
  var items = o.items || [], mode = o.mode || "trajet", i = 0, playing = false, timer = null, gapT = null, token = 0;
  var gap = o.gap || 8;
  el.innerHTML = '<div class="player"><div class="now" aria-live="polite"><span class="ph"></span><span class="tx"></span><span class="tx2"></span><div class="gapbar"><i></i></div></div>' +
    '<div class="modes"><button type="button" class="btn ghost pv" aria-label="Précédent">⏮</button><button type="button" class="btn solid pl">▶ Lancer</button><button type="button" class="btn ghost nx" aria-label="Suivant">⏭</button></div>' +
    '<p class="mini pos"></p></div>';
  var $ = function (s) { return el.querySelector(s); };
  function phase(ph, tx, tx2) { $(".ph").textContent = ph; $(".tx").textContent = tx || ""; $(".tx2").textContent = tx2 || ""; }
  function bar(sec) {
    var b = $(".gapbar i"); b.style.transition = "none"; b.style.width = "0";
    if (sec) { void b.offsetWidth; b.style.transition = "width " + sec + "s linear"; b.style.width = "100%"; }
  }
  function idle() {
    var it = items[i]; $(".pos").textContent = (i + 1) + " / " + items.length + (it && it.l && S.BY[it.l] ? " · " + S.BY[it.l].t : "");
    if (!playing) phase(mode === "trajet" ? "Mode trajet" : "Écoute", it ? plain(mode === "trajet" ? it.p : it.m) : "", "Appuyez sur ▶. L'écran reste allumé pendant l'écoute.");
  }
  function wait(ms, t, f) { clearTimeout(timer); timer = setTimeout(function () { if (t === token && playing) f(); }, ms); }
  function step() {
    if (!playing) return;
    if (i >= items.length) { stop(); phase("Terminé", "Bravo !", items.length + " " + (mode === "trajet" ? "situations" : "phrases") + "."); if (o.onDone) o.onDone(); return; }
    var it = items[i], t = ++token; idle(); media(it);
    if (mode === "trajet") {
      phase("Situation", plain(it.p), it.en || ""); bar(0);
      var sayP = it.pl === "en" ? S.sayEn : function (x, cb) { S.say(x, 0.9, cb); };
      sayP(it.p, function () {
        if (t !== token || !playing) return;
        beep(); phase("À vous ! Répondez à voix haute", plain(it.p), ""); bar(gap);
        wait(gap * 1000, t, function () {
          phase("Modèle", plain(it.m), it.t ? plain(it.t) : ""); bar(0);
          S.say(it.m, 0.92, function () {
            wait(900, t, function () {
              phase("Répétez avec la voix", plain(it.m), "");
              S.say(it.m, 0.85, function () { wait(1800, t, function () { i++; step(); }); });
            });
          });
        });
      });
    } else {
      phase(it.en ? "Écoutez" : "Écoutez", plain(it.m), it.en || ""); bar(0);
      S.say(it.m, 0.95, function () {
        wait(1100, t, function () {
          phase("Lentement, répétez", plain(it.m), it.en || "");
          S.say(it.m, 0.7, function () { wait(o.pause || 2500, t, function () { i++; step(); }); });
        });
      });
    }
  }
  function play() { if (!items.length) return; if (!S.canSpeak) { S.toast("Pas de voix française dans ce navigateur."); return; } playing = true; $(".pl").textContent = "⏸ Pause"; wake(true); step(); }
  function stop() { playing = false; token++; clearTimeout(timer); S.stop(); bar(0); $(".pl").textContent = "▶ Reprendre"; wake(false); }
  $(".pl").onclick = function () { if (playing) stop(); else play(); };
  $(".nx").onclick = function () { var was = playing; stop(); i = Math.min(items.length - 1, i + 1); idle(); if (was) play(); };
  $(".pv").onclick = function () { var was = playing; stop(); i = Math.max(0, i - 1); idle(); if (was) play(); };
  function media(it) {
    try {
      if (!("mediaSession" in navigator)) return;
      navigator.mediaSession.metadata = new MediaMetadata({ title: plain(mode === "trajet" ? it.p : it.m).slice(0, 80), artist: "Le Salon", album: mode === "trajet" ? "Mode trajet" : "Écoute" });
      navigator.mediaSession.setActionHandler("play", play); navigator.mediaSession.setActionHandler("pause", stop);
      navigator.mediaSession.setActionHandler("nexttrack", function () { $(".nx").click(); }); navigator.mediaSession.setActionHandler("previoustrack", function () { $(".pv").click(); });
    } catch (e) {}
  }
  idle();
  return { setGap: function (g) { gap = g; }, stop: stop, setItems: function (a) { stop(); items = a; i = 0; $(".pl").textContent = "▶ Lancer"; idle(); } };
}

window.SalonPractice = { review: review, studio: studio, player: player, check: check, norm: norm, bare: bare, shuffle: shuffle, sayBtn: sayBtn, accentBar: accentBar, lessonLink: lessonLink };
})();
