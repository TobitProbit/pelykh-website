// Builds french/assets/content.js: every speaking prompt and every word or expression in Le Salon,
// read from the lesson pages themselves, for the Parler and Lexique pages, and french/assets/bank.js, the questions of the checkpoints.
//
// Run from the repository root after adding or changing a lesson:
//   npx playwright install chromium   (once)
//   node french/tools/extract-content.mjs
// It serves the repository on a local port, opens each lesson in a headless browser and reads
// window.Kit._defs (kit lessons) or window.SALON_DATA (the other pages).
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.tailwindcss\.com/, r => r.abort());
await page.goto(base + "/french/");
const lessons = await page.evaluate(() => Salon.LESSONS.map(l => ({ slug: l.slug, href: l.href })));
const bank = {};
const seen = new Set(), out = { oral: [], lex: [] };
const looksFr = s => /[àâçéèêëîïôûùüÿœ]/i.test(s) || /^(le|la|les|l'|un|une|des|du|se|s'|au|aux|en)\b/i.test(s) || /(er|ir|re|oir)$/i.test(s.split(/\s/)[0]);
const strip = s => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

for (const l of lessons) {
  const url = l.href.split("#")[0];
  if (seen.has(url)) continue; seen.add(url);
  await page.goto(base + url, { waitUntil: "load" });
  const data = await page.evaluate(() => {
    if (window.Kit && window.Kit._defs) {
      const oral = [], lex = [];
      for (const [id, d] of Object.entries(window.Kit._defs)) {
        if (d.type === "speak") (d.items || []).forEach((it, i) => oral.push({ p: it.p, m: it.m, t: it.t || "", en: it.en || "", key: id + ":" + i }));
        if (d.type === "flash") (d.cards || []).forEach(c => lex.push({ fr: c.f, def: c.b, ex: c.x || "", g: d.title || "" }));
        if (d.type === "match") (d.pairs || []).forEach(p => lex.push({ fr: p[0], def: p[1], ex: p[2] || "", g: d.title || "", match: 1 }));
      }
      return { oral: oral.map(o => ({ ...o, pl: window.Salon.isEn(o.p) ? "en" : "" })), lex: lex.concat((window.SALON_EXTRA || {}).lex || []) };
    }
    return window.SALON_DATA || { oral: [], lex: [] };
  });
  const slug = l.slug;
  // checkpoint questions: up to 48 per lesson, spread over its sets. Same keys as the lesson, so a mistake lands on the same card.
  const pools = await page.evaluate(() => {
    if (!window.Kit || !window.Kit._defs) return [];
    return Object.values(window.Kit._defs).filter(d => d.type === "choice" || d.type === "fill").map(d => d.items.map(it => {
      if (it.audio || !it.q) return null;
      const a = [].concat(it.a);
      if (d.type === "choice") { const o = it.o || d.o; return o && o.length <= 6 ? { k: it._k, q: it.q, o, a: a[0], n: it.n || "" } : null; }
      return (it.q.match(/_{3,}/g) || []).length === 1 && a[0].length <= 28 ? { k: it._k, q: it.q, a, n: it.n || "" } : null;
    }).filter(Boolean)).filter(p => p.length);
  });
  const pick = [];
  for (let i = 0; pick.length < 48 && pools.some(p => p.length > i); i++) for (const p of pools) if (p.length > i && pick.length < 48) pick.push(p[Math.floor(i * p.length / Math.max(1, Math.min(p.length, 12))) % p.length] || p[i]);
  bank[slug] = [...new Map(pick.map(x => [x.k, x])).values()];
  (data.oral || []).forEach(o => out.oral.push({ l: slug, p: strip(o.p), m: strip(o.m), t: strip(o.t), en: strip(o.en), pl: o.pl || "", key: o.key || "" }));
  (data.lex || []).forEach(x => {
    let fr = strip(x.fr), def = strip(x.def), en = strip(x.en);
    // some matching games put the English on the left: keep French as the headword
    if (x.match && looksFr(def) && !looksFr(fr)) { en = fr; fr = def; def = ""; }
    out.lex.push({ l: slug, fr, en, def, ex: strip(x.ex), g: strip(x.g), m: x.match ? 1 : 0 });
  });
  if (!bank[slug].length && (data.lex || []).length > 8) {
    // pages without the kit: French word → meaning, with three distractors from the same lesson
    const lx = data.lex.filter(x => strip(x.fr) && strip(x.en || x.def)).slice(0, 48), m = x => strip(x.en || x.def);
    bank[slug] = lx.map((x, i) => ({ k: "etape:" + strip(x.fr), q: "« " + strip(x.fr) + " » =", a: m(x), o: [...new Set([m(x), m(lx[(i + 5) % lx.length]), m(lx[(i + 11) % lx.length]), m(lx[(i + 17) % lx.length])])], n: strip(x.ex) }));
  }
  console.log(`${slug.padEnd(34)} bank ${String(bank[slug].length).padStart(2)}  oral ${String((data.oral || []).length).padStart(3)}  lex ${String((data.lex || []).length).padStart(3)}`);
}
await browser.close(); server.close();

// drop exact duplicates
const uniq = (arr, k) => { const s = new Set(); return arr.filter(x => { const v = k(x); if (s.has(v)) return false; s.add(v); return true; }); };
out.oral = uniq(out.oral, x => x.l + "|" + x.m);
out.lex = uniq(out.lex, x => x.l + "|" + x.fr + "|" + x.def);
const js = "/* Generated by french/tools/extract-content.mjs from the lesson pages. Do not edit by hand. */\n" +
  "window.SALON_CONTENT=" + JSON.stringify({ built: new Date().toISOString().slice(0, 10), oral: out.oral, lex: out.lex }) + ";\n";
fs.writeFileSync(path.join(ROOT, "french/assets/content.js"), js);
fs.writeFileSync(path.join(ROOT, "french/assets/bank.js"), "/* Generated by french/tools/extract-content.mjs: questions for the checkpoints (/french/etape/). Do not edit by hand. */\nwindow.SALON_BANK=" + JSON.stringify(bank) + ";\n");
console.log(`\n${out.oral.length} speaking prompts, ${out.lex.length} lexicon entries → french/assets/content.js (${(js.length / 1024).toFixed(0)} KB)`);
