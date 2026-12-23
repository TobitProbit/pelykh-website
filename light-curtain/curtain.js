// The light curtain, drawn: 20 tubes with 28 lights each, minus the one that died.
// An act is a function (x, y, t, s) => [r, g, b]. x and y are measured from the middle of the
// curtain in units of half its height (y up), and s.w is half its width in the same units,
// so round things stay round on any screen.
const COLS = 20, ROWS = 28;
const BLACK = [0, 0, 0], WHITE = [255, 250, 240];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const mod = (a, n) => ((a % n) + n) % n;
const hash = n => mod(Math.sin(n * 127.1 + 311.7) * 43758.5453, 1);
const pointer = { x: 0, y: 0, at: -1e9 };
addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now(); }, { passive: true });

/* ---------------- the acts ---------------- */
function pacman(x, y, t, s) {
  const r = Math.min(.8, s.w * .42), gap = r * 1.05, run = 2 * s.w + 6 * r;
  const px = -s.w - r + mod(t * .75 + s.w + r, run);
  if (Math.abs(y) > .95) return [20, 40, 255];
  const d = Math.hypot(x - px, y);
  if (d < r) {
    const mouth = .75 * Math.abs(Math.sin(t * 5));
    return Math.abs(Math.atan2(y, x - px)) < mouth ? BLACK : [255, 205, 0];
  }
  const gx = px - 2.5 * r, u = (x - gx) / r, v = y / r;
  if (Math.abs(u) < .85 && v < .95 && v > -.9) {
    const head = v < .1 || Math.hypot(u / .85, (v - .1) / .85) < 1;
    const skirt = v > -.68 + .2 * Math.sin(u * 9 + t * 6);
    if (head && skirt) {
      if (Math.abs(Math.abs(u - .1) - .36) < .2 && Math.abs(v - .25) < .24) return u > .1 === (u - .1) > .36 ? [40, 60, 255] : WHITE;
      return [255, 25, 45];
    }
  }
  const dot = mod(x + gap / 2, gap) - gap / 2;
  return x > px && Math.abs(dot) < s.dx * .5 && Math.abs(y) < .1 ? [255, 190, 130] : BLACK;
}

function eyes(x, y, t, s) {
  const rx = Math.min(.95, s.w * .42), ry = .92, cx = Math.min(s.w * .5, 1.35);
  const ex = x < 0 ? -cx : cx;
  const blink = mod(t, 4.2), lid = blink < .3 ? Math.abs(blink - .15) / .15 : 1;
  const u = (x - ex) / rx, v = y / ry;
  if (Math.hypot(u, v) > 1 || Math.abs(v) > lid) return BLACK;
  let lx = Math.sin(t * .9) * .42, ly = Math.sin(t * .57) * .25;
  if (performance.now() - pointer.at < 4000) {
    const b = s.box(), k = b.height / 2;
    const ax = (pointer.x - b.left - b.width / 2) / k - ex, ay = -(pointer.y - b.top - b.height / 2) / k;
    const n = Math.max(1, Math.hypot(ax, ay));
    lx = ax / n * .45; ly = ay / n * .4;
  }
  const d = Math.hypot((u - lx) * rx, (v - ly) * ry) / Math.min(rx, ry);
  return d < .22 ? BLACK : d < .5 ? [30, 220, 70] : WHITE;
}

const candy = (x, y, t) => mod(x * .55 + y * .75 - t * .35, 1) < .5 ? [255, 20, 30] : WHITE;

function snow(x, y, t, s) {
  const c = Math.round((x + s.w) / s.dx), row = (1 - y) / 2 * ROWS;
  let v = 0;
  for (let k = 0; k < 5; k++) {
    const id = c * 7 + k * 31, speed = 5 + 11 * hash(id);
    const at = mod(hash(id + .5) * 60 + t * speed + 3 * Math.sin(t * .7 + c * .5), ROWS * (1.3 + hash(id + 3)));
    v = Math.max(v, 1 - Math.abs(row - at) / 1.4);
  }
  const drift = y < -.8 + .08 * Math.sin(x * 2 + 1) ? 1 : 0;
  v = Math.max(v, drift, 0);
  return [255 * v, 255 * v, 20 + 235 * v];
}

const across = (...bands) => (u, v) => bands[Math.min(bands.length - 1, Math.floor((u + 1) / 2 * bands.length))];
const down = (...bands) => (u, v) => bands[Math.min(bands.length - 1, Math.floor((1 - v) / 2 * bands.length))];
const RED = [225, 0, 25], BLUE = [0, 45, 190], GREEN = [0, 150, 60], GOLD = [255, 200, 0];
const FLAGS = [
  (u, v, x) => (Math.abs(x) < .2 && Math.abs(v) < .62) || (Math.abs(x) < .62 && Math.abs(v) < .2) ? WHITE : RED,
  across(BLUE, WHITE, RED),
  across(GREEN, WHITE, RED),
  down([25, 20, 25], RED, GOLD),
  (u, v) => u < -.2 && v > -.08 ? (Math.round((u + 1) * 10) + Math.round((v + 1) * 5)) % 2 ? BLUE : WHITE : Math.floor((1 - v) / 2 * 7) % 2 ? WHITE : RED,
  (u, v) => {
    if (Math.abs(u) < .1 || Math.abs(v) < .16) return RED;
    if (Math.abs(u) < .19 || Math.abs(v) < .3) return WHITE;
    const d = Math.abs(Math.abs(u) - Math.abs(v));
    return d < .08 ? RED : d < .22 ? WHITE : BLUE;
  },
  down([0, 90, 215], GOLD),
  down(WHITE, RED)
];
function flags(x, y, t, s) {
  const wave = .05 * Math.sin(x * 2 - t * 3), k = mod(t / 2.4, FLAGS.length);
  const c = FLAGS[Math.floor(k)](x / (s.w + s.dx / 2), Math.max(-1, Math.min(1, y + wave)), x);
  const shade = .8 + .2 * Math.sin(x * 2 - t * 3 + 1);
  return c.map(q => q * shade);
}

const FONT = { H: ['101', '101', '111', '101', '101'], E: ['111', '100', '110', '100', '111'], L: ['100', '100', '100', '100', '111'], O: ['111', '101', '101', '101', '111'] };
const HELLO = [...'HELLO'].flatMap(ch => [0, 1, 2].map(i => FONT[ch].map(r => r[i] === '1')).concat([[]]));
function whiteTest(x, y, t, s) {
  const c = Math.round((x + s.w) / s.dx), row = Math.floor((1 - y) / 2 * ROWS) - 2;
  const letters = mod(t, 7) > 1.8 && row >= 0 && HELLO[c]?.[Math.floor(row / 5)];
  return letters ? [0, 235, 70] : [150, 148, 142];
}

const rainbow = (x, y, t) => [0, 2.1, 4.2].map(p => 128 + 127 * Math.sin(x * .9 + y * .8 - t * 1.6 + p));

/* ---------------- drawing ---------------- */
function curtain(canvas, paint) {
  const cx = canvas.getContext('2d');
  const small = document.createElement('canvas');
  small.width = COLS; small.height = ROWS;
  const sx = small.getContext('2d'), img = sx.createImageData(COLS, ROWS);
  let W = 0, H = 0, x0, dx, y0, dy, s, seen = false, last = 0, clock = 0, raf = 0;

  function fit() {
    const b = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (!b.width || !b.height) return;
    W = b.width; H = b.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dx = Math.min(W * .9, 1250) / (COLS - 1);
    x0 = (W - dx * (COLS - 1)) / 2;
    y0 = H * .09;
    dy = H * .86 / ROWS;
    const half = dy * ROWS / 2;
    s = {
      w: dx * (COLS - 1) / 2 / half, dx: dx / half,
      box: () => { const r = canvas.getBoundingClientRect(); return { left: r.left + x0, top: r.top + y0, width: dx * (COLS - 1), height: half * 2 }; }
    };
    draw();
  }

  function draw() {
    if (!s) return;
    cx.clearRect(0, 0, W, H);
    // the fence: one wire and the tubes hanging from it
    cx.strokeStyle = 'rgba(255,246,224,.35)'; cx.lineWidth = 1.5;
    cx.beginPath(); cx.moveTo(0, y0 - 6); cx.lineTo(W, y0 - 6); cx.stroke();
    const tube = Math.max(5, Math.min(dx * .3, 13));
    cx.lineCap = 'round'; cx.lineWidth = tube; cx.strokeStyle = 'rgba(200,205,240,.13)';
    cx.beginPath();
    for (let c = 0; c < COLS; c++) { cx.moveTo(x0 + c * dx, y0 - 4); cx.lineTo(x0 + c * dx, y0 + dy * ROWS); }
    cx.stroke();

    const lit = [];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const i = (r * COLS + c) * 4;
      const p = paint((c - (COLS - 1) / 2) * s.dx, 1 - (r + .5) * 2 / ROWS, clock, s, c, r) || BLACK;
      img.data[i] = p[0]; img.data[i + 1] = p[1]; img.data[i + 2] = p[2]; img.data[i + 3] = Math.max(p[0], p[1], p[2]);
      if (p[0] + p[1] + p[2] > 24) lit.push(c, r, p);
    }
    sx.putImageData(img, 0, 0);
    // light spilling into the night, then the lights themselves
    cx.globalCompositeOperation = 'lighter';
    cx.globalAlpha = .3; cx.imageSmoothingQuality = 'high';
    cx.drawImage(small, x0 - dx / 2, y0, dx * COLS, dy * ROWS);
    cx.globalAlpha = 1;
    for (let i = 0; i < lit.length; i += 3) {
      const x = x0 + lit[i] * dx, y = y0 + (lit[i + 1] + .5) * dy, [r, g, b] = lit[i + 2];
      cx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},.5)`;
      cx.fillRect(x - tube / 2, y - dy / 2, tube, dy);
      cx.fillStyle = `rgb(${Math.min(255, r + 40) | 0},${Math.min(255, g + 40) | 0},${Math.min(255, b + 40) | 0})`;
      cx.beginPath(); cx.arc(x, y, Math.min(tube * .3, dy * .34), 0, 7); cx.fill();
    }
    cx.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 30) return;
    clock += Math.min(.1, (now - last) / 1000); last = now;
    api.tick?.(clock); draw();
  }
  function run() {
    const go = seen && api.playing && !document.hidden;
    if (go && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  const api = {
    playing: !still.matches, draw,
    get clock() { return clock; }, set clock(v) { clock = v; },
    play(on) { api.playing = on; run(); draw(); }
  };
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run(); }).observe(canvas);
  document.addEventListener('visibilitychange', run);
  return api;
}

const missing = (c, r) => c === COLS - 1 && r === ROWS - 1;

/* ---------------- the show ---------------- */
{
  // name, act, seconds on stage, and the moment that looks best standing still
  const ACTS = [
    ['Pac-Man', pacman, 11, 1], ['Watching eyes', eyes, 9, 1.2], ['Candy cane', candy, 6, 0],
    ['Snowstorm', snow, 8, 5], ['Eight flags', flags, 19.2, .6], ['Plain white test', whiteTest, 7, 3]
  ];
  let now = 0, chosen = false;
  const show = curtain(document.getElementById('curtain'), (x, y, t, s, c, r) => missing(c, r) ? BLACK : ACTS[now][1](x, y, t, s));
  const box = document.getElementById('acts');
  const pill = (text, click) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pill'; b.textContent = text; b.onclick = click;
    box.append(b); return b;
  };
  const buttons = ACTS.map(([name], i) => pill(name, () => { chosen = true; go(i); }));
  const stop = pill('', () => { show.play(!show.playing); label(); });
  const label = () => { stop.textContent = show.playing ? 'Stop the show' : 'Start the show'; };
  function go(i) {
    now = i; show.clock = show.playing ? 0 : ACTS[i][3];
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    show.draw();
  }
  show.tick = t => { if (!chosen && t > ACTS[now][2]) go((now + 1) % ACTS.length); };
  go(0); label();
}

/* ---------------- the villain ---------------- */
{
  // The right half is one chain. It starts at the bottom of the last tube and snakes up and down.
  const HALF = COLS / 2, button = document.getElementById('cut'), canvas = document.getElementById('fault');
  const place = (c, r) => { const k = COLS - 1 - c; return k * ROWS + (k % 2 ? r : ROWS - 1 - r); };
  let cut = false, at = 0;
  const half = curtain(canvas, (x, y, t, s, c, r) => {
    if (c < HALF) return rainbow(x, y, t);
    if (missing(c, r)) return cut ? BLACK : [255 * (.6 + .4 * Math.sin(t * 6)), 0, 20];
    const reach = !half || half.playing ? (t - at) * 190 : Infinity;
    return cut && place(c, r) < reach ? rainbow(x, y, t) : BLACK;
  });
  button.onclick = () => {
    cut = !cut; at = half.clock;
    button.textContent = cut ? 'Put it back' : 'Cut off LED number 1';
    canvas.setAttribute('aria-label', cut ? 'The whole curtain lit, with one light missing in the bottom right corner.' : 'The curtain with its right half dark, because the first light in the chain is dead.');
    half.draw();
  };
}

/* ---------------- the rest ---------------- */
document.querySelectorAll('.marquee span').forEach(el => { el.textContent = '20 tubes ★ 559 lights ★ eight flags ★ five minutes ★ one casualty ★ '.repeat(2); });
// Silent films play while they are in view, unless the visitor paused them.
if (!still.matches) for (const film of document.querySelectorAll('video[data-film]')) {
  let paused = false, seen = false;
  film.addEventListener('pause', () => { paused = seen; });
  film.addEventListener('play', () => { paused = false; });
  new IntersectionObserver(e => {
    seen = e[e.length - 1].isIntersecting;
    if (!seen) film.pause(); else if (!paused) film.play().catch(() => {});
  }, { threshold: .4 }).observe(film);
}
