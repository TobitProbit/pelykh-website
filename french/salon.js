/* Le Salon · core, loaded (without defer) in the <head> of every French page on pelykh.co.

   What it does
   - CATALOG: the single list of acts and lessons, in learning order. The hub, the top bar,
     the pager, the checkpoints, the daily session and the "next lesson" pick all read it.
   - Progress: XP per day, daily goal, streak with rest days (streak freezes), per-lesson stats
     (answers, accuracy, distinct items right, days practised) and a mastery level.
   - One spaced-repetition deck for the whole Salon (FSRS scheduler). Pages call
     Salon.answer(lesson, ok, {key, card}); mistakes become cards, correct answers on due cards
     count as reviews.
   - French audio (speech synthesis) and optional pronunciation check (speech recognition).
   - The slim top bar on every lesson page and a pager to the previous / next lesson.
   Everything is stored in this browser only (localStorage). Nothing is sent anywhere,
   except the audio of the optional pronunciation check (see the settings on the hub). */
(function () {
"use strict";
var W = window, D = document;
if (W.Salon) return;

/* ====================================================================== CATALOG */
/* UNITS: the five acts, the order of the path. COURSES: the Swiss French School units the lessons come
   from (a tag on each lesson, "ex"). ALIAS: lessons that were merged; progress and cards move to the new one. */
var UNITS = [
  {id:"a1", t:"Acte I", s:"Les fondations", d:"The small words that hold every sentence together. When these are automatic, you stop translating.", mission:"Me présenter, présenter mon projet", hub:"/french/#a1"},
  {id:"a2", t:"Acte II", s:"Le souhait et l'hypothèse", d:"Wanting, doubting, imagining, regretting, negotiating: the subjunctive and the conditional, first apart, then together in the workshop.", mission:"Convaincre avec des conditions", hub:"/french/#a2"},
  {id:"a3", t:"Acte III", s:"Au travail", d:"The verbs, numbers and formulas of professional French, from the budget to the phone call.", mission:"Présenter un plan et son budget", hub:"/french/#a3"},
  {id:"a4", t:"Acte IV", s:"Raconter et débattre", d:"News, scandals, history: telling a story with its nuances and defending a point of view.", mission:"Raconter, puis prendre position", hub:"/french/#a4"},
  {id:"a5", t:"Acte V", s:"Le naturel", d:"The images and idioms that make you sound at home, at the table, in the rain and in the corridor.", mission:"La grande présentation", hub:"/french/#a5"}
];
var COURSES = [
  {id:"e43", t:"Échange 43", s:"Le subjonctif", src:"Swiss French School", d:"The present subjunctive from your course unit 43.7: triggers, forms, and the traps around it.", ls:["subjonctif"]},
  {id:"e45", t:"Échange 45", s:"Le salon des nuances", src:"Swiss French School", hub:"/french/echange-45/", d:"Seven 15-minute lessons: se or not, questions, time words, noun suffixes, the senses, weather and animals, argot and politics.", ls:["echange-45-se-ou-pas-se","echange-45-questions","echange-45-le-temps-qui-passe","echange-45-fabrique-a-noms","echange-45-sens-et-corps","echange-45-meteo-betes-fleurs","echange-45-bistrot-et-coulisses"]},
  {id:"e47", t:"Échange 47", s:"Faire, payer, raconter", src:"Swiss French School", hub:"/french/echange-47/", d:"Four 15-minute lessons: getting things done (faire faire), the past conditional for rumours, regrets and polite questions, money at the post office and the bank, and idioms from the table to the history books.", ls:["echange-47-faire-faire","hypotheses","echange-47-argent","echange-47-table-et-histoire"]},
  {id:"e48", t:"Échange 48", s:"Avec des si", src:"Swiss French School", hub:"/french/echange-48/", d:"Six 15-minute lessons: the past conditional and si, conditions (à condition que, à moins que, au cas où), the crossroads between conditional and subjunctive, crime and the courts, phone calls and formal emails, and comparisons and foot idioms.", ls:["hypotheses","echange-48-condition","atelier-conditionnel-subjonctif","echange-48-justice","echange-48-correspondance","echange-48-comme-un-pied"]}
];
var LESSONS = [
  {slug:"pronoms", href:"/french/pronoms/", cat:"grammaire", t:"Les pronoms", s:"y · en · lui · leur · l'ordre", min:20, d:"y, en, lui and leur: à or de, thing or person, where the pronoun goes, and what happens when there are two. Over 150 exercises, then say them.", big:"y", c1:"#fbe9e6", c2:"#c8433a", ex:[], unit:"a1"},
  {slug:"echange-45-questions", unit:"a1", href:"/french/echange-45/questions/", cat:"grammaire", t:"Pardon ?", s:"Questions · lequel", min:15, d:"Qui, que, quoi with the preposition in front, and lequel / auquel / duquel. Plus the « j'ai mal entendu » game.", big:"?", c1:"#e7eefc", c2:"#2f5fc4", ex:["e45"]},
  {slug:"echange-45-se-ou-pas-se", unit:"a1", href:"/french/echange-45/se-ou-pas-se/", cat:"grammaire", t:"Se ou pas se ?", s:"Verbes pronominaux · accord", min:15, d:"30 verbs whose meaning changes with se (rendre / se rendre…) and the trial of past participle agreement.", big:"se", c1:"#f5e8f6", c2:"#8a3f8f", ex:["e45"]},
  {slug:"echange-45-le-temps-qui-passe", unit:"a1", href:"/french/echange-45/le-temps-qui-passe/", cat:"grammaire", t:"Le temps qui passe", s:"Pendant, depuis, dans…", min:15, d:"Pendant, depuis, pour, en, dans, d'ici, au bout de… twelve time expressions on animated timelines.", big:"⏳", c1:"#e0f3f2", c2:"#1f8a8a", ex:["e45"]},
  {slug:"subjonctif", href:"/french/subjonctif/", cat:"grammaire", t:"Le subjonctif", s:"Quand · comment · pièges", min:20, d:"When you need it, how to build it, and the look-alikes that take the indicative. The verb gym, every course exercise from 43.7 and the B1 → B2 drills, in short series.", big:"que", c1:"#e7eefc", c2:"#2f5fc4", ex:["e43"], unit:"a2"},
  {slug:"hypotheses", href:"/french/hypotheses/", cat:"grammaire", t:"Avec des si…", s:"Si · conditionnel passé · regrets · rumeurs", min:20, d:"The three si patterns and the mixed one, the past conditional and its four jobs, the agreement nobody hears, a si machine and a newspaper to decode.", big:"si", c1:"#f5e8f6", c2:"#8a3f8f", ex:["e47","e48"], unit:"a2"},
  {slug:"echange-48-condition", unit:"a2", href:"/french/echange-48/condition/", cat:"grammaire", t:"À condition que…", s:"Nom · infinitif · subjonctif", min:15, d:"Five ways to set a condition: avec, sans, en cas de + noun; à condition de, à moins de + infinitive; à condition que, à moins que… ne + subjunctive; au cas où + conditional.", big:"à", c1:"#e7eefc", c2:"#2f5fc4", ex:["e48"]},
  {slug:"atelier-conditionnel-subjonctif", unit:"a2", href:"/french/atelier/conditionnel-subjonctif/", cat:"grammaire", t:"L'atelier des modes", s:"Conditionnel ou subjonctif ?", min:30, d:"The crossroads, then the deep dive: a trigger finder, the twin forms, a cheat sheet with every irregular form, a conjugator, a timed trainer and over 600 exercises on both moods, apart and mixed.", big:"-rais", c1:"#efe6fb", c2:"#6a3fb8", ex:["e48"]},
  {slug:"verbes-du-travail", unit:"a3", href:"/french/verbes-du-travail/", cat:"vocabulaire", t:"Verbes du travail", s:"Métiers · synonymes", min:10, d:"33 professional verbs and their synonym families, with extra drills on the five that get mixed up most.", big:"gérer", c1:"#e2f2e9", c2:"#2d8059", ex:[]},
  {slug:"echange-47-faire-faire", unit:"a3", href:"/french/echange-47/faire-faire/", cat:"grammaire", t:"Faire faire", s:"Causatif · se faire · passif", min:15, d:"Getting things done by someone else: faire + infinitive, se faire (wanted or suffered), ça se dit, and why fait never agrees before an infinitive.", big:"faire", c1:"#e7eefc", c2:"#2f5fc4", ex:["e47"]},
  {slug:"echange-45-fabrique-a-noms", unit:"a3", href:"/french/echange-45/fabrique-a-noms/", cat:"vocabulaire", t:"La fabrique à noms", s:"Adjectif → nom", min:15, d:"Six suffixes for turning adjectives into nouns, with gender and the son/sa trap.", big:"-ité", c1:"#fdf1dc", c2:"#c97a14", ex:["e45"]},
  {slug:"echange-47-argent", unit:"a3", href:"/french/echange-47/argent/", cat:"vocabulaire", t:"L'argent", s:"Budget · poste · banque · idiomes", min:15, d:"Income and budget, the post office and bank counter in Swiss French, the revenu / chiffre d'affaires trap, and money idioms from the boardroom to the bistrot.", big:"CHF", c1:"#e2f2e9", c2:"#2d8059", ex:["e47"]},
  {slug:"echange-48-correspondance", unit:"a3", href:"/french/echange-48/correspondance/", cat:"vocabulaire", t:"Au téléphone et par écrit", s:"Rendez-vous · lettres · e-mails", min:15, d:"Confirm, move, cancel: appointments and phone calls, the administrative register (faire parvenir, régler) and the formal email, from « si cela vous convient » to « ci-joint ».", big:"PJ", c1:"#fdf1dc", c2:"#c97a14", ex:["e48"]},
  {slug:"echange-48-justice", unit:"a4", href:"/french/echange-48/justice/", cat:"vocabulaire", t:"Délits et tribunaux", s:"Justice · crimes · faits divers", min:15, d:"Who's who in court, contravention, délit or crime, the word families (escroc, escroquer, escroquerie) and a faits divers article in the reporting conditional.", big:"délit", c1:"#fbe9e6", c2:"#c8433a", ex:["e48"]},
  {slug:"echange-45-bistrot-et-coulisses", unit:"a4", href:"/french/echange-45/bistrot-et-coulisses/", cat:"vocabulaire", t:"Du bistrot aux coulisses", s:"Argot · politique", min:15, d:"Bistrot argot (piger, la trouille, la magouille) and the vocabulary of political scandal, with a newspaper article to read.", big:"argot", c1:"#f1ece2", c2:"#5b3b2a", ex:["e45"]},
  {slug:"echange-47-table-et-histoire", unit:"a4", href:"/french/echange-47/table-et-histoire/", cat:"expressions", t:"De la table à l'Histoire", s:"Idiomes · nuances", min:15, d:"Food idioms, near-synonyms from history (déclin or chute?), and the character idioms: cartésien, se débrouiller, ne nous leurrons pas.", big:"chère", c1:"#fdf1dc", c2:"#c97a14", ex:["e47"]},
  {slug:"echange-45-sens-et-corps", unit:"a5", href:"/french/echange-45/sens-et-corps/", cat:"expressions", t:"Les cinq sens et le corps", s:"Sens · nez · mains", min:15, d:"Senses, organs, passive and active verbs (voir / regarder), plus 28 nose and hand idioms.", big:"nez", c1:"#fbe9e6", c2:"#c8433a", ex:["e45"]},
  {slug:"echange-45-meteo-betes-fleurs", unit:"a5", href:"/french/echange-45/meteo-betes-fleurs/", cat:"expressions", t:"Météo, bêtes et fleurs", s:"Nuances · images", min:15, d:"Weather intensity scales, animal idioms, the language of flowers and the coast.", big:"pluie", c1:"#e2f2e9", c2:"#2d8059", ex:["e45"]},
  {slug:"verbes-de-cuisine", unit:"a5", href:"/french/verbes-de-cuisine/", cat:"vocabulaire", t:"Verbes de cuisine", s:"Gestes · recettes · impératif", min:10, d:"20 cooking verbs: ten from class and ten lookalikes, recipe steps in order and the vous imperative.", big:"mijoter", c1:"#fdf1dc", c2:"#c97a14", ex:[]},
  {slug:"expressions-fruitees", unit:"a5", href:"/french/expressions-fruitees/", cat:"expressions", t:"Expressions fruitées", s:"Idiomes · situations", min:10, d:"30 fruit and vegetable idioms, from avoir la pêche to raconter des salades, sorted by theme and practised in context.", big:"pêche", c1:"#f6e7f3", c2:"#a3417f", ex:[]},
  {slug:"echange-48-comme-un-pied", unit:"a5", href:"/french/echange-48/comme-un-pied/", cat:"expressions", t:"Comme un pied", s:"Comparaisons · idiomes du pied", min:10, d:"Maigre comme un clou, blanc comme un linge, and the foot idioms: avoir pied, être sur pied, mettre au pied du mur, c'était le pied.", big:"pied", c1:"#e2f2e9", c2:"#2d8059", ex:["e48"]}
];
var ALIAS = {
  "echange-43-7": "subjonctif", "piliers-subjunctive": "subjonctif",
  "piliers-si-type-3": "hypotheses", "echange-47-conditionnel-passe": "hypotheses", "echange-48-avec-des-si": "hypotheses",
  "piliers-pronouns": "pronoms", "echange-48-carrefour-des-modes": "atelier-conditionnel-subjonctif"
};
function canon(slug) { return Object.prototype.hasOwnProperty.call(ALIAS, slug) ? ALIAS[slug] : slug; }
var TOOLS = [
  { id: "scene", href: "/french/scene/", t: "La Scène" },
  { id: "etape", href: "/french/etape/", t: "L'entracte" },
  { id: "seance", href: "/french/seance/", t: "Séance du jour" },
  { id: "revision", href: "/french/revision/", t: "Révision" },
  { id: "parler", href: "/french/parler/", t: "Parler" },
  { id: "lexique", href: "/french/lexique/", t: "Lexique" }
];
var BY = {}; LESSONS.forEach(function (l, i) { l.i = i; BY[l.slug] = l; });
Object.keys(ALIAS).forEach(function (k) { BY[k] = BY[ALIAS[k]]; });
function unitOf(id) { for (var i = 0; i < UNITS.length; i++) if (UNITS[i].id === id) return UNITS[i]; for (i = 0; i < COURSES.length; i++) if (COURSES[i].id === id) return COURSES[i]; return null; }
function lessonsOf(id) { var u = unitOf(id); if (u && u.ls) return u.ls.map(function (k) { return BY[k]; }); return LESSONS.filter(function (l) { return l.unit === id; }); }

/* ====================================================================== STORAGE */
function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
var SK = "salon-v2", CK = "salon-srs";
function pad(n) { return String(n).padStart(2, "0"); }
function dkey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function today() { return dkey(new Date()); }
function addDays(k, n) { var p = k.split("-"); var d = new Date(+p[0], +p[1] - 1, +p[2] + n); return dkey(d); }
function dayDiff(a, b) { var pa = a.split("-"), pb = b.split("-"); return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2]) - new Date(+pa[0], +pa[1] - 1, +pa[2])) / 864e5); }

function blank() { return { v: 2, days: {}, last: {}, les: {}, goal: 50, fz: 0, frozen: [], set: { mic: false, rate: 1, voice: "" }, xp0: 0, mig: {} }; }
function read() {
  var s = get(SK, null);
  if (!s || s.v !== 2) s = blank();
  s.days = s.days || {}; s.last = s.last || {}; s.les = s.les || {}; s.set = s.set || {}; s.mig = s.mig || {}; s.frozen = s.frozen || [];
  if (typeof s.goal !== "number") s.goal = 50;
  return s;
}
function mut(fn) { var s = read(); var r = fn(s); put(SK, s); return r; }

/* ---------------------------------------------------------------- FSRS */
var FW = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898];
var F = 19 / 81, C = -0.5, RD = 0.9, MIN = 6e4, DAY = 864e5;
function clampD(d) { return Math.min(10, Math.max(1, d)); }
function d0(g) { return clampD(FW[4] - Math.exp(FW[5] * (g - 1)) + 1); }
function retr(t, s) { return Math.pow(1 + F * t / s, C); }
function ivl(s) { return (s / F) * (Math.pow(RD, 1 / C) - 1); }
function schedule(c, g, now) {
  now = now || Date.now();
  if (!c.s) { c.s = FW[g - 1]; c.d = d0(g); }
  else {
    var t = Math.max(0, (now - (c.lr || now)) / DAY), R = retr(t, c.s);
    var dp = c.d + (-FW[6] * (g - 3)) * ((10 - c.d) / 9);
    c.d = clampD(FW[7] * d0(4) + (1 - FW[7]) * dp);
    if (g === 1) {
      var sf = FW[11] * Math.pow(c.d, -FW[12]) * (Math.pow(c.s + 1, FW[13]) - 1) * Math.exp(FW[14] * (1 - R));
      c.s = Math.min(sf, c.s);
    } else if (t < 0.5) {
      /* same-day review: do not inflate stability, only nudge it */
      c.s = c.s * (g === 2 ? 1 : g === 3 ? 1.15 : 1.4);
    } else {
      var a = 1 + (11 - c.d) * Math.pow(c.s, -FW[9]) * (Math.exp(FW[10] * (1 - R)) - 1) * (g === 2 ? FW[15] : 1) * (g === 4 ? FW[16] : 1) * Math.exp(FW[8]);
      c.s = c.s * a;
    }
  }
  c.s = Math.max(0.1, c.s);
  c.lr = now; c.r = (c.r || 0) + 1;
  if (g === 1) { c.lp = (c.lp || 0) + 1; c.due = now + 10 * MIN; c.st = "l"; }
  else {
    var days = Math.max(1, Math.round(ivl(c.s)));
    if (days > 3) days = Math.round(days * (0.95 + Math.random() * 0.1));
    days = Math.min(days, 365);
    var due = new Date(now); due.setHours(4, 0, 0, 0); due = due.getTime() + days * DAY;
    c.due = due; c.st = "r";
  }
  return c;
}

/* ---------------------------------------------------------------- SRS deck */
function deck() { var d = get(CK, null); if (!d || typeof d !== "object" || !d.c) d = { c: {} }; return d; }
function saveDeck(d) { put(CK, d); }
function plain(h) { var x = D.createElement("div"); x.innerHTML = String(h == null ? "" : h); return (x.textContent || "").replace(/\s+/g, " ").trim(); }
function cid(lesson, key) { return canon(lesson) + "|" + String(key).slice(0, 160); }
function mkCard(lesson, key, card) {
  var a = card.a; if (Array.isArray(a)) a = a.map(plain); else a = plain(a);
  return { id: cid(lesson, key), l: canon(lesson), q: plain(card.q), a: a, n: card.n ? plain(card.n) : "", k: card.k || "w", say: card.say ? plain(card.say) : "", ad: Date.now() };
}
var SRS = {
  /* a mistake: create the card, or lapse it */
  miss: function (lesson, key, card) {
    if (!card || !card.q) return;
    var d = deck(), id = cid(lesson, key), c = d.c[id], now = Date.now();
    if (c && c.lr && now - c.lr < 20000) return;
    if (!c) c = d.c[id] = mkCard(lesson, key, card);
    else { var fresh = mkCard(lesson, key, card); c.q = fresh.q; c.a = fresh.a; if (fresh.n) c.n = fresh.n; }
    schedule(c, 1, now); saveDeck(d); emit();
  },
  /* a correct answer somewhere on the site: counts as a review only when the card is due */
  hit: function (lesson, key) {
    var d = deck(), c = d.c[cid(lesson, key)];
    if (!c || c.due > Date.now()) return false;
    schedule(c, 3); saveDeck(d); emit(); return true;
  },
  /* add a card on purpose (flash cards, lexicon "+", speaking "à revoir") */
  add: function (lesson, key, card, g) {
    var d = deck(), id = cid(lesson, key), c = d.c[id];
    if (!c) c = d.c[id] = mkCard(lesson, key, card);
    if (g) schedule(c, g); else if (!c.due) c.due = Date.now();
    saveDeck(d); emit(); return c;
  },
  has: function (lesson, key) { return !!deck().c[cid(lesson, key)]; },
  grade: function (id, g) { var d = deck(), c = d.c[id]; if (!c) return null; schedule(c, g); saveDeck(d); emit(); return c; },
  remove: function (id) { var d = deck(); delete d.c[id]; saveDeck(d); emit(); },
  all: function (f) { var d = deck(), out = []; for (var k in d.c) { var c = d.c[k]; if (match(c, f)) out.push(c); } return out; },
  due: function (f, at) {
    at = at || Date.now();
    return SRS.all(f).filter(function (c) { return c.due <= at; }).sort(function (a, b) { return a.due - b.due; });
  },
  count: function (f) { return SRS.due(f).length; },
  /* the next interval a grade would give, for the button labels */
  preview: function (c, g) { var x = JSON.parse(JSON.stringify(c)); schedule(x, g); return x.due - Date.now(); },
  retrievability: function (c) { if (!c.s || !c.lr) return 0; return retr(Math.max(0, (Date.now() - c.lr) / DAY), c.s); }
};
function match(c, f) {
  if (!f) return true;
  if (f.l && !(Array.isArray(f.l) ? f.l.indexOf(c.l) > -1 : c.l === canon(f.l))) return false;
  if (f.unit && (!BY[c.l] || BY[c.l].unit !== f.unit)) return false;
  if (f.k && c.k !== f.k) return false;
  return true;
}
function human(ms) {
  if (ms < 60 * MIN) return Math.max(1, Math.round(ms / MIN)) + " min";
  if (ms < DAY * 0.9) return Math.round(ms / 36e5) + " h";
  var d = Math.round(ms / DAY); if (d < 31) return d + " j"; if (d < 365) return Math.round(d / 30) + " mois"; return "1 an";
}

/* ====================================================================== PROGRESS */
function hash(s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function lesRec(s, slug) { slug = canon(slug); var r = s.les[slug]; if (!r) r = s.les[slug] = { a: 0, o: 0, d: [], k: [], r: "" }; return r; }
function dayRec(s, k) { k = k || today(); var r = s.days[k]; if (!r) r = s.days[k] = { xp: 0, a: 0, o: 0 }; return r; }

function streakOf(s) {
  var set = {}; for (var k in s.days) { var r = s.days[k]; if (r && (r.xp > 0 || r.v)) set[k] = 1; }
  s.frozen.forEach(function (k) { set[k] = 2; });
  var n = 0, k2 = today();
  if (!set[k2]) k2 = addDays(k2, -1);
  while (set[k2]) { if (set[k2] === 1) n++; k2 = addDays(k2, -1); }
  return n;
}
function activeDays(s) { var n = 0; for (var k in s.days) { var r = s.days[k]; if (r && (r.xp > 0 || r.v)) n++; } return n; }
/* rest days: one missed day can be covered by a freeze earned every 7-day streak (max 2) */
function applyFreezes(s) {
  var t = today(), lastActive = null;
  Object.keys(s.days).concat(s.frozen).forEach(function (k) {
    var r = s.days[k]; if (k < t && (s.frozen.indexOf(k) > -1 || (r && (r.xp > 0 || r.v))) && (!lastActive || k > lastActive)) lastActive = k;
  });
  if (!lastActive) return 0;
  var gap = dayDiff(lastActive, t) - 1; /* missed days before today */
  if (gap <= 0 || gap > (s.fz || 0)) return 0;
  for (var i = 1; i <= gap; i++) s.frozen.push(addDays(lastActive, i));
  s.fz -= gap; s.frozen = s.frozen.slice(-30);
  return gap;
}
function levelOf(slug, s, cards) {
  slug = canon(slug);
  var r = s.les[slug], seen = s.last[slug];
  if (!r || !r.a) return seen ? 1 : 0;
  var rec = r.r || "", acc = rec.length ? (rec.split("").filter(function (x) { return x === "1"; }).length / rec.length) : 0;
  var days = (r.d || []).length, span = days > 1 ? dayDiff(r.d[0], r.d[r.d.length - 1]) : 0;
  var lvl = 1;
  if (r.a >= 15 && acc >= 0.7) lvl = 2;
  if (lvl === 2 && r.a >= 40 && acc >= 0.8 && days >= 2) lvl = 3;
  if (lvl === 3 && days >= 3 && span >= 7) {
    var weak = (cards || SRS.all({ l: slug })).filter(function (c) { return c.lp && c.due <= Date.now(); }).length;
    if (weak === 0) lvl = 4;
  }
  return lvl;
}
var LEVELS = ["Pas commencé", "Découvert", "Familier", "Solide", "Maîtrisé"];
function lessonInfo(slug, s) {
  slug = canon(slug);
  s = s || read();
  var r = s.les[slug] || { a: 0, o: 0, d: [], k: [] }, cards = SRS.all({ l: slug });
  var dueN = cards.filter(function (c) { return c.due <= Date.now(); }).length;
  var lvl = levelOf(slug, s, cards);
  var tot = r.t || 0, cov = tot ? Math.min(1, (r.k || []).length / tot) : 0;
  var rec = r.r || "", acc = rec.length ? rec.split("").filter(function (x) { return x === "1"; }).length / rec.length : null;
  return { slug: slug, lesson: BY[slug], level: lvl, label: LEVELS[lvl], answers: r.a || 0, acc: acc, cov: cov, total: tot, right: (r.k || []).length,
    days: (r.d || []).length, last: s.last[slug] || 0, due: dueN, cards: cards.length };
}

/* ---------------------------------------------------------------- events & toasts */
var listeners = [];
function emit() { listeners.forEach(function (f) { try { f(); } catch (e) {} }); }
function on(f) { listeners.push(f); }
W.addEventListener("storage", function (e) { if (e.key === SK || e.key === CK) emit(); });

var tEl, tT;
function toast(msg, ms) {
  if (!D.body) return;
  if (!tEl) { tEl = D.createElement("div"); tEl.className = "sx-toast"; tEl.setAttribute("role", "status"); D.body.appendChild(tEl); }
  tEl.textContent = msg; tEl.classList.add("on"); clearTimeout(tT);
  tT = setTimeout(function () { tEl.classList.remove("on"); }, ms || 2600);
}

/* ---------------------------------------------------------------- XP, answers, visits */
function xp(n) {
  if (!n) return;
  var before, after, firstToday, s2;
  mut(function (s) {
    var d = dayRec(s); before = d.xp; firstToday = !before; d.xp += n; after = d.xp;
    if (firstToday) {
      var st = streakOf(s);
      if (st > 0 && st % 7 === 0 && (s.fz || 0) < 2) { s.fz = (s.fz || 0) + 1; s2 = st; }
    }
    if (before < s.goal && after >= s.goal) d.g = 1;
  });
  var s = read();
  if (before < s.goal && after >= s.goal) setTimeout(function () { toast("🎯 Objectif du jour atteint : " + after + " XP. Bravo !", 3500); }, 400);
  else if (s2) setTimeout(function () { toast("❄️ " + s2 + " jours d'affilée : un jour de repos gagné.", 3500); }, 400);
  emit();
}
function answer(slug, ok, o) {
  slug = canon(slug);
  o = o || {};
  var lvBefore, lvAfter;
  mut(function (s) {
    lvBefore = levelOf(slug, s);
    var r = lesRec(s, slug), d = dayRec(s), t = today();
    r.a++; if (ok) r.o++;
    r.r = ((r.r || "") + (ok ? "1" : "0")).slice(-30);
    if (!r.d.length || r.d[r.d.length - 1] !== t) { r.d.push(t); r.d = r.d.slice(-90); }
    if (ok && o.key != null) { var h = hash(o.key); if (r.k.indexOf(h) < 0) { r.k.push(h); if (r.k.length > 3000) r.k.shift(); } }
    d.a++; if (ok) d.o++;
    if (!o.review) s.last[slug] = Date.now();
  });
  if (o.key != null) {
    if (!ok && o.card) SRS.miss(slug, o.key, o.card);
    else if (ok) SRS.hit(slug, o.key);
  }
  var gain = o.xp != null ? o.xp : (ok ? 10 : 2);
  if (gain) xp(gain); else emit();
  lvAfter = levelOf(slug, read());
  if (lvAfter > lvBefore && lvAfter >= 2 && BY[slug]) setTimeout(function () { toast("⭐ " + BY[slug].t + " : niveau « " + LEVELS[lvAfter] + " »", 3200); }, 900);
}
function visit(slug) { if (!slug) return; slug = canon(slug); mut(function (s) { s.last[slug] = Date.now(); }); }
function total(slug, n) { if (!slug || !n) return; mut(function (s) { lesRec(s, slug).t = n; }); }

/* an act's progress: each lesson counts up to "Solide", the checkpoint (test + speaking task) counts as one more */
function actInfo(id, s) {
  s = s || read();
  var ls = lessonsOf(id).map(function (l) { return lessonInfo(l.slug, s); }), ck = (s.chk || {})[id] || {};
  var sum = ls.reduce(function (n, x) { return n + Math.min(3, x.level) / 3; }, 0) + ((ck.q || 0) >= 80 ? 0.5 : 0) + (ck.o ? 0.5 : 0);
  var done = (ck.q || 0) >= 80 && !!ck.o;
  return { id: id, unit: unitOf(id), lessons: ls, pct: Math.round(100 * sum / (ls.length + 1)), quiz: ck.q || 0, oral: !!ck.o, done: done,
    ready: ls.every(function (x) { return x.level >= 2; }), solid: ls.filter(function (x) { return x.level >= 3; }).length };
}
function checkpoint(id, o) {
  mut(function (s) { s.chk = s.chk || {}; var c = s.chk[id] = s.chk[id] || {}; if (o.q != null) { c.q = Math.max(c.q || 0, o.q); c.d = today(); } if (o.o) c.o = today(); });
  emit();
}
/* the act you are in: the first one whose checkpoint is not passed */
function act(s) { s = s || read(); for (var i = 0; i < UNITS.length; i++) { var a = actInfo(UNITS[i].id, s); if (!a.done) return a; } return actInfo(UNITS[UNITS.length - 1].id, s); }

/* the lesson to do next: one in progress, else the next one on the path, else the weakest */
function next(s) {
  s = s || read();
  var info = LESSONS.map(function (l) { return lessonInfo(l.slug, s); });
  var week = Date.now() - 7 * DAY;
  var inProg = info.filter(function (x) { return x.level >= 1 && x.level < 3 && x.last > week; }).sort(function (a, b) { return b.last - a.last; });
  if (inProg[0]) return { info: inProg[0], why: "À reprendre" };
  var fresh = info.filter(function (x) { return x.level === 0; });
  if (fresh[0]) return { info: fresh[0], why: "Nouvelle leçon" };
  var weak = info.filter(function (x) { return x.level < 4; }).sort(function (a, b) { return a.level - b.level || a.last - b.last; });
  if (weak[0]) return { info: weak[0], why: weak[0].level < 3 ? "À consolider" : "Vers la maîtrise" };
  return { info: info.slice().sort(function (a, b) { return a.last - b.last; })[0], why: "Entretien" };
}

/* ====================================================================== AUDIO */
var SP = "speechSynthesis" in W, voice = null;
function pickVoice() {
  if (!SP) return;
  var pref = read().set.voice;
  var vs = speechSynthesis.getVoices().filter(function (v) { return /^fr/i.test(v.lang); });
  if (pref) { var p = vs.filter(function (v) { return v.name === pref; })[0]; if (p) { voice = p; return; } }
  var good = vs.filter(function (v) { return /Google|Amélie|Thomas|Audrey|Marie|Natural|Premium|Enhanced|Denise|Henri/i.test(v.name); });
  function by(arr, re) { return arr.filter(function (v) { return re.test(v.lang); })[0]; }
  voice = by(good, /fr-CH/i) || by(vs, /fr-CH/i) || by(good, /fr-FR/i) || by(vs, /fr-FR/i) || vs[0] || null;
}
if (SP) { pickVoice(); try { speechSynthesis.addEventListener("voiceschanged", pickVoice); } catch (e) { speechSynthesis.onvoiceschanged = pickVoice; } }
function speakable(t) {
  return plain(t).replace(/_{2,}/g, "…").replace(/\bqqn\b/g, "quelqu'un").replace(/\bqqch\b/g, "quelque chose").replace(/[→↔⚠️✅❌✓✗●○🔊▶]/g, " ");
}
function say(t, rate, onend) {
  if (!SP) { if (onend) setTimeout(onend, 0); return; }
  try {
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(speakable(t));
    u.lang = (voice && voice.lang) || "fr-FR"; if (voice) u.voice = voice;
    u.rate = (rate || 0.95) * (read().set.rate || 1);
    if (onend) { var done = false, fin = function () { if (!done) { done = true; onend(); } }; u.onend = fin; u.onerror = fin; }
    speechSynthesis.speak(u);
  } catch (e) { if (onend) onend(); }
}
function sayEn(t, onend) {
  if (!SP) { if (onend) onend(); return; }
  try {
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(plain(t)), en = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    u.lang = "en-GB"; var v = en.filter(function (x) { return /en-GB/i.test(x.lang); })[0] || en[0]; if (v) u.voice = v; u.rate = 1;
    if (onend) { var done = false, fin = function () { if (!done) { done = true; onend(); } }; u.onend = fin; u.onerror = fin; }
    speechSynthesis.speak(u);
  } catch (e) { if (onend) onend(); }
}
/* many speaking prompts are written in English: read those with an English voice */
function isEn(t) {
  var w = plain(t).toLowerCase().split(/[^a-zà-ÿ']+/), en = 0, fr = 0;
  w.forEach(function (x) { if (/^(the|you|your|you're|you've|say|ask|tell|that|with|and|is|are|was|it|it's|for|about|him|her|they|to|of|he|she|if|been|i|my)$/.test(x)) en++; else if (/^(le|la|les|un|une|vous|tu|est|que|de|du|des|et|je|dites|votre|vos|pour|dans|qui|ce)$/.test(x)) fr++; });
  return en > fr;
}
function stop() { if (SP) try { speechSynthesis.cancel(); } catch (e) {} }

/* ---------------------------------------------------------------- pronunciation check */
var REC = W.SpeechRecognition || W.webkitSpeechRecognition;
function canListen() { return !!REC; }
function listen(o) {
  if (!REC) { if (o.onerror) o.onerror("unsupported"); return function () {}; }
  stop();
  var r = new REC(), best = "", fired = false;
  r.lang = "fr-FR"; r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
  r.onresult = function (e) {
    var txt = ""; for (var i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
    best = txt; if (o.oninterim) o.oninterim(txt);
  };
  r.onerror = function (e) { fired = true; if (o.onerror) o.onerror(e.error || "error"); };
  r.onend = function () { if (!fired && o.onresult) o.onresult(best); };
  try { r.start(); } catch (e) { if (o.onerror) o.onerror("busy"); }
  return function () { try { r.stop(); } catch (e) {} };
}
function fold(s) {
  return String(s).normalize("NFC").toLowerCase().replace(/[’‘`´]/g, "'").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[«»"“”.,;:!?…()\-–—]/g, " ").replace(/'/g, "' ").replace(/\s+/g, " ").trim();
}
/* word-level comparison of what was heard with the model; returns a score and the model with missed words marked */
function compare(said, model) {
  var a = fold(said).split(" ").filter(Boolean), raw = plain(model).split(/\s+/).filter(Boolean);
  var b = raw.map(function (w) { return fold(w).split(" ")[0] || ""; });
  var n = a.length, m = b.length, T = [];
  for (var i = 0; i <= n; i++) { T.push(new Array(m + 1).fill(0)); }
  for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) T[i][j] = a[i] === b[j] || (a[i] && b[j] && a[i].replace(/'$/, "") === b[j].replace(/'$/, "")) ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  var hit = {}; i = 0; j = 0;
  while (i < n && j < m) { if (a[i] === b[j] || a[i].replace(/'$/, "") === b[j].replace(/'$/, "")) { hit[j] = 1; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  var good = Object.keys(hit).length, score = m ? Math.round(100 * good / Math.max(m, n * 0.8)) : 0;
  var html = raw.map(function (w, k) { return hit[k] || !b[k] ? esc(w) : '<mark class="sx-miss">' + esc(w) + "</mark>"; }).join(" ");
  return { score: Math.min(100, score), html: html };
}
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

/* ====================================================================== MIGRATION (from the first Salon) */
function migrate() {
  var s = read();
  if (s.mig.v2) return;
  var v1 = get("salon-v1", null);
  if (v1) {
    (v1.days || []).forEach(function (k) { var r = dayRec(s, k); r.v = 1; });
    var last = v1.last || {};
    for (var k in last) { var slug = k === "piliers" ? null : k; if (slug) s.last[slug] = Math.max(s.last[slug] || 0, last[k]); }
  }
  s.xp0 = +get("e45-xp", 0) || 0;
  s.mig.v2 = Date.now(); put(SK, s);
  /* review decks of Échange 45 lessons */
  var d = deck();
  LESSONS.filter(function (l) { return /^echange-45-/.test(l.slug); }).forEach(function (l) {
    var short = l.slug.replace("echange-45-", ""), weak = get("e45-" + short, {}), cards = get("e45-" + short + "-cards", {});
    for (var key in weak) if (weak[key] > 0 && cards[key] && cards[key].q) {
      var c = d.c[cid(l.slug, key)] = mkCard(l.slug, key, cards[key]); c.due = Date.now(); c.s = 0.5; c.d = 6; c.lr = Date.now() - DAY; c.lp = weak[key];
    }
  });
  /* Échange 43.7 review deck */
  get("e437_review", []).forEach(function (r) {
    if (!r || !r.q) return;
    var c = d.c[cid("echange-43-7", r.id)] = mkCard("echange-43-7", r.id, { q: r.q, a: r.a, n: r.why });
    c.due = Date.now(); c.s = 0.5; c.d = 6; c.lr = Date.now() - DAY; c.lp = 1;
  });
  saveDeck(d);
}
/* lessons merged in December 2026 (ALIAS): move their stats, dates and cards. Safe to run any number of times. */
function mergeOld() {
  var s = read(), ch = false, k;
  Object.keys(ALIAS).forEach(function (o) {
    var n = ALIAS[o], a = s.les[o];
    if (s.last[o]) { s.last[n] = Math.max(s.last[n] || 0, s.last[o]); delete s.last[o]; ch = true; }
    if (a) {
      var b = lesRec(s, n);
      b.a += a.a || 0; b.o += a.o || 0; b.t = (b.t || 0) + (a.t || 0); b.r = ((a.r || "") + (b.r || "")).slice(-30);
      b.d = b.d.concat(a.d || []).sort().filter(function (x, i, y) { return !i || y[i - 1] !== x; }).slice(-90);
      (a.k || []).forEach(function (h) { if (b.k.indexOf(h) < 0) b.k.push(h); });
      delete s.les[o]; ch = true;
    }
  });
  if (ch) put(SK, s);
  var d = deck(), moved = false;
  for (k in d.c) { var c = d.c[k]; if (canon(c.l) !== c.l) {
    var id = canon(c.l) + k.slice(c.l.length), e = d.c[id];
    delete d.c[k]; c.l = canon(c.l); c.id = id; if (!e || (e.r || 0) < (c.r || 0)) d.c[id] = c; moved = true;
  } }
  if (moved) saveDeck(d);
  var ss = get("salon-session", null); if (ss && ss.lesson && canon(ss.lesson) !== ss.lesson) { ss.lesson = canon(ss.lesson); put("salon-session", ss); }
}
/* the three "cahier" pages kept a {item: weight} map without the card text; each page passes a resolver */
function migrateWeak(slug, weak, resolve) {
  var flag = "w-" + slug, s = read();
  if (s.mig[flag]) return;
  var d = deck();
  for (var k in (weak || {})) if (weak[k] > 0) {
    var card = resolve(k); if (!card) continue;
    var c = d.c[cid(slug, card.key || k)] = mkCard(slug, card.key || k, card); c.due = Date.now(); c.s = 0.5; c.d = 6; c.lr = Date.now() - DAY; c.lp = 1;
  }
  saveDeck(d);
  mut(function (x) { x.mig[flag] = 1; });
}

/* ====================================================================== EXPORT / IMPORT */
var PREFIX = /^(salon|e45|e437|verbes-|expressions-|piliers)/;
function exportAll() {
  var o = { app: "le-salon", at: new Date().toISOString(), data: {} };
  for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (PREFIX.test(k)) o.data[k] = localStorage.getItem(k); }
  return JSON.stringify(o);
}
function importAll(json) {
  var o = JSON.parse(json); if (!o || o.app !== "le-salon" || !o.data) throw new Error("not a Salon backup");
  for (var k in o.data) if (PREFIX.test(k)) localStorage.setItem(k, o.data[k]);
  mergeOld();
  emit();
}

/* ====================================================================== CHROME (top bar on lesson pages) */
var CSS = [
  ".sx-bar{position:sticky;top:0;z-index:60;background:#1d2b4f;color:#fbf5ea;font:600 14px/1.2 'Atkinson Hyperlegible',system-ui,-apple-system,sans-serif;box-shadow:0 1px 0 rgba(0,0,0,.15)}",
  ".sx-bar .in{max-width:1120px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:7px clamp(10px,3vw,24px);min-height:44px}",
  ".sx-bar a{color:inherit;text-decoration:none}",
  ".sx-home{display:inline-flex;align-items:center;gap:8px;font-weight:800;white-space:nowrap}",
  ".sx-home i{display:inline-flex;height:12px;border-radius:2px;overflow:hidden}.sx-home i b{width:6px;display:block}",
  ".sx-crumb{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.8;font-weight:500}",
  ".sx-crumb a:hover{text-decoration:underline}",
  ".sx-pill{display:inline-flex;align-items:center;gap:6px;background:rgba(255,248,236,.1);border-radius:999px;padding:4px 10px;white-space:nowrap}",
  ".sx-pill:hover{background:rgba(255,248,236,.2)}",
  ".sx-due{background:#c8433a;color:#fff;border-radius:99px;padding:1px 7px;font-size:12px}",
  ".sx-ring{width:22px;height:22px;transform:rotate(-90deg)}",
  ".sx-ring circle{fill:none;stroke-width:4}",
  ".sx-nav{display:flex;gap:2px}",
  ".sx-nav a{padding:6px 10px;border-radius:999px;opacity:.85}.sx-nav a:hover{opacity:1;background:rgba(255,248,236,.12)}",
  ".sx-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);background:#1d2b4f;color:#fbf5ea;padding:11px 18px;border-radius:999px;font:700 15px/1.3 'Atkinson Hyperlegible',system-ui,sans-serif;opacity:0;pointer-events:none;transition:all .25s;z-index:9999;box-shadow:0 10px 24px -10px rgba(0,0,0,.5);max-width:92vw;text-align:center}",
  ".sx-toast.on{opacity:1;transform:translateX(-50%)}",
  ".sx-pager{max-width:1040px;margin:40px auto 30px;padding:0 clamp(14px,4vw,32px);display:grid;grid-template-columns:1fr 1fr;gap:10px;font-family:'Atkinson Hyperlegible',system-ui,sans-serif}",
  ".sx-pager a{display:block;text-decoration:none;color:#1d2b4f;background:#fffdf8;border:1px solid #e7dcc8;border-radius:14px;padding:12px 14px}",
  ".sx-pager a:hover{border-color:#1d2b4f}.sx-pager small{display:block;color:#6a6f86;font-size:12px;text-transform:uppercase;letter-spacing:.08em}",
  ".sx-pager strong{font-family:Fraunces,Georgia,serif;font-size:18px}.sx-pager .nx{text-align:right;grid-column:2}",
  "mark.sx-miss{background:#fbe9e6;color:#c8433a;border-radius:4px;padding:0 3px}",
  "@media (max-width:700px){.sx-nav{display:none}.sx-crumb{visibility:hidden}}",
  "@media print{.sx-bar,.sx-pager,.sx-toast{display:none!important}}",
  ".salon-back{display:none!important}"
].join("\n");
function ring(xpN, goal, size) {
  var r = 9, c = 2 * Math.PI * r, p = Math.min(1, goal ? xpN / goal : 0);
  return '<svg class="sx-ring" viewBox="0 0 22 22" aria-hidden="true"' + (size ? ' style="width:' + size + "px;height:" + size + 'px"' : "") + '><circle cx="11" cy="11" r="' + r + '" stroke="rgba(255,248,236,.2)"/><circle cx="11" cy="11" r="' + r + '" stroke="' + (p >= 1 ? "#5fcf94" : "#e8a33d") + '" stroke-dasharray="' + (c * p).toFixed(1) + " " + c.toFixed(1) + '"' + (p > 0 ? ' stroke-linecap="round"' : "") + "/></svg>";
}
function here() {
  var p = location.pathname.replace(/index\.html$/, "");
  var hit = null;
  LESSONS.forEach(function (l) { if (l.href.split("#")[0] === p && !/#/.test(l.href)) hit = { lesson: l, unit: unitOf(l.unit) }; });
  if (!hit) COURSES.forEach(function (u) { if (u.hub === p) hit = { unit: u }; });
  if (!hit) TOOLS.forEach(function (t) { if (t.href === p) hit = { tool: t }; });
  return hit;
}
function stats(s) {
  s = s || read();
  var d = s.days[today()] || { xp: 0 };
  return { xp: d.xp || 0, goal: s.goal, streak: streakOf(s), fz: s.fz || 0, due: SRS.count(), days: activeDays(s) };
}
function barHTML(ctx) {
  var st = stats(), crumbs = "";
  if (ctx && ctx.unit) {
    var u = ctx.unit;
    crumbs = (u.hub ? '<a class="u" href="' + u.hub + '">' + esc(u.t) + "</a>" : '<span class="u">' + esc(u.t) + "</span>") +
      (ctx.lesson ? ' <span class="u">›</span> <b>' + esc(ctx.lesson.t) + "</b>" : "");
  } else if (ctx && ctx.tool) crumbs = "<b>" + esc(ctx.tool.t) + "</b>";
  var dueL = ctx && ctx.lesson ? SRS.count({ l: ctx.lesson.slug }) : 0;
  return '<div class="in">' +
    '<a class="sx-home" href="/french/" title="Le Salon : accueil"><i aria-hidden="true"><b style="background:#3b6fd8"></b><b style="background:#fff8ec"></b><b style="background:#d8483b"></b></i><span>Le Salon</span></a>' +
    '<span class="sx-crumb">' + crumbs + "</span>" +
    '<nav class="sx-nav" aria-label="Le Salon"><a href="/french/seance/">Séance</a><a href="/french/scene/">La Scène</a><a href="/french/parler/">Parler</a><a href="/french/lexique/">Lexique</a></nav>' +
    '<a class="sx-pill" href="/french/" title="Série de jours · objectif du jour">' + (st.streak ? "🔥 " + st.streak : "🔥 0") + " " + ring(st.xp, st.goal) + "</a>" +
    '<a class="sx-pill" href="/french/revision/' + (ctx && ctx.lesson ? "?l=" + ctx.lesson.slug : "") + '" title="Cartes à revoir">Révision' +
    ((dueL || st.due) ? ' <span class="sx-due">' + (ctx && ctx.lesson ? dueL + (st.due > dueL ? "·" + st.due : "") : st.due) + "</span>" : "") + "</a>" +
    "</div>";
}
function inject() {
  var b = D.body; if (!b || b.hasAttribute("data-salon-app") || D.querySelector(".sx-bar")) return;
  var ctx = here();
  var bar = D.createElement("header"); bar.className = "sx-bar"; bar.innerHTML = barHTML(ctx);
  b.insertBefore(bar, b.firstChild);
  var pt = parseFloat(getComputedStyle(b).paddingTop) || 0, pl = parseFloat(getComputedStyle(b).paddingLeft) || 0, pr = parseFloat(getComputedStyle(b).paddingRight) || 0;
  if (pt || pl || pr) { bar.style.marginTop = (-pt) + "px"; bar.style.marginLeft = (-pl) + "px"; bar.style.marginRight = (-pr) + "px"; bar.style.marginBottom = pt ? "14px" : "0"; }
  on(function () { bar.innerHTML = barHTML(here()); });
  /* a pager to the neighbouring lessons, unless the page has its own */
  W.addEventListener("load", function () {
    if (!ctx || !ctx.lesson || D.querySelector(".pager,.sx-pager")) return;
    var i = ctx.lesson.i, p = LESSONS[i - 1], n = LESSONS[i + 1], nav = D.createElement("nav");
    nav.className = "sx-pager"; nav.setAttribute("aria-label", "Leçons voisines");
    nav.innerHTML = (p ? '<a href="' + p.href + '"><small>← Précédente</small><strong>' + esc(p.t) + "</strong></a>" : "") +
      (n ? '<a class="nx" href="' + n.href + '"><small>Suivante →</small><strong>' + esc(n.t) + "</strong></a>" : '<a class="nx" href="/french/"><small>Fin du parcours →</small><strong>Le Salon</strong></a>');
    b.appendChild(nav);
  });
}

/* ====================================================================== lazy loader for the practice widgets */
var needP = null;
function need() {
  if (W.SalonPractice) return Promise.resolve(W.SalonPractice);
  if (needP) return needP;
  needP = new Promise(function (res, rej) {
    var sc = D.createElement("script"); sc.src = "/french/assets/practice.js?v=" + VERSION;
    sc.onload = function () { res(W.SalonPractice); }; sc.onerror = rej; D.head.appendChild(sc);
  });
  return needP;
}
var VERSION = "2026-12-22";

/* ====================================================================== boot */
try { migrate(); } catch (e) {}
try { mergeOld(); } catch (e) {}
try { var froze = 0; mut(function (s) { froze = applyFreezes(s); }); } catch (e) {}
(function () {
  var st = D.createElement("style"); st.textContent = CSS; (D.head || D.documentElement).appendChild(st);
  var ctx = here(); if (ctx && ctx.lesson) visit(ctx.lesson.slug);
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", inject); else inject();
  if (froze) W.addEventListener("load", function () { toast("❄️ Jour de repos utilisé : ta série continue.", 3500); });
})();

W.Salon = {
  VERSION: VERSION, UNITS: UNITS, COURSES: COURSES, canon: canon, actInfo: actInfo, act: act, checkpoint: checkpoint, LESSONS: LESSONS, TOOLS: TOOLS, BY: BY, unitOf: unitOf, lessonsOf: lessonsOf, LEVELS: LEVELS,
  get: get, put: put, read: read, mut: mut, today: today, addDays: addDays, dkey: dkey,
  srs: SRS, human: human, answer: answer, xp: xp, visit: visit, total: total, stats: stats, lessonInfo: lessonInfo, next: next, streak: function () { return streakOf(read()); },
  say: say, sayEn: sayEn, isEn: isEn, stop: stop, speakable: speakable, canSpeak: SP, pickVoice: pickVoice, canListen: canListen, listen: listen, compare: compare, fold: fold,
  plain: plain, esc: esc, hash: hash, toast: toast, on: on, emit: emit, ring: ring, need: need, migrateWeak: migrateWeak,
  exportAll: exportAll, importAll: importAll, here: here
};
})();
