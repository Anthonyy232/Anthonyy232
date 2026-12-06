// node readme/build.cjs <profile checkout> : the hero and one card per project, light and dark, into .github/readme/.
// Every card has the same layout: copy on the left, the project's own stage on the right, and one focused view of the
// product on that stage, drawn from the project's own captures at their native resolution (shrunk, never enlarged).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const repo = process.argv[2];
if (!repo) throw new Error('usage: node readme/build.cjs <path to a checkout of main>');
const out = path.join(repo, '.github/readme');
if (!fs.existsSync(out)) throw new Error(`${out} not found: pass the path of a checkout of main`);
const root = path.join(__dirname, '..');
const input = f => path.join(__dirname, 'inputs', f);
const text = f => fs.readFileSync(input(f), 'utf8').replace(/\r/g, '').replace(/\n$/, '');
const dataUri = (f, type) => `data:${type};base64,${fs.readFileSync(f).toString('base64')}`;
const svg = f => fs.readFileSync(input(f), 'utf8').replace(/<title[^>]*>.*?<\/title>/s, '').replace(/<svg([^>]*?) width="\d+" height="\d+"/, '<svg$1');
const font = (style, file) => `@font-face { font-family: 'Instrument Serif'; font-style: ${style}; font-weight: 400;
  src: url(${dataUri(path.join(root, 'fonts', file), 'font/woff2')}) format('woff2'); }`;

// Output: 1280 CSS px wide at 1.6x (2048 px). Numbers below are CSS px unless they say otherwise.
const SCALE = 1.6;
const CARD_H = 560, STAGE_COL = 720, MARGIN = 28, CLEAR = 40;
const ROOM = { w: STAGE_COL - MARGIN - 2 * CLEAR, h: CARD_H - 2 * MARGIN - 2 * CLEAR }; // 612 x 424
const css = n => `${+n.toFixed(3)}px`;
const pngSize = f => { const b = fs.readFileSync(input(f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

// Region [x, y, w, h] (input pixels) of a screenshot as a rounded, shadowed object, shrunk by k (input px to output px,
// never above 1) so it fits `room`.
const shot = (file, [x, y, w, h], { radius = 12, room = ROOM, maxK = 1 } = {}) => {
  const k = Math.min(maxK, 1, room.w * SCALE / w, room.h * SCALE / h);
  const { w: iw, h: ih } = pngSize(file);
  return `<div class="shot" style="width: ${css(w * k / SCALE)}; height: ${css(h * k / SCALE)}; border-radius: ${radius}px">`
    + `<img src="${dataUri(input(file), 'image/png')}" style="left: ${css(-x * k / SCALE)}; top: ${css(-y * k / SCALE)}; width: ${css(iw * k / SCALE)}; height: ${css(ih * k / SCALE)}"></div>`;
};

// A whole phone `h` tall around a 1080x2400 screen, in the proportions Paperize's own images use.
const phone = (file, h) => {
  const bezel = h * 0.016, w = (h - 2 * bezel) * 0.45 + 2 * bezel;
  return `<div class="phone" style="width: ${css(w)}; height: ${css(h)}; padding: ${css(bezel)}; border-radius: ${css(h * 0.07)}">`
    + `<img src="${dataUri(input(file), 'image/png')}" style="border-radius: ${css(h * 0.07 - bezel)}"></div>`;
};

// ModernLrc's code windows, drawn as its own build draws them, with its inputs.
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const span = (cls, s) => `<span class="${cls}">${esc(s)}</span>`;
const keywords = new Set(['var', 'foreach', 'in', 'if', 'is', 'string', 'new']);
const cs = code => code.replace(/("""[\s\S]*?"""|\$?"(?:[^"\\\n]|\\.)*")|(\.?)\b([A-Za-z_]\w*)|([^"$A-Za-z_.]+|.)/g, (m, str, dot, word, other) =>
  str ? span('s', str)
    : word ? esc(dot) + (keywords.has(word) ? span('k', word) : !dot && /^[A-Z]/.test(word) ? span('t', word) : esc(word))
    : esc(other));
const lrc = t => t.split('\n').map(line => {
  const [, stamps, voice = '', rest] = line.match(/^((?:\[[^\]]*\])*)([MFD]:)?(.*)$/);
  return span('tag', stamps) + (voice && span('k', voice)) + rest.split(/(<[^>]*>)/).map((s, i) => i % 2 ? span('tag', s) : esc(s)).join('');
}).join('\n');
const code = dark => `<div class="code ${dark ? 'dark' : ''}">
  <figure class="win"><figcaption>song.lrc</figcaption><pre>${lrc(text('modernlrc-song.lrc.txt'))}</pre></figure>
  <div class="win prog"><figcaption>Program.cs</figcaption><pre>${cs(text('modernlrc-hero.cs.txt'))}</pre>
    <figure class="win out"><pre>${esc(text('modernlrc-hero.out.txt'))}</pre></figure></div>
</div>`;

// Each project's stage wash and accent are copied from its own README images (its `media` branch build).
const projects = [
  { id: 'nagi', name: 'Nagi', logo: () => svg('nagi-logo.svg'), accent: ['#26854d', '#63c488'],
    wash: ['#a9dfbd', '#1d4f31'],
    title: 'a <i>calm</i> home<br>for your music', line: 'A fast, private music player for your local library, with Navidrome and Jellyfin streaming.',
    tag: 'Windows 10 and 11',
    // The library page: header, every column and eight rows, at 1440x880 (1.25x).
    product: t => shot(`nagi-library-${t}.png`, [338, 52, 1026, 712]) },
  { id: 'hotaru', name: 'Hotaru', logo: dark => svg(`hotaru-logo-${dark ? 'dark' : 'light'}.svg`), accent: ['#cf6a12', '#ffbe7a'],
    wash: ['radial-gradient(60% 70% at 12% 0%, #FFDDAA 0%, transparent 75%), radial-gradient(45% 55% at 100% 8%, #F2A257 0%, transparent 70%), radial-gradient(40% 40% at 50% 100%, #EC9A4E 0%, transparent 75%), #F4CC99',
      'radial-gradient(60% 70% at 12% 0%, #7A4418 0%, transparent 75%), radial-gradient(45% 55% at 100% 8%, #5A3418 0%, transparent 70%), radial-gradient(40% 40% at 50% 100%, #8A521F 0%, transparent 75%), #2A1C14'],
    title: 'your library,<br>on a <i>giant</i> screen', line: 'A Jellyfin app. Browse your library in a window, then watch in an immersive cinema.',
    tag: 'Meta Quest 3 and 3S',
    // Home, captured on the headset at 2.25x: the featured episode with Resume, and Continue Watching.
    product: () => shot('hotaru-home.png', [0, 290, 2028, 1150], { radius: 16 }) },
  { id: 'koma', name: 'Koma', logo: () => svg('koma-logo.svg'), accent: ['#d93a24', '#ff8566'],
    wash: ['radial-gradient(60% 80% at 12% 8%, #ffc2b0 0%, transparent 70%), radial-gradient(55% 70% at 92% 20%, #f7856b 0%, transparent 70%), radial-gradient(70% 70% at 55% 115%, #e5432d 0%, transparent 65%), #ffd9cd',
      'radial-gradient(60% 80% at 15% 10%, #b2381f 0%, transparent 70%), radial-gradient(55% 70% at 90% 25%, #7a2414 0%, transparent 70%), radial-gradient(70% 70% at 60% 110%, #e5573c 0%, transparent 65%), #40150c'],
    title: 'your screen,<br><i>framed</i>', line: 'A screenshot tool. Press PrtSc, drag an area, mark it up, then copy or save it.',
    tag: 'Windows 10 and 11',
    // The frozen desktop around the selection: its size, the marks, and the toolbar.
    product: t => shot(`koma-marks-${t}.png`, [110, 76, 1380, 966]) },
  { id: 'paperize', name: 'Paperize', logo: () => svg('paperize-logo.svg'), tile: true, accent: ['#c2255c', '#ff8fb0'],
    wash: ['radial-gradient(58% 70% at 12% 8%, #ffe9ee, transparent 75%), radial-gradient(42% 42% at 82% 105%, #f2a0ba, transparent 75%), #ffd9e2',
      'radial-gradient(58% 70% at 12% 8%, #92264f, transparent 75%), radial-gradient(42% 42% at 82% 105%, #a01e4e, transparent 75%), #4a1029'],
    title: 'a fresh wallpaper,<br><i>right on time</i>', line: 'Changes your home and lock screen wallpaper on a schedule, from your own albums.',
    tag: 'Android 12 and newer',
    // Two whole phones: the wallpaper tab and the effects.
    product: t => `<div class="row">${phone(`paperize-home-${t}.png`, ROOM.h)}${phone(`paperize-effects-${t}.png`, ROOM.h)}</div>` },
  { id: 'hare', name: 'Hare', logo: () => svg('hare-logo.svg'), accent: ['#2563eb', '#8ab4ff'],
    wash: ['radial-gradient(60% 80% at 12% 8%, #9dc0ff 0%, transparent 70%), radial-gradient(55% 70% at 92% 20%, #5b93f8 0%, transparent 70%), radial-gradient(70% 70% at 55% 115%, #2f6df0 0%, transparent 65%), #c9dcff',
      'radial-gradient(60% 80% at 15% 10%, #2f5fd0 0%, transparent 70%), radial-gradient(55% 70% at 90% 25%, #1b3a8f 0%, transparent 70%), radial-gradient(70% 70% at 60% 110%, #4f86f7 0%, transparent 65%), #14224a'],
    title: 'any video,<br>at <i>your</i> speed', line: 'Speed control, keyboard shortcuts and two-tab sync for any video or audio on the web.',
    tag: 'Chrome, Edge and Firefox',
    // The toolbar popup, captured at 2x, at its real size.
    product: t => shot(`hare-popup-${t}.png`, [0, 0, 720, 732], { maxK: 0.8 }) },
  { id: 'modernlrc', name: 'ModernLrc', logo: () => svg('modernlrc-logo.svg'), accent: ['#c2410c', '#ff8a5c'],
    wash: ['radial-gradient(60% 80% at 12% 8%, #ffd2b8 0%, transparent 70%), radial-gradient(55% 70% at 92% 20%, #ff9a6e 0%, transparent 70%), radial-gradient(70% 70% at 55% 115%, #ee6337 0%, transparent 65%), #ffdcc8',
      'radial-gradient(60% 80% at 15% 10%, #b8431f 0%, transparent 70%), radial-gradient(55% 70% at 90% 25%, #7a2a14 0%, transparent 70%), radial-gradient(70% 70% at 60% 110%, #e5532d 0%, transparent 65%), #4a1c10'],
    title: 'every lyric,<br><i>on time</i>', line: 'A fast LRC lyrics parser and writer, with word timing, duet voices and diagnostics.',
    tag: '.NET 10 and newer',
    product: (t, dark) => code(dark) },
];

const base = (dark, accent) => `<!doctype html><meta charset="utf-8">
<style>
  ${font('normal', 'InstrumentSerif-Regular.woff2')}
  ${font('italic', 'InstrumentSerif-Italic.woff2')}
  :root { --bg: ${dark ? '#171614' : '#f5f3ee'}; --ink: ${dark ? '#edeae3' : '#1c1b18'}; --muted: ${dark ? '#a09b90' : '#615d55'}; --accent: ${accent}; }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: transparent; }
  body { width: 1280px; overflow: hidden; color: var(--ink); font-family: system-ui, 'Segoe UI', sans-serif; }
  .card { position: relative; width: 1280px; overflow: hidden; border-radius: 28px; background: var(--bg); }
  .serif { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; letter-spacing: -0.01em; }
  .serif i { color: var(--accent); }
  .mono { font: 500 15px ui-monospace, 'Cascadia Code', monospace; color: var(--muted); }
  .logo svg { display: block; width: 100%; height: 100%; }
  .tile { border-radius: 22%; overflow: hidden; }
</style>`;

const hero = dark => `${base(dark, 'var(--muted)')}<style>
  .card { padding: 56px 0 64px; text-align: center; }
  .hello { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
  h1 { margin: 22px 0 0; font-size: 116px; line-height: 0.98; }
  p { margin: 24px auto 0; max-width: 560px; text-wrap: balance; font-size: 20px; line-height: 1.45; color: var(--muted); }
  .marks { display: flex; justify-content: center; gap: 36px; margin-top: 44px; }
  .marks .logo { width: 44px; height: 44px; }
</style>
<div class="card">
  <div class="hello">Hi there!</div>
  <h1 class="serif">I'm <i>Anthony</i>.</h1>
  <p>I make apps for Windows, Android, the browser and Meta Quest, and a lyrics library for .NET.</p>
  <div class="marks">${projects.map(p => `<div class="logo${p.tile ? ' tile' : ''}">${p.logo(dark)}</div>`).join('')}</div>
</div>`;

const card = (dark, p) => {
  const t = dark ? 'dark' : 'light';
  return `${base(dark, p.accent[dark ? 1 : 0])}<style>
  .card { height: ${CARD_H}px; display: grid; grid-template-columns: 1fr ${STAGE_COL}px; }
  .copy { padding: 0 56px 0 72px; display: flex; flex-direction: column; justify-content: center; }
  .brand { display: flex; align-items: center; gap: 10px; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
  .brand .logo { width: 30px; height: 30px; }
  h2 { margin: 26px 0 0; font-size: 64px; line-height: 1.02; }
  p { margin: 20px 0 0; font-size: 19px; line-height: 1.5; color: var(--muted); text-wrap: pretty; }
  .platform { margin-top: 18px; }
  .stage { margin: ${MARGIN}px ${MARGIN}px ${MARGIN}px 0; border-radius: 20px; overflow: hidden; display: grid; place-items: center; background: ${p.wash[dark ? 1 : 0]}; }
  .product { display: flex; }
  .shot { position: relative; overflow: hidden; box-shadow: 0 30px 70px -24px #0009, 0 0 0 1px #0000001a; }
  .shot img { position: absolute; max-width: none; }
  .row { display: flex; gap: 40px; }
  .phone { background: #0d0709; box-shadow: 0 24px 56px -16px #0008; }
  .phone img { display: block; width: 100%; height: 100%; }
  .code { --paper: #fffefb; --term: #1c1b18; --muted: #615d55; --k: #c2410c; --t: #0f6b5c; --s: #7a5a12; display: flex; flex-direction: column; gap: 20px; color: #1c1b18; }
  .code.dark { --paper: #211f1c; --term: #0e0d0c; --muted: #a09b90; --k: #ff8a5c; --t: #8cc4b8; --s: #d9c08a; color: #edeae3; }
  .win { margin: 0; border-radius: 12px; background: var(--paper); box-shadow: 0 24px 60px -24px #0008, 0 0 0 1px #0000001a; }
  .win figcaption { padding: 12px 18px 0; font: 500 12px 'Cascadia Code', monospace; color: var(--muted); }
  .win pre { margin: 0; padding: 8px 18px 14px; font: 13px/1.5 'Cascadia Code', monospace; font-variant-ligatures: none; }
  .prog { margin-left: 24px; }
  .win.out { margin: 0 12px 12px; background: var(--term); color: #edeae3; box-shadow: none; }
  .win.out pre { padding: 12px 16px; }
  .k { color: var(--k); } .t { color: var(--t); } .s { color: var(--s); } .tag { color: var(--muted); }
</style>
<div class="card">
  <div class="copy">
    <div class="brand"><div class="logo${p.tile ? ' tile' : ''}">${p.logo(dark)}</div>${p.name}</div>
    <h2 class="serif">${p.title}</h2>
    <p>${p.line}</p>
    <div class="mono platform">${p.tag}</div>
  </div>
  <div class="stage"><div class="product">${p.product(t, dark)}</div></div>
</div>`;
};

// The shared rules: stage 28 from the card on every side it faces, product whole with at least 40 clear, copy not clipped.
const checkLayout = async (page, name) => {
  const r = await page.evaluate(() => {
    const box = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom }; };
    const copy = document.querySelector('.copy');
    return { card: box('.card'), stage: box('.stage'), product: box('.product'), overflow: copy && copy.scrollHeight > copy.clientHeight + 1,
      h2lines: copy && Math.round(copy.querySelector('h2').getBoundingClientRect().height / 65.28),
      plines: copy && Math.round(copy.querySelector('p').getBoundingClientRect().height / 28.5) };
  });
  if (!r.stage) return;
  for (const s of ['top', 'right', 'bottom']) if (Math.abs(Math.abs(r.card[s] - r.stage[s]) - 28) > 0.5) throw new Error(`${name}: stage ${s} margin is not 28`);
  const gaps = ['left', 'top', 'right', 'bottom'].map(s => Math.abs(r.product[s] - r.stage[s]));
  if (Math.min(...gaps) < 39.5) throw new Error(`${name}: product ${gaps.map(Math.round)} from its stage, needs 40`);
  if (r.overflow) throw new Error(`${name}: copy overflows the card`);
  // Same copy height on every card, so the cards line up when stacked.
  if (r.h2lines !== 2) throw new Error(`${name}: headline is ${r.h2lines} lines, not 2`);
  if (r.plines !== 2) throw new Error(`${name}: line is ${r.plines} lines, not 2`);
};

(async () => {
  const browser = await chromium.launch({ args: ['--num-raster-threads=1'] });
  const shoot = async (name, html, height) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: height ?? 2000 }, deviceScaleFactor: SCALE });
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.evaluate(() => document.fonts.check("54px 'Instrument Serif'") && document.fonts.check("italic 54px 'Instrument Serif'"))))
      throw new Error(`Instrument Serif not loaded for ${name}`);
    if (!height) {
      // A multiple of 5 CSS px (8 device px at 1.6x), so the card's bottom edge doesn't land between device pixels.
      const h = await page.evaluate(() => { const c = document.querySelector('.card'); const h = Math.ceil(c.getBoundingClientRect().height / 5) * 5; c.style.height = `${h}px`; return h; });
      await page.setViewportSize({ width: 1280, height: h });
    }
    await checkLayout(page, name);
    await page.screenshot({ path: path.join(out, `${name}.png`), omitBackground: true });
    await page.close();
    console.log(`${name}.png`);
  };
  for (const dark of [false, true]) {
    const t = dark ? 'dark' : 'light';
    await shoot(`hero-${t}`, hero(dark));
    for (const p of projects) await shoot(`${p.id}-${t}`, card(dark, p), CARD_H);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
