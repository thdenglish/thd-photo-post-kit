// npm run post -- <name> [--video]  →  out/<name>/01.png …, caption.txt and, with --video, video.mp4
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
if (dir === mine && !fs.existsSync(own)) stop('No brand.json. Copy brand.example.json to brand.json and put your company and phone there.');
const brand = read(dir === mine ? own : path.join(root, 'brand.example.json')), post = read(path.join(dir, 'post.json'));
if (!brand.name) stop('brand.json: name is empty.');
if (dir === mine && /\(000\)|Your Company/.test(`${brand.phone}${brand.name}`)) stop('brand.json still has the sample name or phone.');

const NEED = {'before-after': ['before', 'after'], photo: ['photo'], photos: ['photos'], poster: ['lines'], dialog: ['lines'], text: ['title'], list: ['title', 'items'], number: ['big'], contact: []};
const slides = post.slides;
if (!Array.isArray(slides) || !slides.length) stop('post.json: no slides.');
if (slides.length > 20) stop('Instagram takes up to 20 slides.');
slides.forEach((s, i) => {
  const bad = (m) => stop(`Slide ${i + 1}: ${m}`);
  if (!NEED[s.type]) bad(`unknown type "${s.type}". Use: ${Object.keys(NEED).join(', ')}`);
  for (const k of NEED[s.type]) if (!s[k]) bad(`"${k}" is missing`);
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
  if (r.status !== 0) stop('Did not work. The reason is above.');
};
if (!fs.existsSync(path.join(root, 'node_modules/@remotion/cli'))) stop('Run npm ci --omit=dev first.');
run('Slides', out, '--sequence', '--image-format=png', '--image-sequence-pattern=s-[frame].[ext]');
for (const f of fs.readdirSync(out)) { const m = f.match(/^s-(\d+)\.png$/); if (m) fs.renameSync(path.join(out, f), path.join(out, `${String(+m[1] + 1).padStart(2, '0')}.png`)); }
if (video) run('Video', path.join(out, 'video.mp4'), ...(music || post.sounds === true ? [] : ['--muted']), '--crf=20');
fs.rmSync(props);
if (post.caption) fs.writeFileSync(path.join(out, 'caption.txt'), post.caption + '\n');
console.log(`Done: ${path.relative(root, out)} (${slides.length} slide${slides.length > 1 ? 's' : ''}${video ? ' and video.mp4' : ''}). Look at every picture before you post.`);
