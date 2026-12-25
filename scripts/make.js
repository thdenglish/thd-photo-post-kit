// npm run post -- <name> [--video]  →  out/<name>/01.png …, caption.txt and, with --video, video.mp4
// --colors=black tries another set from themes.json without changing brand.json.
// <name> is a folder: posts/<name> (or examples/<name>) with post.json and the photos next to it.
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');

const root = path.join(__dirname, '..');
const stop = (t) => { console.error(`\n${t}\n`); process.exit(1); };
const args = process.argv.slice(2), video = args.includes('--video'), name = args.find((a) => !a.startsWith('--')) ?? '';
if (!/^[\w-]+$/.test(name)) stop('Give the folder name: npm run post -- my-job  (letters, digits, - and _)');
const mine = path.join(root, 'posts', name), sample = path.join(root, 'examples', name);
const dir = fs.existsSync(path.join(mine, 'post.json')) ? mine : fs.existsSync(path.join(sample, 'post.json')) ? sample : stop(`No posts/${name}/post.json`);
const read = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return stop(`${path.relative(root, file)}: ${e.message}`); } };

const own = path.join(root, 'brand.json');
// No brand.json is fine: the post comes out without a name and a phone
const brand = dir !== mine ? read(path.join(root, 'brand.example.json')) : fs.existsSync(own) ? read(own) : {}, post = read(path.join(dir, 'post.json'));
if (dir === mine && /\(000\)|Your Company/.test(`${brand.phone}${brand.name}`)) stop('brand.json still has the sample name or phone. Put the real ones, or leave them empty.');

// Colors: a name from themes.json, or your own background, text and accent
const themes = read(path.join(root, 'themes.json')), flag = args.find((a) => a.startsWith('--colors='));
const pick = flag ? flag.slice(9) : brand.colors ?? 'navy';
if (typeof pick === 'string' && !Object.hasOwn(themes, pick)) stop(`Colors "${pick}": use ${Object.keys(themes).join(', ')}, or your own background, text and accent.`);
brand.colors = typeof pick === 'string' ? themes[pick] : {...themes.navy, ...pick};
for (const [k, v] of Object.entries(brand.colors)) if (!/^#[0-9a-f]{6}$/i.test(v)) stop(`Colors: ${k} must look like #0F2440.`);
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const k of ['text', 'accent']) if (contrast(brand.colors[k], brand.colors.background) < 4.5) stop(`Colors: ${k} is hard to read on this background. Make one lighter or darker.`);

const NEED = {'before-after': ['before', 'after'], photo: ['photo'], photos: ['photos'], poster: ['lines'], dialog: ['lines'], text: ['title'], list: ['title', 'items'], number: ['big'], contact: []};
const slides = post.slides;
if (!Array.isArray(slides) || !slides.length) stop('post.json: no slides.');
if (slides.length > 20) stop('Instagram takes up to 20 slides.');
slides.forEach((s, i) => {
  const bad = (m) => stop(`Slide ${i + 1}: ${m}`);
  if (!NEED[s.type]) bad(`unknown type "${s.type}". Use: ${Object.keys(NEED).join(', ')}`);
  for (const k of NEED[s.type]) if (!s[k]) bad(`"${k}" is missing`);
  if (s.type === 'contact' && !brand.phone && !brand.url) bad('contact needs a phone or a url in brand.json. Add it, or leave this slide out');
  if (s.items && (!Array.isArray(s.items) || !s.items.length || s.items.length > 5)) bad('items: 1 to 5 lines');
  if (s.type === 'photos' && (!Array.isArray(s.photos) || s.photos.length < 2 || s.photos.length > 4)) bad('photos: 2 to 4 photos');
  if (s.type === 'poster' && (!Array.isArray(s.lines) || !s.lines.length || s.lines.length > 4)) bad('lines: 1 to 4 short lines');
  if (s.type === 'dialog' && (!Array.isArray(s.lines) || !s.lines.length || s.lines.length > 4 || s.lines.some((l) => !['customer', 'us'].includes(l.who) || !l.text))) bad('lines: 1 to 4, each with who ("customer" or "us") and text');
  if (s.layout && !['top', 'full', 'diagonal', 'circle'].includes(s.layout)) bad('layout: top, full, diagonal or circle');
  const photo = (p) => {
    if (typeof p === 'string') p = {file: p};
    const f = String(p.file ?? ''), full = path.resolve(dir, f);
    if (!full.startsWith(dir + path.sep) || !fs.existsSync(full)) bad(`no photo "${f}" in ${path.relative(root, dir)}`);
    if (!/\.(jpe?g|png|webp)$/i.test(f)) bad(`"${f}": convert it to JPG first (iPhone HEIC files do not open here)`);
    for (const b of p.cover ?? []) if (!['x', 'y', 'w', 'h'].every((q) => typeof b[q] === 'number' && b[q] >= 0 && b[q] <= 100)) bad('cover: x, y, w, h are percent of the photo, 0 to 100');
    return p;
  };
  for (const k of ['before', 'after', 'photo', 'background']) if (s[k]) s[k] = photo(s[k]);
  if (s.photos) s.photos = s.photos.map(photo);
});

const music = typeof post.music === 'string' ? {file: post.music} : post.music;
if (music) {
  const full = path.resolve(dir, String(music.file ?? ''));
  if (!full.startsWith(dir + path.sep) || !fs.existsSync(full)) stop(`Music: no file "${music.file}" in ${path.relative(root, dir)}`);
}

const out = path.join(root, 'out', name), props = path.join(out, 'props.json');
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(out, {recursive: true});
fs.writeFileSync(props, JSON.stringify({brand, slides, music, sounds: post.sounds === true}));
// Remotion downloads its own browser. BROWSER=/path/to/chrome-headless-shell uses yours; Claude cloud sessions already have one.
const pw = '/opt/pw-browsers', found = fs.existsSync(pw) && fs.readdirSync(pw).find((d) => d.startsWith('chromium_headless_shell-'));
const browser = process.env.BROWSER || (found ? path.join(pw, found, 'chrome-headless-shell-linux64/chrome-headless-shell') : '');
const run = (...a) => {
  const r = spawnSync(process.execPath, [path.join(root, 'node_modules/@remotion/cli/remotion-cli.js'), 'render', 'src/index.tsx', ...a, `--props=${props}`, `--public-dir=${dir}`, '--log=error', '--bundle-cache=false', ...(browser && fs.existsSync(browser) ? [`--browser-executable=${browser}`] : [])], {cwd: root, stdio: ['ignore', 'ignore', 'inherit']});
  if (r.status !== 0) stop('Did not work. The reason is above. If it is about the browser: BROWSER=/path/to/chrome-headless-shell npm run post -- ' + name);
};
if (!fs.existsSync(path.join(root, 'node_modules/@remotion/cli'))) stop('Run npm ci --omit=dev first.');
run('Slides', out, '--sequence', '--image-format=png', '--image-sequence-pattern=s-[frame].[ext]');
for (const f of fs.readdirSync(out)) { const m = f.match(/^s-(\d+)\.png$/); if (m) fs.renameSync(path.join(out, f), path.join(out, `${String(+m[1] + 1).padStart(2, '0')}.png`)); }
if (video) run('Video', path.join(out, 'video.mp4'), ...(music || post.sounds === true ? [] : ['--muted']), '--crf=20');
fs.rmSync(props);
if (post.caption) fs.writeFileSync(path.join(out, 'caption.txt'), post.caption + '\n');
console.log(`Done: ${path.relative(root, out)} (${slides.length} slide${slides.length > 1 ? 's' : ''}${video ? ' and video.mp4' : ''}). Look at every picture before you post.`);
