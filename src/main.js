// The Company of the Oak, milestone 1: the board on screen. Drawing, input, animation and screens.
import * as Bd from './board.js';
import * as Bt from './battle.js';
import { sfx, unlock, music, sting, pauseMusic, setFx, setMusicOn, setVoiceOn, speak, hush, ambience } from './sfx.js';
import * as Save from './save.js';
import * as C from './campaign.js';
import * as VT from './vault.js';

const { SIZE, KIND_NAMES, COLOURS, BLADE, WITHER, TIDE, LANTERN } = Bd;
const LIBRARY_URL = 'https://gunderse.github.io/wellon-library/';
const CALM = 'music/hearth.mp3', BATTLE = 'music/survival.mp3';
// Eric's own score. Ouldeon's theme under his tale, a hero's theme in that hero's own scenes and when
// picked at the camp (never over battle music), the horns for a chapter won. Boss and horns are drafts.
const OULDEON = 'music/ouldeon.mp3', BOSS = 'music/boss.mp3', HORNS = 'music/horns.mp3';
// Eric's picks, 27 Dec: "Triumphant Ravel-ry" takes turns with Survival in the early chapters, "It's Only a Game"
// carries chapters 6 to 9, "The Heist-This Means War" plays under heists and forgeries (never Pike's theme), and
// "Gideon Tries Again and Remembers" is the last stand against Dreid and Vile. Stings from The Battle of Wellon.
const BATTLE2 = 'music/battle2.mp3', LATEWAR = 'music/latewar.mp3', HEIST = 'music/heist.mp3', LASTSTAND = 'music/laststand.mp3';
const STING = { won: 'music/st-win.mp3', lost: 'music/st-lose.mp3', boss: 'music/st-boss.mp3' };
// Heists take turns between The Fox's theme and The Heist; forgeries between Pike's theme and The Heist
// (Eric, 27 Dec). Each list plays its tracks one after another, starting from a different one each battle.
const HEIST_LIST = () => [THEME.fox, HEIST], FORGERY_LIST = () => [THEME.pike, HEIST];
const hashOf = (b) => { let h = 0; for (const ch of String((b && (b.id || b.name)) || '')) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
function battleTrack(b, Bx) {
  if (Bx.foes.some((f) => f.id === 'dreid' || f.id === 'vile')) return LASTSTAND;
  if (b.boss) return BOSS;
  if (Bx.goal || b.type === 'forgery') return FORGERY_LIST();
  if (Bx.heist || b.type === 'heist') return HEIST_LIST();
  if (C.CHAPTERS.indexOf(battleChapter(b)) >= 5) return LATEWAR;
  return (hashOf(b) & 1) ? BATTLE2 : BATTLE;
}
const THEME = { erwin: 'music/erwin.mp3', gideon: 'music/gideon.mp3', pike: 'music/pike.mp3', fox: 'music/fox.mp3', simonus: 'music/simonus.mp3', alance: 'music/alance.mp3', eryss: 'music/eryss.mp3' };
const $ = (id) => document.getElementById(id);
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const params = new URLSearchParams(location.search);

// ---------- gem art, drawn in code until the painted sheet arrives ----------
const LOOK = [
  { mid: '#d8432a', hi: '#ffc070', lo: '#6e1206', glow: '#ff8a3c' }, // Ember: forge coal
  { mid: '#4c9a38', hi: '#c4ec86', lo: '#173f12', glow: '#9be36a' }, // Oak: leaf in amber
  { mid: '#2b78c8', hi: '#a6dcff', lo: '#0c2f5e', glow: '#6cc0ff' }, // Tide: sea shell
  { mid: '#e0ad31', hi: '#fff3a8', lo: '#6e4a0a', glow: '#ffd75a' }, // Lantern: brass star
  { mid: '#8549bf', hi: '#dcb8ff', lo: '#33125a', glow: '#c08cff' }, // Shade: moth-wing velvet
  { mid: '#9aa4ae', hi: '#f6f8fa', lo: '#353b42', glow: '#e8eef4' }, // Blade: steel
  { mid: '#d3a01d', hi: '#fff0ae', lo: '#5c3e04', glow: '#ffe07a' }, // Crown: gold coin
  { mid: '#77736c', hi: '#b9b4aa', lo: '#34322e', glow: '#a39e94' }, // Wither: cracked ash
];
const spriteCache = new Map();
// Eric's painted gems (wellon-art-kit sheets/coo-01-gems.png). Until a picture has loaded, the gem is drawn in code.
const GEM_ART = Bd.KINDS.map((k) => { const im = new Image(); im.onload = () => spriteCache.clear(); im.src = `art/gem-${k}.webp`; return im; });
function gemSprite(t, px) {
  const key = t + ':' + px;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  const g = cv.getContext('2d'), im = GEM_ART[t];
  if (im && im.complete && im.naturalWidth) {
    // Fit the painting inside the square, a little in from the edges, with a soft shadow under it.
    const k = (px * 0.88) / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    g.imageSmoothingQuality = 'high';
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = px * 0.05; g.shadowOffsetY = px * 0.035;
    g.drawImage(im, (px - w) / 2, (px - h) / 2, w, h);
  } else drawGem(g, t, px);
  spriteCache.set(key, cv);
  return cv;
}

function drawGem(g, t, px) {
  const L = LOOK[t], s = px / 100;
  g.save();
  g.scale(s, s);
  g.translate(50, 50);
  const shape = () => {
    g.beginPath();
    if (t === 0) { // hexagon, rounded
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(Math.cos(a) * 40, Math.sin(a) * 40); }
      g.closePath();
    } else if (t === 1) { // leaf
      g.moveTo(0, -42); g.bezierCurveTo(34, -30, 36, 18, 0, 42); g.bezierCurveTo(-36, 18, -34, -30, 0, -42);
    } else if (t === 2) { // shell
      g.moveTo(-38, 8); g.bezierCurveTo(-40, -30, 40, -30, 38, 8); g.quadraticCurveTo(30, 30, 10, 36); g.lineTo(0, 30); g.lineTo(-10, 36); g.quadraticCurveTo(-30, 30, -38, 8);
    } else if (t === 3) { // six-point star
      for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 6, r = i % 2 ? 22 : 43; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath();
    } else if (t === 4) { // diamond
      g.moveTo(0, -44); g.lineTo(34, 0); g.lineTo(0, 44); g.lineTo(-34, 0); g.closePath();
    } else if (t === 7) { // a lump of ash
      const pts = [[-36, -6], [-30, -28], [-8, -38], [18, -34], [36, -14], [38, 12], [24, 34], [-4, 38], [-28, 30], [-40, 10]];
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    } else { // round: Blade's shield, Crown's coin
      g.arc(0, 0, 40, 0, Math.PI * 2);
    }
  };
  // Shadow
  g.save(); g.translate(2, 5); shape(); g.fillStyle = 'rgba(0,0,0,0.38)'; g.fill(); g.restore();
  // Body
  shape();
  const grad = g.createRadialGradient(-14, -18, 4, 0, 0, 52);
  grad.addColorStop(0, L.hi); grad.addColorStop(0.45, L.mid); grad.addColorStop(1, L.lo);
  g.fillStyle = grad; g.fill();
  g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = L.lo; g.stroke();
  g.save(); shape(); g.clip();
  // Detail
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2.2;
  if (t === 0) { // coal glow and facets
    const cg = g.createRadialGradient(0, 4, 2, 0, 4, 26); cg.addColorStop(0, 'rgba(255,236,140,0.95)'); cg.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = cg; g.fillRect(-40, -40, 80, 80);
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.moveTo(0, 0); g.lineTo(Math.cos(a) * 40, Math.sin(a) * 40); } g.stroke();
  } else if (t === 1) {
    g.strokeStyle = 'rgba(30,70,20,0.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -36); g.lineTo(0, 38);
    for (const y of [-16, 0, 16]) { g.moveTo(0, y + 6); g.lineTo(18, y - 6); g.moveTo(0, y + 6); g.lineTo(-18, y - 6); }
    g.stroke();
    const amber = g.createLinearGradient(0, -40, 0, 40); amber.addColorStop(0, 'rgba(255,220,120,0.25)'); amber.addColorStop(1, 'rgba(255,170,40,0.05)');
    g.fillStyle = amber; g.fillRect(-40, -44, 80, 88);
  } else if (t === 2) {
    g.strokeStyle = 'rgba(8,40,80,0.6)'; g.lineWidth = 2.6; g.beginPath();
    for (let i = -3; i <= 3; i++) { g.moveTo(0, 32); g.lineTo(i * 12, -22 + Math.abs(i) * 4); }
    g.stroke();
  } else if (t === 3) {
    g.fillStyle = 'rgba(255,255,220,0.6)'; g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill();
  } else if (t === 4) {
    g.beginPath(); g.moveTo(0, -44); g.lineTo(0, 44); g.moveTo(-34, 0); g.lineTo(34, 0); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(0, -44); g.lineTo(-34, 0); g.lineTo(0, 0); g.fill();
  } else if (t === 5) { // a sword on a steel boss
    g.fillStyle = 'rgba(40,46,54,0.35)'; g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill();
    g.save(); g.rotate(-Math.PI / 4);
    g.fillStyle = '#f2f5f8'; g.strokeStyle = '#2b3036'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -36); g.lineTo(6, -26); g.lineTo(6, 14); g.lineTo(-6, 14); g.lineTo(-6, -26); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#b8862c'; g.fillRect(-16, 14, 32, 6); g.strokeRect(-16, 14, 32, 6);
    g.fillStyle = '#5b3a1c'; g.fillRect(-4, 20, 8, 14); g.strokeRect(-4, 20, 8, 14);
    g.restore();
  } else if (t === 7) { // cracks and a dead twig
    g.strokeStyle = 'rgba(20,18,16,0.8)'; g.lineWidth = 3; g.beginPath();
    g.moveTo(-20, -24); g.lineTo(-6, -6); g.lineTo(-14, 14); g.moveTo(-6, -6); g.lineTo(14, 2); g.lineTo(22, 22); g.moveTo(14, 2); g.lineTo(26, -16);
    g.stroke();
    g.strokeStyle = '#4a4540'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, -40); g.lineTo(10, -18); g.moveTo(8, -30); g.lineTo(20, -40); g.stroke();
  } else if (t === 6) { // coin with a crown
    g.strokeStyle = 'rgba(92,62,4,0.7)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 31, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(110,74,10,0.85)'; g.beginPath();
    g.moveTo(-18, 12); g.lineTo(-20, -10); g.lineTo(-9, 0); g.lineTo(0, -16); g.lineTo(9, 0); g.lineTo(20, -10); g.lineTo(18, 12); g.closePath(); g.fill();
  }
  // Shine
  const sh = g.createLinearGradient(0, -44, 0, 6); sh.addColorStop(0, 'rgba(255,255,255,0.55)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.beginPath(); g.ellipse(-8, -18, 22, 13, -0.5, 0, Math.PI * 2); g.fill();
  g.restore();
  g.restore();
}
// Small gem pictures for the hero card.
const iconUrl = new Map();
function gemIcon(t) { return `art/gem-${Bd.KINDS[t]}.webp`; }

// ---------- state ----------
let S = Save.load();
let foxGiftNote = C.foxGift(S.camp) > 0; // a save where The Fox joined before the keys were his gift
if (foxGiftNote) Save.save(S);
// The fuller copy wins: IndexedDB may hold one the shared localStorage couldn't keep (28 Dec).
Save.deeper(S).then((d) => { if (!d || B) return; S = d; Save.save(S); setFx(S.settings.fx); setMusicOn(S.settings.music); setVoiceOn(S.settings.voice); if (document.body.dataset.screen === 'title') title(); }).catch(() => {});
setFx(S.settings.fx); setMusicOn(S.settings.music); setVoiceOn(S.settings.voice);
let B = null; // the battle
let busy = false, selected = null, hintAt = 0, hintMove = null, battleNo = 0, picking = null;
const vis = new Map(); // gem id -> {x, y, s, a}
let dying = [], parts = [], beams = [], flashes = [], highlight = null, chainText = null;

// ---------- layout ----------
const canvas = $('board'), ctx = canvas.getContext('2d');
let dpr = 1, cell = 48, padX = 12, padTop = 40, cw = 0, ch = 0;
function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const vvz = window.visualViewport && window.visualViewport.scale > 1 ? window.visualViewport.scale : 1;
  dpr = Math.min((window.devicePixelRatio || 1) * vvz, 3);
  const land = vw > vh * 1.08;
  document.body.classList.toggle('land', land);
  let cellW, cellH;
  const scs = getComputedStyle($('stage'));
  const padT = parseFloat(scs.paddingTop) || 46, padB = parseFloat(scs.paddingBottom) || 8;
  if (land) {
    const side = Math.max(200, Math.min(330, vw * 0.25));
    document.documentElement.style.setProperty('--side', side + 'px');
    cellW = (vw - side * 2 - 44) / 8.6;
    cellH = (vh - padT - padB - 18) / 9.32;
  } else {
    // Measure the foes and the heroes at full width, then give the board what is left.
    const fh = $('foes').offsetHeight, hh = $('heroes').offsetHeight;
    cellW = (vw - 16) / 8.6;
    cellH = (vh - padT - padB - fh - hh - 12 - 16 - 4) / 9.32;
  }
  cell = Math.max(30, Math.floor(Math.min(cellW, cellH, 88)));
  padX = Math.round(cell * 0.3); padTop = Math.round(cell * 1.02);
  cw = cell * SIZE + padX * 2; ch = cell * SIZE + padTop + padX;
  canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  document.documentElement.style.setProperty('--boardw', cw + 'px');
  spriteCache.clear();
  // Safari can composite a canvas layer at a lower resolution; rebuilding the layer once keeps it sharp
  // (the fix that worked in Defend the Realm).
  canvas.style.display = 'none'; void canvas.offsetHeight; canvas.style.display = '';
}
window.addEventListener('resize', layout);
if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);

const cellX = (c) => padX + c * cell;
const cellY = (r) => padTop + r * cell;

// ---------- tweens ----------
let now = performance.now(), speed = S.settings.speed;
const tweens = [];
const ease = { out: (k) => 1 - Math.pow(1 - k, 3), inq: (k) => k * k, inout: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2), back: (k) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); } };
function tween(obj, to, ms, e = ease.out) {
  return new Promise((done) => {
    const from = {};
    // A newer tween on the same thing takes over: the older one stops where it is, so the two can't fight.
    for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; if (tw.obj === obj && Object.keys(to).some((k) => k in tw.to)) { tweens.splice(i, 1); tw.done(); } }
    for (const k in to) from[k] = obj[k];
    tweens.push({ obj, from, to, t0: now, ms: ms / speed, e, done, gem: !!obj.gem });
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms / speed));
function runTweens() {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    const k = Math.min(1, (now - tw.t0) / tw.ms), v = tw.e(k);
    for (const key in tw.to) tw.obj[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * v;
    if (k >= 1) { tweens.splice(i, 1); tw.done(); }
  }
}
function visOf(id, r, c) {
  let v = vis.get(id);
  if (!v) { v = { x: c, y: r, s: 1, a: 1, gem: true }; vis.set(id, v); }
  return v;
}

// ---------- drawing ----------
function frame(t) {
  now = t;
  runTweens();
  draw();
  requestAnimationFrame(frame);
}
// A golem's stone: a dark boulder, cracked once it has been hit.
const stoneCache = {};
// Eric's painted boulders (art kit Prompt 13); the drawn stone below stands in until they load.
const STONE_ART = [new Image(), new Image()]; for (const a of STONE_ART) a.onload = () => { for (const k in stoneCache) delete stoneCache[k]; }; STONE_ART[0].src = 'art/tile-stone.webp'; STONE_ART[1].src = 'art/tile-stone-cracked.webp';
function stoneSprite(px, cracked) {
  const key = px + (cracked ? 'c' : '');
  if (stoneCache[key]) return stoneCache[key];
  const art = STONE_ART[cracked ? 1 : 0];
  if (art.complete && art.naturalWidth) {
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    const g = cv.getContext('2d'); const k = (px * 0.9) / Math.max(art.naturalWidth, art.naturalHeight);
    const w = art.naturalWidth * k, h = art.naturalHeight * k;
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = px * 0.06; g.shadowOffsetY = px * 0.04;
    g.drawImage(art, (px - w) / 2, (px - h) / 2, w, h);
    if (cracked) { g.shadowColor = 'transparent'; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,190,110,0.10)'; g.fillRect(0, 0, px, px); }
    return (stoneCache[key] = cv);
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const g = cv.getContext('2d'); g.scale(px / 100, px / 100); g.translate(50, 50);
  const pts = [[-40, 8], [-34, -22], [-12, -40], [16, -38], [38, -18], [42, 10], [28, 36], [0, 42], [-26, 36]];
  const shape = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  g.save(); g.translate(2, 5); shape(); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fill(); g.restore();
  shape();
  const gr = g.createRadialGradient(-14, -18, 4, 0, 0, 56); gr.addColorStop(0, '#8b8378'); gr.addColorStop(0.55, '#57504a'); gr.addColorStop(1, '#2b2622');
  g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = '#1b1714'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.ellipse(-12, -20, 14, 7, -0.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-26, 14); g.lineTo(-6, 20); g.moveTo(10, 26); g.lineTo(26, 18); g.stroke();
  if (cracked) { g.strokeStyle = '#ffcf8a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-4, -38); g.lineTo(2, -16); g.lineTo(-8, -2); g.lineTo(6, 14); g.lineTo(0, 40); g.stroke(); g.strokeStyle = '#1b1714'; g.lineWidth = 1.5; g.stroke(); }
  return (stoneCache[key] = cv);
}
const LOCK_ART = new Image(); LOCK_ART.src = 'art/ic-lock.webp';
// A small brass padlock on a heist's lock gems (drawn until Eric's painted padlock has loaded).
function drawLock(x, y, r) {
  ctx.save();
  ctx.lineWidth = r * 0.28; ctx.strokeStyle = '#3a2208';
  ctx.beginPath(); ctx.arc(x, y - r * 0.35, r * 0.5, Math.PI, 0); ctx.stroke();
  ctx.lineWidth = r * 0.16; ctx.strokeStyle = '#e8c86a';
  ctx.beginPath(); ctx.arc(x, y - r * 0.35, r * 0.5, Math.PI, 0); ctx.stroke();
  roundRect(x - r * 0.75, y - r * 0.4, r * 1.5, r * 1.15, r * 0.22);
  ctx.fillStyle = '#d9a73a'; ctx.fill(); ctx.lineWidth = r * 0.14; ctx.strokeStyle = '#3a2208'; ctx.stroke();
  ctx.fillStyle = '#3a2208'; ctx.beginPath(); ctx.arc(x, y + r * 0.08, r * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - r * 0.07, y + r * 0.1, r * 0.14, r * 0.35);
  ctx.restore();
}
const TRAYS = {
  c1: { top: '#6b4528', bottom: '#3d2614', rim: '#c9a24a', well: '#1e130b' },
  c2: { top: '#4a3426', bottom: '#241811', rim: '#9a7a4a', well: '#17100b', grain: 'rgba(0,0,0,0.18)', step: 9, wave: 2 },
  c3: { top: '#5c6468', bottom: '#2e3639', rim: '#b8a27a', well: '#14191b', grain: 'rgba(255,255,255,0.06)', step: 14 },
  c4: { top: '#4d2f22', bottom: '#2a1610', rim: '#e0b858', well: '#1a0e09' },
  c5: { top: '#6f6656', bottom: '#3c362c', rim: '#c9a24a', well: '#1c1914', grain: 'rgba(0,0,0,0.12)', step: 18 },
  c6: { top: '#545257', bottom: '#2a292d', rim: '#a89a80', well: '#151417', grain: 'rgba(0,0,0,0.2)', step: 11, wave: 3 },
  c7: { top: '#6a6e78', bottom: '#34373f', rim: '#d6dbe4', well: '#171920', grain: 'rgba(255,255,255,0.05)', step: 16 },
  c8: { top: '#4b4440', bottom: '#26211e', rim: '#8f8a84', well: '#141110', grain: 'rgba(0,0,0,0.25)', step: 22 },
  c9: { top: '#77736c', bottom: '#3b3934', rim: '#b9b4aa', well: '#1b1a18', grain: 'rgba(0,0,0,0.16)', step: 7, wave: 4 },
};
let tray = TRAYS.c1;
// Which chapter a battle belongs to: its own, a bounty's place, or the Wither front for the Long Road.
const battleChapter = (b) => C.chapterOf(b) || (b.bounty ? C.CHAPTERS.find((x) => x.id === b.bounty) : b.road ? C.CHAPTERS[C.CHAPTERS.length - 1] : null) || C.CHAPTERS[0];
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  // The tray changes with the chapter (the plan): carved oak at home, sea planks at Saltmere, gray stone
  // at Greyveil, ash at the Wither front. Drawn here, so it needs no painting.
  const T = tray;
  const tx = padX * 0.35, ty = padTop - padX * 0.65, tw = cw - padX * 0.7, th = ch - ty - padX * 0.35;
  const wood = ctx.createLinearGradient(0, ty, 0, ty + th); wood.addColorStop(0, T.top); wood.addColorStop(1, T.bottom);
  roundRect(tx, ty, tw, th, cell * 0.28); ctx.fillStyle = wood; ctx.fill();
  if (B && Bt.choked(B)) { ctx.fillStyle = 'rgba(140,136,128,0.35)'; ctx.fill(); }
  ctx.lineWidth = 2; ctx.strokeStyle = T.rim; ctx.stroke();
  roundRect(tx + 3, ty + 3, tw - 6, th - 6, cell * 0.24); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke();
  if (T.grain) { ctx.save(); roundRect(tx + 3, ty + 3, tw - 6, th - 6, cell * 0.24); ctx.clip(); ctx.strokeStyle = T.grain; ctx.lineWidth = 1; for (let y = ty + 7; y < ty + th; y += T.step) { ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx + tw, y + (T.wave || 0)); ctx.stroke(); } ctx.restore(); }
  // The well and its squares.
  roundRect(padX - 3, padTop - 3, cell * SIZE + 6, cell * SIZE + 6, cell * 0.12); ctx.fillStyle = T.well; ctx.fill();
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    ctx.fillStyle = (r + c) % 2 ? 'rgba(255,230,190,0.055)' : 'rgba(255,230,190,0.1)';
    ctx.fillRect(cellX(c), cellY(r), cell, cell);
  }
  // The next row, above the board.
  if (B) {
    const ny = padTop - padX * 0.65 - cell * 0.52;
    ctx.fillStyle = 'rgba(20,12,6,0.55)'; roundRect(padX, ny - cell * 0.3, cell * SIZE, cell * 0.6, cell * 0.3); ctx.fill();
    const q = Bd.nextRow(B.board);
    for (let c = 0; c < SIZE; c++) {
      const p = previewPop[c] ?? 1, sz = cell * 0.5 * p;
      if (sz > 1) ctx.drawImage(gemSprite(q[c], Math.round(cell * 0.5 * dpr)), cellX(c) + cell / 2 - sz / 2, ny - sz / 2, sz, sz);
      // A small arrow under each: these fall next.
      const ax = cellX(c) + cell / 2, ay = ny + cell * 0.36;
      ctx.fillStyle = 'rgba(228,192,99,0.55)';
      ctx.beginPath(); ctx.moveTo(ax - cell * 0.09, ay); ctx.lineTo(ax + cell * 0.09, ay); ctx.lineTo(ax, ay + cell * 0.08); ctx.closePath(); ctx.fill();
    }
  }
  if (!B) return;
  const px = Math.round(cell * dpr);
  // Gems fall in from the top edge of the well, so clip there.
  ctx.save();
  ctx.beginPath(); ctx.rect(padX - 3, padTop - 2, cell * SIZE + 6, cell * SIZE + 6); ctx.clip();
  const g = B.board.grid;
  const pulse = 0.5 + 0.5 * Math.sin(now / 160);
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const gm = g[r][c]; if (!gm) continue;
    const v = visOf(gm.id, r, c);
    let s = v.s, x = cellX(v.x) + cell / 2, y = cellY(v.y) + cell / 2;
    const isSel = selected && selected[0] === r && selected[1] === c;
    const isHint = hintMove && now > hintAt && hintMove.some(([hr, hc]) => hr === r && hc === c);
    const isHi = highlight && highlight.some(([hr, hc]) => hr === r && hc === c);
    if (isSel) s *= 1.08 + 0.03 * pulse;
    if (isHint) s *= 1 + 0.06 * pulse;
    if (isSel || isHi || isHint) {
      ctx.fillStyle = isHi ? `rgba(255,90,60,${0.3 + 0.25 * pulse})` : `rgba(255,236,170,${0.22 + 0.2 * pulse})`;
      roundRect(cellX(v.x) + 2, cellY(v.y) + 2, cell - 4, cell - 4, cell * 0.2); ctx.fill();
    }
    if (gm.spark) drawSparkGlow(x, y, s);
    ctx.globalAlpha = v.a * (picking && (gm.t === WITHER || gm.t === BLADE) ? 0.35 : 1);
    const sz = cell * 0.92 * s;
    ctx.drawImage(gm.stone ? stoneSprite(px, gm.stone < 2) : gemSprite(gm.t, px), x - sz / 2, y - sz / 2, sz, sz);
    ctx.globalAlpha = 1;
    if (gm.spark) drawSparkRays(x, y, s);
    if (gm.lock) { if (LOCK_ART.complete && LOCK_ART.naturalWidth) { const lw = cell * 0.36, lh = lw * LOCK_ART.naturalHeight / LOCK_ART.naturalWidth; ctx.drawImage(LOCK_ART, x + cell * 0.38 * s - lw, y + cell * 0.42 * s - lh, lw, lh); } else drawLock(x + cell * 0.24 * s, y + cell * 0.24 * s, cell * 0.2); }
  }
  for (const d of dying) {
    const x = cellX(d.c) + cell / 2, y = cellY(d.r) + cell / 2, sz = cell * 0.92 * d.s;
    ctx.globalAlpha = Math.max(0, d.a);
    ctx.drawImage(gemSprite(d.t, px), x - sz / 2, y - sz / 2, sz, sz);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // Bursts across a row and a column.
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i], k = (now - b.t0) / (380 / speed);
    if (k >= 1) { beams.splice(i, 1); continue; }
    ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff3c4';
    const w = cell * (0.5 - 0.35 * k);
    ctx.fillRect(padX, cellY(b.r) + cell / 2 - w / 2, cell * SIZE, w);
    ctx.fillRect(cellX(b.c) + cell / 2 - w / 2, padTop, w, cell * SIZE);
    ctx.globalAlpha = 1;
  }
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i], k = (now - f.t0) / (420 / speed);
    if (k >= 1) { flashes.splice(i, 1); continue; }
    ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3 * (1 - k) + 1;
    ctx.beginPath(); ctx.arc(cellX(f.c) + cell / 2, cellY(f.r) + cell / 2, cell * (0.3 + 0.7 * k), 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Particles.
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i], age = (now - p.t0) / 1000 * speed;
    if (age > p.life) { parts.splice(i, 1); continue; }
    const k = age / p.life;
    const x = p.x + p.vx * age, y = p.y + p.vy * age + 0.5 * 900 * age * age * p.g;
    ctx.globalAlpha = 1 - k; ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(x, y, p.size * (1 - k * 0.6), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (chainText && now - chainText.t0 < 900 / speed) {
    const k = (now - chainText.t0) / (900 / speed);
    ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    ctx.font = `${Math.round(cell * 0.62)}px Lilita, Nunito, sans-serif`; ctx.textAlign = 'center';
    const y = padTop + cell * SIZE / 2 - cell * 0.4 * k;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(40,20,6,0.85)'; ctx.strokeText(chainText.text, cw / 2, y);
    ctx.fillStyle = '#ffe08a'; ctx.fillText(chainText.text, cw / 2, y);
    ctx.globalAlpha = 1;
  }
}
function drawSparkGlow(x, y, s) {
  const r = cell * 0.55 * s * (0.9 + 0.1 * Math.sin(now / 120));
  const gl = ctx.createRadialGradient(x, y, 2, x, y, r);
  gl.addColorStop(0, 'rgba(255,250,210,0.95)'); gl.addColorStop(1, 'rgba(255,210,90,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function drawSparkRays(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(now / 700);
  ctx.strokeStyle = 'rgba(255,255,235,0.9)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-cell * 0.42 * s, 0); ctx.lineTo(cell * 0.42 * s, 0); ctx.stroke(); }
  ctx.restore();
}
const previewPop = new Array(SIZE).fill(1);

function burst(r, c, t, n = 9) {
  const x = cellX(c) + cell / 2, y = cellY(r) + cell / 2, L = LOOK[t] || LOOK[5];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = cell * (2 + Math.random() * 4);
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - cell * 2, g: 0.6 + Math.random() * 0.6, life: 0.45 + Math.random() * 0.35, size: cell * (0.05 + Math.random() * 0.06), col: i % 3 ? L.glow : L.hi, t0: now });
  }
}

// ---------- the cards ----------
const MOVE_ICON = { grasp: '\u270b', dive: '\u2193', ash: '\u2601', fist: '\u270a', talon: '\u2694', ashstorm: '\u2601', muster: '\u2691', cleave: '\u2694', rockfall: '\u25bc', quake: '\u2248', greytide: '\u2601', snap: '\u2193', bash: '\u270a', mend: '\u271a', garrison: '\u2691', command: '\u00bb', narrows: '\u2694', goldfire: '\u2600', bloom: '\u2740', summon: '\u2691', column: '\u2759', tread: '\u2248', hydrium: '\u26e8' };
const heroEl = (id) => document.querySelector(`.hcard[data-id="${id}"]`);
const foeEl = (key) => document.querySelector(`.fcard[data-key="${key}"]`);

// Armor on every card, friend and foe (Eric, 27 Dec): a small shield, drawn here until it has a painted icon.
const SHIELD = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 1.5 21 5v6.2c0 5.6-3.8 9.6-9 11.3C6.8 20.8 3 16.8 3 11.2V5z" fill="#c9a24a"/><path d="M12 3.6 19 6.4v4.8c0 4.5-2.9 7.8-7 9.3-4.1-1.5-7-4.8-7-9.3V6.4z" fill="#5a6a78"/><path d="M12 3.6v16.9c-4.1-1.5-7-4.8-7-9.3V6.4z" fill="#8a9aa8"/></svg>');
// Marks on the ring's rim where each ability becomes affordable.
function ticks(h) {
  const stops = [];
  for (const a of [...h.abilities].sort((x, y) => x.cost - y.cost)) {
    const d = (360 * a.cost) / Bt.MANA_MAX;
    stops.push(`transparent ${d - 4}deg`, `#1a0f08 ${d - 4}deg`, `#1a0f08 ${d - 2.5}deg`, `#fff6d0 ${d - 2.5}deg`, `#fff6d0 ${d + 2.5}deg`, `#1a0f08 ${d + 2.5}deg`, `#1a0f08 ${d + 4}deg`, `transparent ${d + 4}deg`);
  }
  return `conic-gradient(transparent 0deg, ${stops.join(', ')}, transparent 360deg)`;
}
function buildCards() {
  document.body.dataset.kind = B.type;
  document.body.dataset.nfoes = B.goal ? 0 : B.foes.length;
  document.body.dataset.guest = B.guest ? 1 : 0;
  $('foes').innerHTML = B.goal ? `<div class="goalcard"><span class="ghead">The forgery needs</span><div class="gtiles">${goalTiles(B.goal.need, B.goal.got)}</div><span class="gmoves"><b id="gleft">${B.goal.left}</b> moves left</span></div>` : B.foes.map((f, i) => `
    <button class="fcard" data-key="${f.key}" data-i="${i}" aria-label="${f.name}">
      <span class="tmark" aria-hidden="true"></span><span class="fallen" aria-hidden="true"></span>
      <span class="ring"><img class="pic" src="${f.pic}" alt=""><img class="fcol" src="${gemIcon(f.colour)}" alt=""><span class="fatk" title="What its Blades do now, three in a line"><img src="${gemIcon(BLADE)}" alt="Blades"><b></b></span><span class="farm" title="Armor: taken off every blow"><img src="${SHIELD}" alt="Armor"><b></b></span></span>
      <span class="info"><span class="nrow"><span class="name">${f.short}</span><span class="fst"><span class="fsa" title="What its Blades do now, three in a line"><img src="${gemIcon(BLADE)}" alt="Blades"><b></b></span><span class="fsr" title="Armor: taken off every blow"><img src="${SHIELD}" alt="Armor"><b></b></span></span></span>
        <span class="life"><span class="trail"></span><span class="fill"></span><span class="lifenum"></span></span>
        <span class="intent"><b class="mi">${MOVE_ICON[f.move.id] || '!'}</b><span class="mt"></span></span></span>
    </button>`).join('');
  $('heroes').innerHTML = B.heroes.map((h) => `
    <button class="hcard" data-id="${h.id}" aria-label="${h.name}"><span class="fallen" aria-hidden="true">Fallen</span>
      <span class="ring"><span class="ticks" style="background:${ticks(h)}"></span><img class="pic" src="${h.pic}" alt=""><span class="mnum"></span></span>
      <span class="badges"></span>
      <span class="name">${h.short}</span>${h.id === 'simonus' ? '<span class="memo" title="Memory"><i></i></span>' : ''}
      <span class="life"><span class="trail"></span><span class="fill"></span><span class="lifenum"></span></span>
      <span class="foot"><span class="cols">${h.colours.map((k) => `<img src="${gemIcon(k)}" alt="">`).join('')}</span><span class="atk" title="Attack"><img src="${gemIcon(BLADE)}" alt="Attack"><b></b></span><span class="arm" title="Armor: taken off every blow"><img src="${SHIELD}" alt="Armor"><b></b></span></span>
      <span class="more"><span class="role">${h.role || ''}</span><span class="hst"><span>Armor <b class="har"></b></span><span>Mana <b class="hmn"></b></span></span>
        <span class="habl">${h.abilities.map((a) => `<span class="ha" role="button" tabindex="0" data-a="${a.id}" title="${a.name}, ${a.cost} mana${a.quick ? ', keeps your turn' : ''}"><span class="hring"><img src="${a.icon}" alt=""></span><span class="han">${a.name}</span><b>${a.cost}</b></span>`).join('')}</span></span>
    </button>`).join('') + (B.guest ? `<div class="gcard" id="guest" title="${B.guest.name} ${B.guest.text}"><span class="ring"><img class="pic" src="${B.guest.pic}" alt=""></span><b>${B.guest.name}</b><span class="gleft"></span></div>` : '');
  document.querySelectorAll('.fcard').forEach((el) => el.addEventListener('click', () => {
    unlock(); if (!B || B.over) return;
    const i = +el.dataset.i;
    if (picking && picking.foe) {
      if (!Bt.alive(B.foes[i])) { sfx.nope(); return; }
      const p = picking; cancelPick(); B.target = i;
      runCast(p.hero, p.ability, i);
      return;
    }
    B.target = i; refresh(); openFoe(i);
  }));
  document.querySelectorAll('.hcard').forEach((el) => el.addEventListener('click', () => { unlock(); openAbilities(el.dataset.id); }));
  // On a wide screen each ability sits under its hero, and a tap casts it straight away (Eric, 27 Dec).
  // One the hero can't yet afford opens the hero's card instead, to say what it does and what it needs.
  document.querySelectorAll('.hcard .ha').forEach((x) => x.addEventListener('click', (e) => {
    e.stopPropagation(); unlock();
    const id = x.closest('.hcard').dataset.id;
    if (x.classList.contains('on') && B && B.turn === 'hero' && !B.over && !picking) { sfx.pick(); useAbility(id, x.dataset.a); } else openAbilities(id);
  }));
}

function refresh() {
  if (!B) return;
  const tgt = Bt.targetFoe(B);
  B.foes.forEach((f) => {
    const el = foeEl(f.key); if (!el) return;
    const pct = (100 * f.life) / f.max;
    el.querySelector('.fill').style.width = pct + '%';
    el.querySelector('.trail').style.width = pct + '%';
    el.querySelector('.lifenum').textContent = `${f.life}`;
    // The move's harm sits beside its count, and the Blades' harm on the ring (Eric, 25 Dec).
    const fc = f.life > 0 ? Bt.forecast(B, f) : null;
    el.querySelector('.mt').innerHTML = f.life > 0 ? `<span class="mn">${f.move.name} </span>in ${Math.max(1, f.left)}${fc.harm ? `<b class="mh" title="${fc.all ? 'Harm to each hero, at most' : 'Harm it will do'}">${fc.harm}</b>` : ''}` : f.freed ? 'Freed' : '';
    el.querySelector('.fatk b').textContent = f.life > 0 ? Bt.foeBlade(B, f) : '';
    el.querySelector('.farm b').textContent = f.armor || 0;
    el.querySelector('.fsa b').textContent = f.life > 0 ? Bt.foeBlade(B, f) : ''; el.querySelector('.fsr b').textContent = f.armor || 0;
    el.dataset.prev = picking && picking.foe && f.life > 0 ? previewOn(f) : '';
    el.classList.toggle('freed', !!f.freed);
    if (f.drivenOff && f.life <= 0 && !el.dataset.off) { el.dataset.off = '1'; popText(el, 'Driven off!', 'freed'); }
    if (f.freed && !el.dataset.fr) { el.dataset.fr = '1'; popText(el, 'Freed!', 'freed'); bloom('fx-ward', el, { size: 1.5, ms: 900, rise: 16 }); sfx.freed(); }
    el.querySelector('.mi').textContent = MOVE_ICON[f.move.id] || '!';
    el.classList.toggle('soon', f.life > 0 && f.left <= 1);
    if (f.life <= 0 && !f.freed && !el.dataset.gone) { el.dataset.gone = '1'; sfx.beaten(!!f.boss); }
    el.classList.toggle('down', f.life <= 0);
    // A beaten foe's card says so plainly, so it can't be taken for one that is only waiting (Eric, 26 Dec).
    el.querySelector('.fallen').textContent = f.freed ? 'Freed' : f.drivenOff ? 'Driven off' : 'Beaten';
    el.classList.toggle('target', !!(picking && picking.foe) && f.life > 0);
    el.classList.toggle('front', f === Bt.front(B.foes));
    // Dreid's cloak and Vile's hydrium show on the card: what stands between the Blades and them.
    el.classList.toggle('veiled', !!f.veil && !f.torn && f.life > 0);
    el.dataset.shield = f.veil && f.life > 0 ? (f.torn ? `Torn ${f.torn}` : `Cloak ${f.tear || 0}/${Bt.TEAR_AT}`) : f.hydrium && f.life > 0 ? `Armor ${f.armor}` : '';
  });
  const struck = B.turn !== 'over' ? Bt.struckHero(B) : null;
  B.heroes.forEach((h) => {
    const el = heroEl(h.id); if (!el) return;
    const pct = (100 * h.life) / h.max;
    el.querySelector('.fill').style.width = pct + '%';
    el.querySelector('.trail').style.width = pct + '%';
    el.style.setProperty('--m', (h.mana / Bt.MANA_MAX).toFixed(3));
    el.querySelector('.mnum').textContent = h.mana;
    const ready = h.life > 0 && h.abilities.some((a) => h.mana >= a.cost);
    el.classList.toggle('ready', ready && B.turn === 'hero' && !B.over);
    el.classList.toggle('down', h.life <= 0);
    el.classList.toggle('struck', h === struck);
    // Each hero's Attack; the hero in front is the one whose Attack the Blades use.
    el.classList.toggle('lead', h === Bt.front(B.heroes));
    el.querySelector('.atk b').textContent = h.attack;
    el.querySelector('.har').textContent = h.armor; el.querySelector('.hmn').textContent = `${h.mana} of ${Bt.MANA_MAX}`;
    el.querySelector('.arm b').textContent = Bt.armorOf(h);
    // Each ability's own ring fills toward its cost, out of the hero's one pool of mana.
    el.querySelectorAll('.ha').forEach((x) => { const ab = h.abilities.find((q) => q.id === x.dataset.a); x.style.setProperty('--p', ab ? Math.min(1, h.mana / ab.cost).toFixed(3) : 0); x.classList.toggle('on', !!ab && h.life > 0 && Bt.canCast(B, h, ab)); });
    el.querySelector('.lifenum').textContent = h.life;
    if (h.id === 'simonus') el.querySelector('.memo i').style.width = `${(100 * B.memory) / Bt.MEMORY_MAX}%`;
    el.querySelector('.badges').innerHTML = (h.guard > 0 ? `<i class="bd guard" title="Holding the line">\u26e8${h.guard}</i>` : '') + (h.cover > 0 ? `<i class="bd cover" title="In cover">\u2618${h.cover}</i>` : '') + (h.id === 'simonus' && B.tune > 0 ? `<i class="bd tune" title="Campfire Tune">\u266b${B.tune}</i>` : '') + (B.wardTurns > 0 && h.life > 0 ? '<i class="bd guard" title="The Ward">\u25c8</i>' : '');
  });
  if (B.guest && $('guest')) { $('guest').querySelector('.gleft').textContent = `${B.guest.move} in ${B.guest.left}`; $('guest').classList.toggle('soon', B.guest.left <= 1); }
  const lead = Bt.front(B.heroes), foe = Bt.front(B.foes);
  const blades = B.goal ? ` \u00b7 ${B.goal.left} moves left` : B.heist ? ` \u00b7 Locks ${B.heist.got} of ${B.heist.locks}` : lead && foe ? ` \u00b7 Blades: ${lead.short} strikes for ${bladeHarm(lead, foe, 3)}` : '';
  $('turnlbl').textContent = B.over ? '' : picking ? (picking.foe ? 'Choose a foe' : 'Choose a gem') : B.turn === 'hero' ? 'Your move' + blades : 'The foes move' + (B.heist ? blades : '');
  if (B.goal) {
    for (const [k, n] of Object.entries(B.goal.need)) { const t = document.querySelector(`.gtile[data-k="${k}"]`); if (t) { t.querySelector('b').textContent = `${B.goal.got[k]}/${n}`; t.classList.toggle('met', B.goal.got[k] >= n); } }
    if ($('gleft')) { $('gleft').textContent = B.goal.left; $('gleft').parentElement.classList.toggle('low', B.goal.left <= 3); }
  }
  $('crowns').textContent = S.crowns + B.crowns;
  $('choke').hidden = !Bt.choked(B);
  if (abilFor) fillAbilities();
  else if (foeFor) fillFoe();
}
let lastTurn = null;
function setTurn() {
  const t = B.over ? 'over' : B.turn;
  document.body.dataset.turn = t;
  // Say whose turn it is each time it changes, so the foes' moves never look like the player's (Eric, 25 Dec).
  if (t !== lastTurn && !B.over && lastTurn !== null) {
    const f = Bt.front(B.foes);
    if (t === 'foe' && !B.goal) turnBanner('The foes\u2019 turn', f ? `${f.short} leads their attack` : '', 'foe');
    else if (t === 'hero' && lastTurn === 'foe') turnBanner('Your turn', '', 'hero');
  }
  lastTurn = t;
  refresh();
}
function turnBanner(text, sub, cls) {
  const el = $('turnbanner');
  el.innerHTML = `<b>${text}</b>${sub ? `<span>${sub}</span>` : ''}`;
  el.className = 'show ' + cls;
  clearTimeout(turnBanner.t); turnBanner.t = setTimeout(() => { el.className = cls; }, 1100 / speed);
}

// What a line of Blades does now: n in a line from the hero in front, against the front foe.
function bladeHarm(h, f, n) { return Math.max(1, Bt.strikeHarm(h.attack, { size: n, longest: n }) - f.armor); }

// ---------- the ability card, beside the hero tapped; the foe card, beside the foe tapped ----------
let abilFor = null, foeFor = null;
function placeBeside(card, tile, below) {
  card.hidden = false;
  const r = tile.getBoundingClientRect(), cw2 = card.offsetWidth, ch2 = card.offsetHeight;
  let x, y;
  if (document.body.classList.contains('land')) {
    x = below ? r.left - cw2 - 10 : r.right + 10;
    y = Math.max(8, Math.min(window.innerHeight - ch2 - 8, r.top + r.height / 2 - ch2 / 2));
  } else {
    x = Math.min(window.innerWidth - cw2 - 8, Math.max(8, r.left + r.width / 2 - cw2 / 2));
    y = below ? Math.min(window.innerHeight - ch2 - 8, r.bottom + 10) : Math.max(8, r.top - ch2 - 10);
  }
  card.style.left = x + 'px'; card.style.top = y + 'px';
}
function openFoe(i) {
  const f = B.foes[i];
  if (!f) return;
  if (foeFor === f.key) return closeAbilities();
  closeAbilities();
  foeFor = f.key;
  fillFoe();
  placeBeside($('abil'), foeEl(f.key), true);
}
function fillFoe() {
  const f = B.foes.find((x) => x.key === foeFor);
  if (!f) return closeAbilities();
  const fc = Bt.forecast(B, f);
  $('abil').innerHTML = `
    <button class="close" id="abx" aria-label="Close"></button>
    <div class="ahead"><span class="aname">${f.name}</span><span class="amana"><b>${f.life}/${f.max}</b>&nbsp;life</span></div>
    <div class="fstats"><span>Attack <b>${f.attack}</b></span><span>Armor <b>${f.armor}</b></span><span class="fcolour"><img src="${gemIcon(f.colour)}" alt="">${KIND_NAMES[f.colour]}</span></div>
    <div class="arow foe">
      <span class="mi big">${MOVE_ICON[f.move.id] || '!'}</span>
      <div class="atext"><b>${f.move.name}, in ${Math.max(1, f.left)} foe turn${Math.max(1, f.left) > 1 ? 's' : ''}</b><span>${fc.text}</span><span class="atgt">Every ${f.move.every} foe turns. ${f.move.alarm || f.move.escape ? 'Nothing hurries it' : `When the foes match ${KIND_NAMES[f.colour]} gems, it comes a turn sooner`}. Fine Print and Light Fingers put it off.</span></div>
    </div>
    ${f.processed ? `<p class="ftip taken">One of the taken. ${Bt.singer(B) ? `With Simonus standing, beating it frees it. The Song frees it at ${Bt.freeAt(f)} Life or less.` : 'With Simonus in the line, beating it would free it.'}</p>` : ''}
    <div class="bline"><img src="${gemIcon(BLADE)}" alt="">${foeBladeLine(f)}</div>
    <p class="ftip">${f === Bt.front(B.foes) ? 'Your Blades strike this foe first.' : 'Your Blades strike the foe in front; Longbow Shot and the other aimed abilities can reach this one.'}</p>`;
  $('abil').querySelector('#abx').addEventListener('click', closeAbilities);
}
function openAbilities(id) {
  if (!B || B.over) return;
  if (abilFor === id) return closeAbilities();
  closeAbilities();
  abilFor = id;
  fillAbilities();
  placeBeside($('abil'), heroEl(id), false);
  document.querySelectorAll('.hcard').forEach((el) => el.classList.toggle('open', el.dataset.id === id));
}
function closeAbilities() {
  abilFor = null; foeFor = null; $('abil').hidden = true;
  document.querySelectorAll('.hcard').forEach((el) => el.classList.remove('open'));
}
function foeBladeLine(f) {
  const h = Bt.struckHero(B);
  if (!h) return `Attack ${f.attack}.`;
  const n = (k) => Bt.foeBlade(B, f, k);
  return f === Bt.front(B.foes)
    ? `Attack ${f.attack}. When the foes match Blades, it strikes ${h.short} for ${n(3)} with three in a line, ${n(4)} with four, ${n(5)} with five.`
    : `Attack ${f.attack}. Only the foe in front strikes with Blades; from the front this one would strike ${h.short} for ${n(3)} with three in a line.`;
}
// An ability's real numbers now, from the hero's stats and the foes' Armor.
// How an ability's number is worked out, with the hero's gear and level in it (Eric, 27 Dec).
// `h` has attack, magic and armor (a hero in battle, or the camp's stats); `foe` is optional.
const fmtK = (x) => (Math.round(x * 100) / 100).toString();
function abilityMath(id, h, a, foe = null, parts = null) {
  // Short sums (Eric, 27 Dec): "2 × 11 Attack × 1.2 Magic − 0 Armor = 26".
  const m = Bt.magicK(h), A = h.attack, mg = h.magic || 0;
  const mag = mg ? ` \u00d7 ${fmtK(m)} Magic` : '';
  const less = (k) => { const raw = Math.round(A * k * m); return foe ? ` \u2212 ${foe.armor} Armor = <b>${Math.max(1, raw - foe.armor)}</b>` : ` = <b>${raw}</b>, less Armor`; };
  const from = (key, label) => { const p = parts && parts[key]; return p && (p.length > 1 || (p[0] && Bt.HEROES[id] && p[0][0] !== Bt.HEROES[id].short)) ? `${label}: ${p.map(([n, v]) => `${n} ${v}`).join(' + ')}` : ''; };
  let f = '';
  switch (a.id) {
    case 'emberstrike': f = `2 \u00d7 ${A} Attack${mag}${less(2)}`; break;
    case 'hammerfall': f = `1.5 \u00d7 ${A} Attack${mag}${less(1.5)}, each foe`; break;
    case 'fingers': f = `${A} Attack${mag}${less(1)}, +12 Crowns`; break;
    case 'longbow': f = `2.5 \u00d7 ${A} Attack${mag} = <b>${Math.round(A * 2.5 * m)}</b>`; break;
    case 'starfall': f = `2 \u00d7 ${A} Attack${mag} = <b>${Math.round(A * 2 * m)}</b>`; break;
    case 'volley': f = `3 arrows \u00d7 (${A} Attack${mag}) = <b>3 \u00d7 ${Math.round(A * m)}</b>`; break;
    case 'song': f = `16 Life${mag} = <b>${Math.round(16 * m)}</b>`; break;
    case 'holdline': f = `${h.armor} Armor + 3 = <b>${h.armor + 3}</b>`; break;
    default: return '';
  }
  const src = [/Attack/.test(f) ? from('attack', 'Attack') : '', mg && /Magic/.test(f) ? from('magic', 'Magic') : '', a.id === 'holdline' ? from('armor', 'Armor') : ''].filter(Boolean).join(' \u00b7 ');
  return `<details class="amath"><summary>The sum</summary><span>${f}</span>${src ? `<span class="amsrc">${src}</span>` : ''}</details>`;
}
function abilityNowLine(h, a) {
  const live = B.foes.filter(Bt.alive);
  if (a.id === 'emberstrike' || a.id === 'fingers' || a.id === 'hammerfall') {
    const each = live.map((f) => `${f.short} ${Bt.abilityNow(B, h, a, f).harm}`).join(', ');
    return each ? `Harm now: ${each}.` : '';
  }
  const v = Bt.abilityNow(B, h, a);
  if (v.harm && v.arrows) return `Harm now: ${v.harm} an arrow.`;
  if (v.harm) return `Harm now: ${v.harm} to any foe.`;
  if (v.mana) return `Each other hero: +${v.mana} mana.`;
  if (v.heal && a.id === 'song') return `Heals ${v.heal} a hero.`;
  if (v.armor) return `${h.short}\u2019s Armor: ${h.armor} to ${v.armor}.`;
  if (a.id === 'lock') return v.clears ? `Clears ${v.clears} now.` : 'No Wither or stone on the board now.';
  return '';
}
// What the picked ability would do to this foe, shown on its card while you choose.
function previewOn(f) {
  const h = B.heroes.find((x) => x.id === picking.hero), a = h && h.abilities.find((x) => x.id === picking.ability);
  if (!a) return '';
  const v = Bt.abilityNow(B, h, a, f);
  if (v.harm) return `\u2212${v.harm}`;
  if (a.id === 'song') return v.frees ? 'Frees' : 'Heals all';
  if (v.delay) return `+${v.delay} turn${v.delay > 1 ? 's' : ''}`;
  return '';
}
function bladeLine(h) {
  const f = Bt.front(B.foes), lead = Bt.front(B.heroes);
  if (h !== lead || !f) return `Attack ${h.attack}. Only the hero in front strikes with Blades; ${lead ? lead.short + ' is in front now' : ''}.`;
  return `Attack ${h.attack}, and in front: Blades strike the ${f.short} for ${bladeHarm(h, f, 3)} with three in a line, ${bladeHarm(h, f, 4)} with four, ${bladeHarm(h, f, 5)} with five.`;
}
function fillAbilities() {
  const h = B.heroes.find((x) => x.id === abilFor);
  if (!h) return closeAbilities();
  const tgt = Bt.targetFoe(B);
  const card = $('abil');
  card.innerHTML = `
    <button class="close" id="abx" aria-label="Close"></button>
    <div class="ahead"><span class="aname">${h.name}</span><span class="amana" title="Mana, filled by ${KIND_NAMES[h.colours[0]]} and ${KIND_NAMES[h.colours[1]]} gems"><img src="${gemIcon(h.colours[0])}" alt="${KIND_NAMES[h.colours[0]]}"><img src="${gemIcon(h.colours[1])}" alt="${KIND_NAMES[h.colours[1]]}"><b>${h.mana}/${Bt.MANA_MAX}</b></span></div>
    <div class="bline"><img src="${gemIcon(BLADE)}" alt="">${bladeLine(h)}</div>
    ${h.abilities.map((a) => {
      const ok = Bt.canCast(B, h, a) && !busy;
      const tline = a.target === 'foe' ? `<span class="atgt">After Use, tap the foe it is for.</span>` : '';
      const nline = abilityNowLine(h, a); const now = nline ? `<span class="anow">${nline}</span>` : '';
      const tgt = a.target === 'foe' || ['emberstrike', 'hammerfall', 'fingers'].includes(a.id) ? (B.foes[B.target] && Bt.alive(B.foes[B.target]) ? B.foes[B.target] : Bt.front(B.foes)) : null;
      const math = abilityMath(h.id, h, a, tgt, C.statParts(h.id, camp()));
      const mline = a.memory ? `<span class="amem"><b>Memory ${B.memory} of ${Bt.MEMORY_MAX}.</b> ${B.memory >= Bt.SONG_MEMORY ? `Each Song takes ${Bt.SONG_MEMORY}, for good. Only you see this.` : 'The song has nothing left to take.'}</span>` : '';
      return `<div class="arow">
        <img class="aico" src="${a.icon}" alt="">
        <div class="atext"><b>${a.name}${a.quick ? ' <em>quick</em>' : ''}</b><span>${a.text}</span>${now}${math}${tline}${mline}</div>
        <button class="use primary ${ok ? 'gold' : ''}" data-a="${a.id}" ${ok ? '' : 'disabled'} aria-label="Use ${a.name}, ${a.cost} mana"><span class="ucost">${a.cost}</span>Use</button>
      </div>`;
    }).join('')}`;
  card.querySelector('#abx').addEventListener('click', closeAbilities);
  card.querySelectorAll('.use').forEach((b) => b.addEventListener('click', () => { unlock(); useAbility(h.id, b.dataset.a); }));
}

// Words that fly from the board to a card.
// ---------- effects: painted pieces that fly between the cards (Defend the Realm's effect art) ----------
const centre = (el) => { if (!el) return null; const r = (el.querySelector('.ring') || el).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };
function fxImg(src, size) {
  const im = document.createElement('img');
  im.className = 'fx'; im.src = 'art/' + src + '.webp'; im.alt = '';
  im.style.width = size + 'px';
  document.body.append(im);
  return im;
}
// Something flies from one card to another (an arrow, a blade, a flame). Resolves when it lands.
function fly(src, fromEl, toEl, { size = 56, ms = 320, spin = false, arc = 0 } = {}) {
  const a = centre(fromEl), b = centre(toEl);
  if (!a || !b) return Promise.resolve();
  const im = fxImg(src, size);
  const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - arc };
  const at = (p, extra = '') => `translate(${p.x - size / 2}px, ${p.y - size / 2}px) rotate(${spin ? 0 : ang}deg) ${extra}`;
  const anim = im.animate([
    { transform: at(a, spin ? 'rotate(0deg) scale(0.6)' : 'scale(0.7)'), opacity: 0.2 },
    { transform: at(mid, spin ? 'rotate(200deg) scale(1)' : 'scale(1)'), opacity: 1, offset: 0.5 },
    { transform: at(b, spin ? 'rotate(400deg) scale(0.9)' : 'scale(0.95)'), opacity: 1 },
  ], { duration: ms / speed, easing: 'cubic-bezier(.5,0,.8,.6)' });
  return anim.finished.catch(() => {}).then(() => im.remove());
}
// Something blooms over a card (a burst, a ward, a puff) and fades.
function bloom(src, el, { size = 1.3, ms = 600, rise = 0 } = {}) {
  const c = centre(el); if (!c) return;
  const px = c.w * size, im = fxImg(src, px);
  const at = (dy, sc) => `translate(${c.x - px / 2}px, ${c.y - px / 2 + dy}px) scale(${sc})`;
  im.animate([
    { transform: at(0, 0.4), opacity: 0 },
    { transform: at(-rise * 0.4, 1.05), opacity: 1, offset: 0.25 },
    { transform: at(-rise, 1.15), opacity: 0 },
  ], { duration: ms / speed, easing: 'ease-out' }).finished.catch(() => {}).then(() => im.remove());
}
// A card leans toward its target as it strikes.
function lunge(el, down = false) {
  if (!el) return;
  el.animate([{ transform: 'none' }, { transform: `translateY(${down ? 10 : -10}px) scale(1.06)` }, { transform: 'none' }], { duration: 260 / speed, easing: 'ease-out' });
}
const lead = () => B && Bt.front(B.heroes), frontFoe = () => B && Bt.front(B.foes);
// The Blades of a round, struck by whoever is in front.
async function bladeFx(hits, foesTurn) {
  if (!hits.length) return;
  const from = foesTurn ? foeEl(frontFoe()?.key) : heroEl(lead()?.id);
  lunge(from, foesTurn);
  const to = foesTurn ? heroEl(hits[0].hero) : foeEl(hits[0].foe);
  await fly('fx-sparks', from, to, { size: 48, ms: 240, spin: true });
  bloom(hits.some((h) => h.heavy) ? 'fx-burst' : 'fx-sparks', to, { size: 1.2, ms: 450 });
}
// Each ability's look.
async function abilityFx(h, a, fx) {
  const me = heroEl(h.id), at = fx.hits[0] ? foeEl(fx.hits[0].foe) : fx.delayed[0] ? foeEl(fx.delayed[0].foe) : null;
  lunge(me);
  switch (a) {
    case 'emberstrike': await fly('fx-flame', me, at, { size: 60, ms: 340 }); bloom('fx-fireburst', at, { size: 1.6, ms: 700 }); break;
    case 'holdline': bloom('fx-wardring', me, { size: 1.8, ms: 900 }); break;
    case 'longbow': await fly('fx-arrow', me, at, { size: 70, ms: 300, arc: 30 }); bloom('fx-sparks', at, { size: 1.1, ms: 400 }); break;
    case 'cover': bloom('fx-puff', me, { size: 1.7, ms: 800, rise: 10 }); bloom('fx-heal', me, { size: 1.3, ms: 900, rise: 24 }); break;
    case 'orders': bloom('fx-warcry', me, { size: 1.6, ms: 700 }); break;
    case 'fineprint': await fly('fx-stun', me, at, { size: 44, ms: 300, spin: true }); bloom('fx-stun', at, { size: 1.2, ms: 800, rise: 12 }); break;
    case 'fingers': await fly('fx-sparks', me, at, { size: 40, ms: 240, spin: true }); bloom('fx-loot', at, { size: 1, ms: 700, rise: 30 }); fly('fx-loot', at, $('crowns'), { size: 34, ms: 520, arc: 40 }); break;
    case 'lock': bloom('fx-chips', me, { size: 1.3, ms: 600 }); break;
    case 'song': bloom('fx-heal', me, { size: 1.8, ms: 900, rise: 20 }); for (const x of fx.heals) if (x.hero !== h.id) bloom('fx-heal', heroEl(x.hero), { size: 1.3, ms: 800, rise: 18 }); break;
    case 'tune': bloom('fx-heal', me, { size: 1.5, ms: 800, rise: 20 }); break;
    case 'stars': bloom('fx-sparks', me, { size: 1.4, ms: 700, rise: 16 }); for (let c = 0; c < SIZE; c++) previewPop[c] = 0.4; break;
    case 'ward': for (const x of B.heroes) if (x.life > 0) bloom('fx-wardring', heroEl(x.id), { size: 1.7, ms: 900 }); break;
    case 'hammerfall': for (const x of fx.hits) { const el = foeEl(x.foe); bloom('fx-fireburst', el, { size: 1.5, ms: 650 }); shake(el); } await wait(300); break;
    case 'volley': for (const x of fx.hits) { await fly('fx-arrow', me, foeEl(x.foe), { size: 60, ms: 220, arc: 30 }); bloom('fx-sparks', foeEl(x.foe), { size: 1, ms: 350 }); } break;
    case 'coin': bloom('fx-loot', me, { size: 1.3, ms: 700, rise: 20 }); break;
    case 'smoke': for (const f of B.foes) if (f.life > 0) bloom('fx-puff', foeEl(f.key), { size: 1.6, ms: 900, rise: 10 }); break;
    case 'verse': bloom('fx-sparks', me, { size: 1.5, ms: 700, rise: 16 }); for (const x of fx.mana || []) fly('fx-sparks', me, heroEl(x.hero), { size: 40, ms: 380, spin: true }); await wait(380); break;
    case 'starfall': await fly('fx-wardring', me, at, { size: 70, ms: 420, arc: 140, spin: true }); bloom('fx-burst', at, { size: 1.8, ms: 700 }); sfx.hit(true); break;
  }
}
// A foe's shown move landing.
async function foeMoveFx(f, act) {
  const me = foeEl(f.key);
  lunge(me, true);
  const to = act.hits[0] ? heroEl(act.hits[0].hero) : null;
  if (act.move === 'talon') { await fly('fx-feathers', me, to, { size: 64, ms: 320 }); bloom('fx-burst', to, { size: 1.5, ms: 600 }); }
  else if (to) { await fly('fx-sparks', me, to, { size: 44, ms: 260, spin: true }); bloom(act.hits[0].warded ? 'fx-ward' : 'fx-burst', to, { size: 1.4, ms: 550 }); }
  if (act.laid.length) bloom('fx-ghost', canvas, { size: 0.5, ms: 900, rise: 40 });
}

// A hero's short line, not more than one every few seconds so it never chatters.
let lastBark = 0;
function bark(hero, what, force = false) {
  const t = performance.now();
  if (!force && t - lastBark < 6000) return;
  lastBark = t; speak(`${hero}-${what}`);
}

// A gem's picture flies from its square on the board to a card. Long enough to follow at any speed
// (Eric, 25 Dec: he still couldn't see where the gems went), shorter at higher speeds but never a blink.
const FLY_MS = () => Math.max(560, 820 / speed);
// The card a flight lands on pulses as it arrives.
function landPulse(el, delay) { if (!el) return; setTimeout(() => { el.classList.remove('gain'); void el.offsetWidth; el.classList.add('gain'); }, delay); }
// A gem's picture flies from its square on the board to a card.
function gemFly(r, c, k, toEl, delay = 0) {
  if (!toEl || !canvas) return;
  setTimeout(() => sfx.fly(), delay);
  const cr = canvas.getBoundingClientRect(), tr = (toEl.querySelector('.ring') || toEl).getBoundingClientRect();
  const size = Math.max(28, cell * 0.85);
  const x0 = cr.left + cellX(c) + cell / 2 - size / 2, y0 = cr.top + cellY(r) + cell / 2 - size / 2;
  const x1 = tr.left + tr.width / 2 - size / 2, y1 = tr.top + tr.height / 2 - size / 2;
  const im = document.createElement('img');
  im.className = 'fx gemfly k' + k; im.src = gemIcon(k); im.alt = ''; im.style.width = size + 'px';
  im.style.transform = `translate(${x0}px, ${y0}px)`;
  document.body.append(im);
  const mx = (x0 + x1) / 2 + (Math.random() - 0.5) * 40, my = Math.min(y0, y1) - 30;
  im.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(1)`, opacity: 1 },
    // A beat in place, lifted and bright, so the eye catches it before it leaves the board.
    { transform: `translate(${x0}px, ${y0 - 6}px) scale(1.3)`, opacity: 1, offset: 0.2 },
    { transform: `translate(${mx}px, ${my}px) scale(0.95)`, opacity: 1, offset: 0.6 },
    { transform: `translate(${x1}px, ${y1}px) scale(0.5)`, opacity: 0.85 },
  ], { duration: FLY_MS(), delay: delay / speed, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'both' }).finished.catch(() => {}).then(() => im.remove());
}
function floater(text, cls, fromRC, toEl) {
  if (!toEl) return;
  const f = document.createElement('div');
  f.className = 'floater ' + cls; f.textContent = text;
  const cr = canvas.getBoundingClientRect();
  const x0 = fromRC ? cr.left + cellX(fromRC[1]) + cell / 2 : cr.left + cw / 2, y0 = fromRC ? cr.top + cellY(fromRC[0]) + cell / 2 : cr.top + ch / 2;
  f.style.left = x0 + 'px'; f.style.top = y0 + 'px';
  document.body.append(f);
  const tr = toEl.getBoundingClientRect();
  requestAnimationFrame(() => {
    f.style.transform = `translate(${tr.left + tr.width / 2 - x0}px, ${tr.top + tr.height / 2 - y0}px) scale(0.8)`;
    f.style.opacity = '0.2';
  });
  setTimeout(() => f.remove(), 750);
}
function popText(el, text, cls = '') {
  if (!el) return;
  const r = (el.querySelector('.ring') || el).getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'dmg ' + cls; f.textContent = text;
  f.style.top = r.top + r.height * 0.4 + 'px';
  document.body.append(f);
  // Keep the words on screen when the card sits at an edge.
  const half = f.offsetWidth / 2 + 6;
  f.style.left = Math.min(innerWidth - half, Math.max(half, r.left + r.width / 2)) + 'px';
  setTimeout(() => f.remove(), 1100);
}
function shake(el) { if (!el) return; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
function showHits(hits) {
  for (const h of hits) {
    const el = h.foe ? foeEl(h.foe) : heroEl(h.hero);
    if (h.warded) { sfx.nope(); popText(el, 'Turned aside', 'slow'); continue; }
    if (h.veiled) { sfx.nope(); popText(el, 'The cloak turns it', 'slow'); bloom('fx-ward', el, { size: 1.2, ms: 600, rise: 8 }); continue; }
    if (h.hero) { const H = B.heroes.find((x) => x.id === h.hero); if (H && H.life <= 0 && !H.saidDown) { H.saidDown = true; bark(H.id, 'down', true); setTimeout(() => sfx.fall(), 250); } }
    if (h.hero) sfx.hurt(h.heavy); else sfx.hit(h.heavy);
    popText(el, (h.heavy ? 'Heavy blow! ' : '') + '\u2212' + h.harm, h.heavy ? 'heavy' : '');
    shake(el);
    if (h.hero && navigator.vibrate) navigator.vibrate(25);
  }
}
function banner(text, cls = '') {
  const b = $('banner');
  b.textContent = text; b.className = 'show ' + cls;
  clearTimeout(banner.t); banner.t = setTimeout(() => { b.className = ''; }, 1200 / speed);
}

// ---------- animating the rules ----------
async function animSwap(a, b2, back = false) {
  const g = B.board.grid, A = g[a[0]][a[1]], Bg = g[b2[0]][b2[1]];
  const va = visOf(A.id, a[0], a[1]), vb = visOf(Bg.id, b2[0], b2[1]);
  sfx.swap();
  await Promise.all([tween(va, { x: b2[1], y: b2[0] }, 170, ease.inout), tween(vb, { x: a[1], y: a[0] }, 170, ease.inout)]);
  if (back) {
    sfx.nope();
    await Promise.all([tween(va, { x: a[1], y: a[0] }, 170, ease.inout), tween(vb, { x: b2[1], y: b2[0] }, 170, ease.inout)]);
  }
}
function nudge(a, b2) {
  // A Wither tile can't move: nothing swaps, the gray tile shakes where it is, and a word says why.
  for (const [r, c] of [a, b2]) {
    const g = B.board.grid[r][c];
    if (g.t !== WITHER) continue;
    const v = visOf(g.id, r, c); v.x = c; v.y = r;
    tween(v, { x: c + 0.08 }, 50).then(() => tween(v, { x: c - 0.08 }, 80)).then(() => tween(v, { x: c }, 50)).then(() => { if (B && B.board.grid[r][c] === g) { v.x = c; v.y = r; } });
    flashes.push({ r, c, col: '#b9b4aa', t0: now });
  }
  banner([a, b2].some(([r, c]) => B.board.grid[r][c].stone) ? 'Stone can\u2019t be moved: match beside it to crack it' : 'Wither can\u2019t be moved', 'small');
  sfx.nope();
}

function clearOut(list, n = 8) {
  for (const x of list) {
    const v = vis.get(x.id);
    vis.delete(x.id);
    if (x.keep) continue;
    const d = { r: v ? v.y : x.r, c: v ? v.x : x.c, t: x.t, s: 1, a: 1 };
    dying.push(d);
    tween(d, { s: 1.3 }, 90).then(() => tween(d, { s: 0.2, a: 0 }, 160, ease.inq));
    burst(x.r, x.c, x.t === Bd.UNKNOWN ? 5 : x.t, list.length > 24 ? 4 : n);
  }
}
// New gems wait just above the well, out of sight, from the moment the old ones clear.
function stage(spawns) { for (const s of spawns) vis.set(s.id, { x: s.c, y: s.from - 0.15, s: 1, a: 1, gem: true }); }
// Put every gem's picture back on its own square, at full size, and drop leftovers. Run whenever the
// board comes to rest, so a picture can never be left over another gem or leave a square looking empty.
function resync() {
  if (!B) return;
  const live = new Set();
  for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; if (tw.gem) { tweens.splice(i, 1); tw.done(); } }
  B.board.grid.forEach((row, r) => row.forEach((g, c) => {
    if (!g) return;
    live.add(g.id);
    const v = visOf(g.id, r, c); v.x = c; v.y = r; v.s = 1; v.a = 1;
  }));
  for (const id of [...vis.keys()]) if (!live.has(id)) vis.delete(id);
  dying = [];
}
async function fall(falls, spawns) {
  const jobs = [];
  for (const f of falls) {
    const v = visOf(f.id, f.from, f.c);
    v.y = f.from; v.x = f.c;
    jobs.push(tween(v, { y: f.to }, 120 + 105 * Math.sqrt(f.to - f.from), ease.inq).then(() => bounce(v)));
  }
  const cols = new Set();
  for (const s of spawns) {
    const v = vis.get(s.id) || { x: s.c, y: s.from - 0.15, s: 1, a: 1, gem: true };
    v.x = s.c; v.y = s.from - 0.15; vis.set(s.id, v);
    cols.add(s.c);
    jobs.push(tween(v, { y: s.to }, 140 + 105 * Math.sqrt(s.to - s.from), ease.inq).then(() => bounce(v)));
  }
  for (const c of cols) { previewPop[c] = 0; tween(previewPop, { [c]: 1 }, 260, ease.back); }
  await Promise.all(jobs);
  if (jobs.length) sfx.land();
  dying = [];
}

async function animStep(st, res, chain) {
  const kinds = new Set(st.cleared.map((x) => x.t));
  clearOut(st.cleared); stage(st.spawns);
  for (const s of st.sparks) {
    flashes.push({ r: s.r, c: s.c, col: '#fff2b0', t0: now });
    const v = visOf(s.id, s.r, s.c); v.s = 0.3; tween(v, { s: 1 }, 280, ease.back);
  }
  for (const b of st.blasts) beams.push({ r: b.r, c: b.c, t0: now });
  for (const k of st.cracked || []) { flashes.push({ r: k.r, c: k.c, col: '#ffcf8a', t0: now }); burst(k.r, k.c, WITHER, 5); }
  sfx.match(chain, [...kinds].find((k) => k >= 0 && k < 7) ?? 0);
  if (st.blasts.length) sfx.blast(); else if (st.sparks.length) sfx.spark();
  if (chain >= 2) chainText = { text: `Chain \u00d7${chain}`, t0: now };
  // Every gem that someone gains flies to them (Eric, 25 Dec): mana to the heroes who take it, Blades to
  // whoever strikes with them (the hero in front on your move, the foe in front on theirs), a foe's own
  // color to that foe when it hurries its move, Tide to hydrium it cracks, Lantern to a cloak it tears,
  // Crowns to the purse.
  const pool = {};
  for (const x of st.cleared) (pool[x.t] = pool[x.t] || []).push(x);
  const take = (k, n) => (pool[k] || []).splice(0, n);
  let lag = 0, flew = false;
  if (B.turn === 'hero') {
    for (const m of res.mana) {
      const to = heroEl(m.hero);
      take(m.k, Math.min(m.n, 6)).forEach((x, i) => { gemFly(x.r, x.c, m.k, to, lag + i * 50); flew = true; });
      const at = (lag + FLY_MS() * speed * 0.9) / speed;
      setTimeout(() => popText(to, '+' + m.n, 'k' + m.k + ' mana'), at); landPulse(to, at);
      lag += 40;
    }
    if (res.coin) { sfx.coin(); take(Bd.CROWN, 6).forEach((x, i) => { gemFly(x.r, x.c, Bd.CROWN, $('crowns'), i * 50); flew = true; }); }
    if (res.cracked) { const el = foeEl(res.cracked.foe); take(TIDE, 4).forEach((x, i) => gemFly(x.r, x.c, TIDE, el, i * 50)); }
    if (res.torn) { const el = foeEl(res.torn); take(LANTERN, 4).forEach((x, i) => gemFly(x.r, x.c, LANTERN, el, i * 50)); }
  }
  for (const k of res.sped) { const f = B.foes.find((x) => x.key === k); const el = foeEl(k); if (!f) continue; take(f.colour, 4).forEach((x, i) => { gemFly(x.r, x.c, x.t, el, i * 50); flew = true; }); setTimeout(() => popText(el, 'Sooner!', 'soon'), FLY_MS() * 0.9); landPulse(el, FLY_MS() * 0.9); }
  if (res.hits.length) {
    const striker = B.turn === 'foe' ? foeEl(frontFoe()?.key) : heroEl(lead()?.id);
    take(BLADE, 5).forEach((x, i) => { gemFly(x.r, x.c, BLADE, striker, i * 50); flew = true; });
    landPulse(striker, FLY_MS() * 0.9);
  }
  if (flew) await wait(FLY_MS() * speed * 0.85);
  await wait(240);
  if (res.hits.length) await bladeFx(res.hits, B.turn === 'foe');
  if (res.torn) { const el = foeEl(res.torn); popText(el, 'Cloak torn!', 'heavy'); bloom('fx-sparks', el, { size: 1.6, ms: 800, rise: 10 }); sfx.spark(); }
  if (res.cracked) { sfx.crack(); const el = foeEl(res.cracked.foe); popText(el, `Cracked! Armor ${res.cracked.armor}`, 'heavy'); bloom('fx-chips', el, { size: 1.4, ms: 700, rise: 10 }); sfx.hit(true); }
  showHits(res.hits);
  refresh();
  await fall(st.falls, st.spawns);
}
function bounce(v) { const y = v.y; return tween(v, { y: y - 0.06 }, 60).then(() => tween(v, { y }, 70, ease.inq)); }

async function settleBoard(at) {
  let extra = false, chain = 0;
  const wasChoked = Bt.choked(B);
  for (let guard = 0; guard < 60; guard++) {
    const st = Bd.step(B.board, chain === 0 ? at : null);
    if (!st) break;
    chain++;
    if (st.extra) extra = true;
    // For the book of deeds: the longest chain and any five in a line, on the company's own moves.
    if (B.turn === 'hero') { B.maxChain = Math.max(B.maxChain || 0, chain); if (st.groups && st.groups.some((g) => g.power >= 5)) B.fives = (B.fives || 0) + 1; }
    const res = Bt.applyStep(B, st);
    if (res.half && !wasChoked && chain === 1) banner('The Wither chokes the board: half mana', 'small');
    await animStep(st, res, chain);
    if (B.over) break;
  }
  if (!B.over && !Bd.hasMove(B.board.grid)) await shuffleBoard();
  resync();
  return extra;
}
async function shuffleBoard(done = false) {
  banner('No moves left: the gems are shaken up', 'small');
  sfx.shuffle();
  await wait(500);
  const old = new Map(B.board.grid.flat().map((g) => [g.id, vis.get(g.id)]));
  if (!done) Bd.reshuffle(B.board);
  for (const id of [...vis.keys()]) if (!B.board.grid.some((row) => row.some((g) => g.id === id))) vis.delete(id);
  const jobs = [];
  B.board.grid.forEach((row, r) => row.forEach((g, c) => { const v = old.get(g.id) || visOf(g.id, r, c); vis.set(g.id, v); jobs.push(tween(v, { x: c, y: r }, 420, ease.inout)); }));
  await Promise.all(jobs);
}

async function playerMove(a, b2) {
  if (busy || !B || B.over || B.turn !== 'hero' || picking) return;
  selected = null; closeAbilities();
  const g = B.board.grid;
  if (g[a[0]][a[1]].t === WITHER || g[b2[0]][b2[1]].t === WITHER) return nudge(a, b2);
  if (!Bd.swapMatches(g, a, b2)) { busy = true; sfx.swapBack(); await animSwap(a, b2, true); busy = false; return; }
  busy = true; idle(); refresh();
  await animSwap(a, b2);
  Bd.swapCells(g, a, b2);
  const extra = await settleBoard([a, b2]);
  await afterMove(extra);
}

async function afterMove(extra) {
  const wasFoe = B.turn === 'foe';
  const r = Bt.endMove(B, extra);
  if (r) await showFoeActs(r);
  setTurn();
  if (B.over) return finish();
  if (extra) { sfx.extra(); banner(wasFoe ? 'The foes go again' : 'Extra turn!'); await wait(450); }
  if (B.turn === 'foe') return foeMove();
  resync();
  busy = false; refresh(); idle();
}

async function showFoeActs({ acts, spread, shuffled, healed = [], guestAct = null }) {
  for (const act of acts) {
    const f = B.foes.find((x) => x.key === act.foe), el = foeEl(act.foe);
    el && el.classList.add('acting');
    // The foe that acts steps forward on a card of its own: what it does, then what it did (Eric, 27 Dec).
    const sp = spotlight(f, act);
    sfx.foe(f.id);
    if (!sp) banner(`${f.short}: ${act.name}`, 'small');
    await wait(sp ? 750 : 300);
    await foeMoveFx(f, act);
    showHits(act.hits);
    if (sp) spotResult(act);
    if (act.stole) { popText($('crowns'), `\u2212${act.stole} Crowns`, 'slow'); sfx.coin(); }
    if (act.slip) popText(el, `Slipping away: ${act.slip} of ${f.move.escape || f.moves.find((m) => m.escape).escape}`, 'soon');
    if (act.alarm) banner('The alarm!');
    for (const m of act.mended || []) { popText(foeEl(m.foe), '+' + m.n, 'heal'); bloom('fx-heal', foeEl(m.foe), { size: 1.2, ms: 700, rise: 14 }); }
    for (const k of act.rallied || []) popText(foeEl(k), 'Sooner!', 'soon');
    if (act.armored) popText(foeEl(act.foe), `Armor +${act.armored}`, 'slow');
    if (act.called) { buildCards(); refresh(); layout(); const ne = foeEl(act.called); if (ne) { ne.animate([{ transform: 'translateY(-30px) scale(0.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420 / speed, easing: 'ease-out' }); popText(ne, 'Called to the line', 'soon'); } }
    for (const c of act.laid) { flashes.push({ r: c.r, c: c.c, col: '#b9b4aa', t0: now }); burst(c.r, c.c, WITHER, 6); const v = visOf(c.id, c.r, c.c); v.s = 0.4; tween(v, { s: 1 }, 300, ease.back); }
    if (act.laid.length) sfx.wither();
    refresh();
    await wait(sp ? 900 : 520);
    if (sp) await spotOff();
    el && el.classList.remove('acting');
  }
  if (spread.length) {
    for (const c of spread) { flashes.push({ r: c.r, c: c.c, col: '#8d8880', t0: now }); const v = visOf(c.id, c.r, c.c); v.s = 0.6; tween(v, { s: 1 }, 260, ease.back); }
    sfx.wither();
    await wait(320);
  }
  // The board was already shaken up by the rules: move each gem's picture to where it went.
  if (guestAct && guestAct.freed) {
    banner(`${B.guest.name}: ${B.guest.move}`, 'small');
    bloom('fx-ward', $('guest'), { size: 2.2, ms: 800, rise: 10 }); sfx.spark();
    for (const k of guestAct.freed) bloom('fx-ward', foeEl(k), { size: 1.6, ms: 900, rise: 16 });
    for (const x of guestAct.healed) { popText(heroEl(x.hero), '+' + x.heal, 'heal'); bloom('fx-heal', heroEl(x.hero), { size: 1.1, ms: 700, rise: 14 }); }
    // Sorsha's planting and Maren's cure: Wither tiles turn back into gems where they lie.
    for (const t of guestAct.bloomed || []) { flashes.push({ r: t.r, c: t.c, col: '#c4ec86', t0: now }); burst(t.r, t.c, t.t, 6); const v = visOf(t.id, t.r, t.c); v.s = 0.4; tween(v, { s: 1 }, 340, ease.back); }
    // Dael's playing: a note flies to each hero, and their mana fills.
    for (const x of guestAct.mana || []) { const to = heroEl(x.hero); fly('fx-sparks', $('guest'), to, { size: 40, ms: 420, spin: true }); setTimeout(() => popText(to, '+' + x.n, 'mana'), 420); landPulse(to, 420); }
    refresh(); await wait(600);
  } else if (guestAct) {
    const to = foeEl(guestAct.foe), from = $('guest');
    banner(`${B.guest.name}: ${B.guest.move}`, 'small');
    await fly(B.guest.id === 'alance' ? 'fx-alance' : B.guest.id === 'hadley' ? 'fx-warcry' : 'fx-arrow', from, to, { size: B.guest.id === 'alance' ? 90 : 60, ms: 420, arc: 50 });
    bloom('fx-burst', to, { size: 1.8, ms: 650 }); sfx.hit(true); shake(to);
    popText(to, 'Heavy blow! \u2212' + guestAct.harm, 'heavy');
    refresh(); await wait(450);
  }
  if (healed.length) { for (const x of healed) { popText(heroEl(x.hero), '+' + x.heal, 'heal'); bloom('fx-heal', heroEl(x.hero), { size: 1.1, ms: 700, rise: 14 }); } refresh(); await wait(300); }
  if (shuffled && !B.over) await shuffleBoard(true);
  if (!B.over && !Bd.hasMove(B.board.grid)) await shuffleBoard();
}

// The spotlight: a large card over the board for the foe whose move lands. Off in Settings for those who'd rather not wait.
function spotlight(f, act) {
  if (S.settings.spot === false) return null;
  const m = (f.moves || [f.move]).find((x) => x.id === act.move) || f.move;
  const el = $('spot');
  el.innerHTML = `<img class="spic" src="${f.pic}" alt=""><span class="stx"><b>${f.name}</b><span class="smv"><i>${MOVE_ICON[act.move] || '!'}</i>${act.name}</span><span class="sdo">${m.text ? m.text[0].toUpperCase() + m.text.slice(1) + '.' : ''}</span><span class="sres"></span></span>`;
  el.hidden = false; el.classList.remove('off');
  const r = ($('boardwrap') || document.body).getBoundingClientRect(); el.style.left = `${r.left + r.width / 2}px`; el.style.top = `${r.top + r.height * 0.42}px`; el.style.setProperty('--w', `${Math.min(r.width - 16, 460)}px`);
  void el.offsetWidth; el.classList.add('on');
  return el;
}
function spotResult(act) {
  const el = $('spot'); if (!el || el.hidden) return;
  const name = (id) => (B.heroes.find((h) => h.id === id) || {}).short || '';
  const bits = act.hits.filter((h) => h.hero).map((h) => h.warded ? `${name(h.hero)} turned it aside` : `${name(h.hero)} −${h.harm}`);
  if (act.laid && act.laid.length) bits.push(`${act.laid.length} Wither tile${act.laid.length > 1 ? 's' : ''}`);
  if (act.stole) bits.push(`−${act.stole} Crowns`);
  if (act.mended && act.mended.length) bits.push(act.mended.map((x) => `${(B.foes.find((q) => q.key === x.foe) || {}).short} +${x.n}`).join(', '));
  if (act.armored) bits.push(`Armor +${act.armored}`);
  if (act.called) bits.push('One more foe joins');
  if (act.rallied && act.rallied.length) bits.push('Its allies move sooner');
  el.querySelector('.sres').textContent = bits.join(' \u00b7 ');
  el.classList.add('done');
}
async function spotOff() { const el = $('spot'); el.classList.remove('on', 'done'); el.classList.add('off'); await wait(220); el.hidden = true; }

async function foeMove() {
  busy = true;
  await wait(900);
  if (paused) await new Promise((r) => (resumeWait = r));
  if (!B || B.over) return;
  const mv = Bt.chooseMove(B, 'foe');
  if (!mv) { await shuffleBoard(); return afterMove(false); }
  highlight = mv;
  await wait(480);
  highlight = null;
  await animSwap(mv[0], mv[1]);
  Bd.swapCells(B.board.grid, mv[0], mv[1]);
  const extra = await settleBoard(mv);
  await afterMove(extra);
}

async function useAbility(heroId, abilityId) {
  if (busy || !B || B.turn !== 'hero' || B.over) return;
  const h = B.heroes.find((x) => x.id === heroId), a = h.abilities.find((x) => x.id === abilityId);
  if (!Bt.canCast(B, h, a)) return;
  closeAbilities();
  if (a.target === 'gem') {
    picking = { hero: heroId, ability: abilityId }; sfx.target();
    $('pick').hidden = false;
    $('picktext').innerHTML = `<img src="${a.icon}" alt=""><span><b>Tap a gem</b>Every gem of that color becomes a Blade.</span>`;
    document.body.classList.add('pickgem');
    setTurn(); refresh();
    return;
  }
  if (a.target === 'stars') return openStars(heroId, abilityId);
  if (a.target === 'foe') {
    // Never assume the target: the player picks one (Eric, 25 Dec).
    picking = { hero: heroId, ability: abilityId, foe: true }; sfx.target();
    $('pick').hidden = false;
    $('picktext').innerHTML = `<img src="${a.icon}" alt=""><span><b>Choose a foe</b>for ${a.name}. Each card shows what it will do.</span>`;
    document.body.classList.add('pickfoe');
    setTurn(); refresh();
    return;
  }
  await runCast(heroId, abilityId, null);
}
// Read the Stars: the row about to fall and another, side by side; the player picks which falls.
function openStars(heroId, abilityId) {
  const d = Bt.starsDeal(B);
  const row = (kinds) => kinds.map((k) => `<img src="${gemIcon(k)}" alt="${KIND_NAMES[k] || ''}">`).join('');
  const card = $('abil');
  card.innerHTML = `
    <button class="close" id="abx" aria-label="Close"></button>
    <div class="ahead"><span class="aname">Read the Stars</span></div>
    <p class="note">Which row falls next?</p>
    <button class="starsrow ghost" data-c="keep"><span class="srow">${row(d.now)}</span><b>The row as it is</b></button>
    <button class="starsrow ghost" data-c="alt"><span class="srow">${row(d.alt)}</span><b>The other row</b></button>`;
  placeBeside(card, heroEl(heroId), false);
  card.querySelector('#abx').addEventListener('click', () => { B.starsAlt = null; closeAbilities(); });
  card.querySelectorAll('.starsrow').forEach((b) => b.addEventListener('click', () => { unlock(); closeAbilities(); runCast(heroId, abilityId, b.dataset.c); }));
}
function nudgePick() { const el = $('pick'); el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); }
function cancelPick() { picking = null; $("pick").hidden = true; document.body.classList.remove('pickfoe', 'pickgem'); if (B) { setTurn(); refresh(); } }
async function runCast(heroId, abilityId, arg) {
  busy = true; selected = null; idle();
  const fx = Bt.cast(B, heroId, abilityId, arg);
  if (!fx) { busy = false; return; }
  const h = B.heroes.find((x) => x.id === heroId), a = h.abilities.find((x) => x.id === abilityId);
  banner(a.name, 'small');
  const hel = heroEl(heroId); hel && hel.classList.add('casting'); setTimeout(() => hel && hel.classList.remove('casting'), 700);
  sfx.ability(abilityId);
  bark(h.id, abilityId);
  await abilityFx(h, abilityId, fx);
  showHits(fx.hits);
  for (const d of fx.delayed) popText(foeEl(d.foe), `+${d.by} turn${d.by > 1 ? 's' : ''}`, 'slow');
  for (const x of fx.heals || []) popText(heroEl(x.hero), '+' + x.heal, 'heal');
  for (const x of fx.mana || []) { popText(heroEl(x.hero), '+' + x.n, 'mana'); landPulse(heroEl(x.hero), 0); }
  if (fx.torn) popText(foeEl(fx.torn), 'Cloak torn!', 'heavy');
  if (fx.coin) floater('+' + fx.coin, 'k6', null, $('crowns'));
  for (const t of fx.turned) { flashes.push({ r: t.r, c: t.c, col: t.t === BLADE ? '#e8eef4' : '#ff9a40', t0: now }); burst(t.r, t.c, t.t, 5); const v = visOf(t.id, t.r, t.c); v.s = 0.5; tween(v, { s: 1 }, 300, ease.back); }
  if (fx.removed) { clearOut(fx.removed.removed.map((x) => ({ ...x }))); stage(fx.removed.spawns); await wait(220); await fall(fx.removed.falls, fx.removed.spawns); }
  refresh();
  await wait(450);
  // Gems an ability turns that make a line of four or more earn an extra turn, as a move's would (Eric, 25 Dec).
  const extra = !B.over && fx.settle ? await settleBoard(null) : false;
  resync();
  if (B.over) { setTurn(); return finish(); }
  if (fx.quick) { busy = false; refresh(); idle(); return; }
  await afterMove(extra);
}

// ---------- input ----------
let down = null;
const cellAt = (e) => {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left - padX, y = e.clientY - r.top - padTop;
  const c = Math.floor(x / cell), rr = Math.floor(y / cell);
  return Bd.inside(rr, c) ? [rr, c] : null;
};
canvas.addEventListener('pointerdown', (e) => {
  unlock();
  const at = cellAt(e);
  if (!at || busy || !B || B.turn !== 'hero' || B.over) return;
  if (picking && picking.foe) { sfx.nope(); nudgePick(); return; }
  if (picking) {
    const t = B.board.grid[at[0]][at[1]].t;
    if (t === WITHER || t === BLADE) { sfx.nope(); return; }
    const p = picking; cancelPick();
    runCast(p.hero, p.ability, t);
    return;
  }
  down = { at, x: e.clientX, y: e.clientY, moved: false };
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!down || down.moved) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.32) return;
  down.moved = true;
  const [r, c] = down.at;
  const to = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
  if (Bd.inside(...to)) playerMove(down.at, to);
});
canvas.addEventListener('pointerup', () => {
  if (!down) return;
  const d = down; down = null;
  if (d.moved) return;
  if (selected && Bd.adjacent(selected, d.at)) return playerMove(selected, d.at);
  if (selected && selected[0] === d.at[0] && selected[1] === d.at[1]) { selected = null; return; }
  selected = d.at; sfx.pick(); closeAbilities();
});
canvas.addEventListener('pointercancel', () => { down = null; });
function idle() {
  hintMove = null;
  if (!B || B.over || B.turn !== 'hero') return;
  const moves = Bd.allMoves(B.board.grid);
  hintMove = moves.length ? moves[Math.floor(moves.length / 2)] : null;
  hintAt = now + 6000;
}
on('pickcancel', cancelPick);

// ---------- screens ----------
const overlay = $('overlay');
// Leaving the vault heist's screens, its great iron door swings shut behind the company.
function leftVault(cls) { if (!overlay.hidden && overlay.querySelector('.dlg.vaultdlg') && !/vaultdlg/.test(cls)) sfx.vaultShut(); }
function dialog(html, cls = '') {
  closeAbilities(); leftVault(cls);
  overlay.innerHTML = `<div class="dlg ${cls}">${html}</div>`;
  overlay.hidden = false;
  // The camp's fire and the vault's dark play softly under the music while their screens are up.
  ambience(/\bcamp\b/.test(cls) ? 'world/camp' : /vaultdlg/.test(cls) ? 'world/vault' : null);
  return overlay.firstElementChild;
}
function closeDialog() { leftVault(''); overlay.hidden = true; overlay.innerHTML = ''; ambience(null); }
function btn(id, text, cls = 'primary') { return `<button id="${id}" class="${cls}">${text}</button>`; }
function on(id, fn) { const el = $(id); if (el) el.addEventListener('click', () => { unlock(); fn(); }); }

// ---------- the campaign: title, Ouldeon's tale, the map, the camp ----------
const camp = () => S.camp;
const seen = (key) => camp().seen.includes(key);
const markSeen = (key) => { if (!seen(key)) { camp().seen.push(key); Save.save(S); } };
const CH = C.CHAPTERS[0];
const purse = () => `<div class="purse2"><span><img src="${gemIcon(6)}" alt="">${S.crowns}</span><span><img src="art/ic-iron.webp" alt="">${camp().iron} Iron</span>${C.vaultOpen(camp()) && !camp().playtest ? `<span class="${camp().keys >= C.KEYS_FOR_VAULT ? 'keysready' : ''}"><img src="${KEY_ICON}" alt="">${camp().keys} of ${C.KEYS_FOR_VAULT} keys</span>` : ''}${camp().militia ? `<span><img src="art/fg-militia.webp" alt="">${camp().militia} militia</span>` : ''}</div>`;

function title() {
  B = null; vis.clear();
  document.body.dataset.screen = 'title';
  music(CALM);
  if (foxGiftNote) { foxGiftNote = false; return keyTold('gift', title); }
  // A browser that won't keep saves (full, or blocking storage): say so once, with the way to keep a copy.
  if (Save.saveFailed() && !title.toldFail) { title.toldFail = true; dialog(`<div class="h">This browser isn\u2019t keeping your progress</div><p class="note">The game tried to save and the browser said no, so your progress may be gone next time. Export it now to keep a copy, and import it if the game ever starts over.</p><div class="row pinned">${btn('fexp', 'Export progress', 'primary gold')}${btn('fok', 'Not now', 'ghost')}</div>`, 'intro'); on('fexp', () => { sfx.pick(); settings(title); }); on('fok', () => { sfx.pick(); title(); }); return; }
  // A save brought back on loading: say so once, so the player knows their tale is safe.
  { const r = Save.recoveredFrom(); if (r && !title.toldBack) { title.toldBack = true; dialog(`<div class="h">Your progress is back</div><p class="note">This device had kept a copy of your company with ${r.won} battle${r.won === 1 ? '' : 's'} won, more than the save that opened, so the game has brought it back.</p><div class="row pinned">${btn('rback', 'Carry on', 'primary gold')}</div>`, 'intro'); on('rback', () => { sfx.pick(); title(); }); return; } }
  const lv = S.settings.level;
  const ch = C.currentChapter(camp()), CHN = C.CHAPTERS.indexOf(ch) + 1;
  const won = ch.battles.filter((b) => camp().won[b.id]).length;
  const started = Object.keys(camp().won).length > 0 || seen('c1:intro');
  dialog(`
    <div class="ttl">The Company<br>of the Oak</div>
    <div class="sub">A tale from Wellon</div>
    <p class="lede">Chapter ${CHN}, ${ch.name}. ${won ? `${won} of ${ch.battles.length} battles won.` : 'Ouldeon has a tale to tell.'}</p>
    <div class="pills">${['gentle', 'steady', 'hard'].map((l) => `<button class="pill ${l === lv ? 'on' : ''}" data-lv="${l}">${cap(l)}</button>`).join('')}</div>
    <div class="row">${btn('begin', started ? 'Carry on' : 'Begin the tale', 'primary gold')}</div>
    ${C.trialOpen(camp()) ? (() => { const t = C.trialFor(camp()), k = camp().trials; return `<div class="row">${btn('trial', `<img class="bi" src="art/tw-${t.twist}.webp" alt="">Today\u2019s Trial \u00b7 ${C.TWISTS[t.twist].name}${t.done ? ' \u00b7 won today' : k.streak > 1 && k.last === C.dayBefore(t.trial) ? ` \u00b7 ${k.streak} days in a row` : ''}`, t.done ? 'ghost' : 'ghost trialbtn')}</div>`; })() : ''}
    ${Object.keys(camp().met).length ? `<div class="row">${btn('bestiary', '<img class="bi" src="art/md-tale.webp" alt="">Ouldeon\u2019s bestiary', 'ghost')}</div>` : ''}
    ${C.vaultOpen(camp()) ? `<div class="row">${btn('vault', `<img class="bi" src="art/ic-vault.webp" alt="">The vault heist \u00b7 ${camp().keys} of ${C.KEYS_FOR_VAULT} keys`, camp().keys >= C.KEYS_FOR_VAULT ? 'ghost trialbtn' : 'ghost')}</div>` : ''}
    ${C.roadOpen(camp()) ? `<div class="row">${btn('road', `The Long Road${camp().road.best ? ` \u00b7 best mile ${camp().road.best}` : ''}`, 'ghost')}</div>` : ''}
    <div class="row small">${btn('howto', 'How to play', 'ghost')}${btn('settings', 'Settings', 'ghost')}<a class="ghost book" href="${LIBRARY_URL}"><img src="art/ui-md-ledger.webp" alt="">Library</a></div>
    ${Save.newerSave() ? `<p class="learned">This device holds progress from a newer version of the game (v${Save.newerSave()}). Reload the page to update; until then nothing here is saved, so nothing is lost.</p>` : ''}
    <div class="ver">v${Bt.VERSION}</div>`, 'title');
  overlay.querySelectorAll('.pill').forEach((p) => p.addEventListener('click', () => {
    S.settings.level = p.dataset.lv; Save.save(S);
    overlay.querySelectorAll('.pill').forEach((q) => q.classList.toggle('on', q === p));
  }));
  on('begin', () => map());
  on('road', () => { sfx.pick(); intro(C.roadBattle(camp())); });
  on('trial', () => { sfx.pick(); intro(C.trialFor(camp())); });
  on('vault', () => { sfx.pick(); vaultIntro(title); });
  on('bestiary', () => { sfx.bookOpen(); bestiary(title); });
  on('howto', () => howto(title));
  on('settings', () => settings(title));
}

// Ouldeon tells a page at a time. The box is sized for the longest page, so nothing jumps.
function tale(pages, key, then, heading = 'Ouldeon', track = OULDEON, voiceKeys = null) {
  let i = 0;
  music(track);
  const longest = pages.reduce((a, b) => (b.length > a.length ? b : a), '');
  dialog(`
    <button class="close" id="x" aria-label="Skip"></button>
    <div class="teller"><img src="art/pt-ouldeon.webp" alt=""><b>${heading}</b><img class="book" src="art/md-tale.webp" alt=""></div>
    <div class="page"><p class="ghostp" aria-hidden="true">${longest}</p><p class="real" id="pg"></p></div>
    <div class="dots">${pages.map((_, k) => `<i data-k="${k}"></i>`).join('')}</div>
    <div class="row pinned">${btn('next', 'Go on', 'primary gold')}</div>`, 'tale');
  const show = () => {
    $('pg').textContent = pages[i];
    overlay.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    $('next').textContent = i === pages.length - 1 ? 'Close the book' : 'Go on';
    if (voiceKeys) speak(voiceKeys[i]);
  };
  const done = () => { hush(); if (key) markSeen(key); then(); };
  show();
  on('next', () => { sfx.pick(); if (i < pages.length - 1) { i++; show(); } else done(); });
  on('x', done);
}

// Ouldeon opens each chapter the first time you reach it.
function chapterTale(ch, then) { tale(ch.intro, ch.id + ':intro', then, 'Ouldeon', OULDEON, ch.intro.map((_, k) => `${ch.id}-intro-${k + 1}`)); }
function chapterOutro(ch, then) { tale(ch.outro, ch.id + ':outro', then, 'Ouldeon', HORNS, ch.outro.map((_, k) => `${ch.id}-outro-${k + 1}`)); }
let mapCh = null;
function map(chArg = null) {
  B = null; vis.clear();
  const c = camp();
  const ch = chArg || (mapCh && C.chapterOpen(c, mapCh) ? mapCh : C.currentChapter(c));
  mapCh = ch;
  if (!seen(ch.id + ':intro')) return chapterTale(ch, () => map(ch));
  document.body.dataset.screen = 'map';
  music(CALM);
  const n = C.CHAPTERS.indexOf(ch), next = C.nextBattle(c, ch);
  const prevCh = C.CHAPTERS[n - 1], nextCh = C.CHAPTERS[n + 1];
  const nextOpen = nextCh && C.chapterOpen(c, nextCh);
  const campAt = ch.camp || C.CAMP_AT;
  const road = ch.battles.map((b, k) => {
    const [x0, y0] = k ? ch.battles[k - 1].at : campAt, [x1, y1] = b.at;
    const mx = (x0 + x1) / 2 + (k % 2 ? 6 : -6), my = (y0 + y1) / 2;
    return `<path d="M${x0} ${y0} Q${mx} ${my} ${x1} ${y1}" class="${c.won[b.id] ? 'lit' : C.isOpen(c, b) ? 'open' : ''}"/>`;
  }).join('');
  const kindMark = (b) => (b.type === 'forgery' ? '<b class="kind">Forgery</b>' : b.type === 'heist' ? '<b class="kind">Heist</b>' : b.type === 'siege' ? '<b class="kind">Siege</b>' : '');
  const firstPic = (b) => (b.type === 'forgery' ? 'art/ab-orders.webp' : Bt.FOES[b.foes[b.boss ? 0 : 0]].pic);
  dialog(`
    <div class="mapbox tint-${ch.tint || 'none'}">
      <img class="mapimg" src="${ch.map}" alt="">
      <svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none">${road}</svg>
      <button class="node campnode ${campAlert() ? 'alert' : ''}" id="camp" style="left:${campAt[0]}%;top:${campAt[1]}%"><img src="art/md-camp.webp" alt=""><span>Camp</span></button>
      ${ch.battles.map((b, k) => {
        const open = C.isOpen(c, b), done = !!c.won[b.id];
        return `<button class="node ${open ? 'open' : 'locked'} ${done ? 'done' : ''} ${b === next ? 'next' : ''} ${b.boss ? 'boss' : ''}" data-b="${b.id}" style="left:${b.at[0]}%;top:${b.at[1]}%" ${open ? '' : 'disabled'}>
          <img src="${firstPic(b)}" alt=""><i>${done ? '\u2713' : k + 1}</i><span>${b.name}</span>${kindMark(b)}</button>`;
      }).join('')}
      <button class="close" id="x" aria-label="Title"></button>
      <div class="maphead">${prevCh ? '<button class="chev" id="prevch" aria-label="Chapter before">\u2039</button>' : ''}<div><b>Chapter ${n + 1}</b><span>${ch.name}</span></div>${nextOpen ? '<button class="chev" id="nextch" aria-label="Next chapter">\u203a</button>' : ''}</div>
      ${purse()}
    </div>
    <div class="row pinned">${next ? btn('go', `Next: ${next.name}`, 'primary gold') : nextOpen ? btn('gonext', `On to chapter ${n + 2}`, 'primary gold') : btn('outro', 'Ouldeon\u2019s ending', 'primary gold')}${C.chapterDone(c, ch) ? btn('bounty', C.jobFor(c, ch) ? 'Bounties and jobs' : 'Bounties', 'ghost') : ''}${c.joined.includes('fox') && c.keys >= C.KEYS_FOR_VAULT ? btn('vaultgo', '<img class="bi" src="art/ic-vault.webp" alt="">The vault', 'ghost trialbtn') : ''}${btn('camp2', campAlert() ? 'Camp <i class="dot"></i>' : 'Camp', 'ghost')}</div>`, 'map');
  overlay.querySelectorAll('.node[data-b]').forEach((nd) => nd.addEventListener('click', () => { unlock(); sfx.pick(); intro(C.battleById(nd.dataset.b)); }));
  on('go', () => intro(next));
  on('gonext', () => map(nextCh));
  on('prevch', () => { sfx.pick(); map(prevCh); });
  on('nextch', () => { sfx.pick(); map(nextCh); });
  on('outro', () => chapterOutro(ch, () => map(ch)));
  on('camp', () => campScreen());
  on('camp2', () => campScreen());
  on('bounty', () => { sfx.pick(); bountyBoard(ch); });
  on('vaultgo', () => { sfx.pick(); vaultIntro(() => map(ch)); });
  on('x', title);
}

// The bounty board of a place whose chapter is done: two optional fights, for Iron and Crowns (the plan's draft).
function bountyBoard(ch) {
  const c = camp(), list = C.bountiesFor(c, ch);
  dialog(`
    <button class="close" id="x" aria-label="Back to the map"></button>
    <div class="h">Bounty board</div>
    <p class="said"><img src="art/pt-ouldeon.webp" alt="">Every place has its loose ends. These fights${list.some((b) => b.job) ? ', and the jobs for The Fox and Pike,' : ''} don't change the tale, but they pay, and each one won makes the next a little harder.</p>
    <div class="bounties">${list.map((b) => `<button class="bounty" data-b="${b.id}">
      <span class="bpics">${b.job === 'forgery' ? `<img src="${Bt.HEROES.pike.pic}" alt="">${Object.keys(b.goal.need).map((k) => `<img class="gm" src="${gemIcon(+k)}" alt="">`).join('')}` : b.job === 'heist' ? `<img src="${Bt.HEROES.fox.pic}" alt=""><img class="gm" src="art/ic-lock.webp" alt=""><img src="${Bt.FOES.guard.pic}" alt="">` : b.foes.map((id) => `<img src="${Bt.FOES[id].pic}" alt="">`).join('')}</span>
      <span class="btext"><b>${b.name}</b><span><img src="art/ic-iron.webp" alt="">${b.iron} Iron \u00b7 <img src="art/gem-crown.webp" alt="">${b.purse} Crowns</span></span></button>`).join('')}</div>
    <p class="learned">Bounties won here: ${c.bounties[ch.id] || 0}</p>`, 'intro bountybox');
  overlay.querySelectorAll('.bounty').forEach((x) => x.addEventListener('click', () => { unlock(); sfx.pick(); intro(list.find((b) => b.id === x.dataset.b)); }));
  on('x', () => map(ch));
}

function heroChip(id, extra = '') { const H = Bt.HEROES[id]; return `<span class="hchip ${extra}"><img src="${H.pic}" alt="">${H.short}</span>`; }

// How many freed folk go with the company: one if the camp has one, unless the player picks fewer.
let pendingMilitia = 1;
function intro(b, quiet = false) {
  const c = camp(), party = C.partyFor(c, b);
  dialog(`
    <button class="close" id="x" aria-label="Back to the map"></button>
    <div class="h">${b.name}</div>
    ${b.trial ? `<div class="twist"><img src="art/tw-${b.twist}.webp" alt=""><img src="art/ic-trial.webp" alt=""><span><b>${C.TWISTS[b.twist].name}</b>${C.TWISTS[b.twist].text}</span></div>` : ''}
    ${b.goal ? `<div class="goalline">${goalTiles(b.goal.need, null)}<span class="gmoves">${b.goal.moves} moves</span></div>` : ''}
    ${b.heist ? `<div class="goalline"><span class="gtile"><span class="lockicon"></span><b>${b.heist.locks}</b> locks to pick</span></div>` : ''}
    ${(b.foes || []).length ? `<div class="foeline">${b.foes.map((id) => { const d = Bt.FOES[id]; return `<div class="fi"><img class="bigpic" src="${d.pic}" alt=""><b>${d.short}</b><span>${(d.moves || [d.move]).map((m) => `${m.name}: ${m.text}`).join('; then ')}, every ${d.move.every} turns</span></div>`; }).join('')}</div>` : ''}
    <p class="said"><img src="art/pt-ouldeon.webp" alt="">${b.intro}</p>
    <div class="partyline"><span class="lbl">Front to back${c.joined.length > 1 ? ': tap two heroes to swap places' : ''}</span>${C.lineFor(c, b).map((id, k) => `<button class="hchip swap ${party.includes(id) ? '' : 'rest'}" data-h="${id}"><img src="${Bt.HEROES[id].pic}" alt="">${Bt.HEROES[id].short}${party.includes(id) ? '' : '<i>rests</i>'}</button>`).join('')}</div>
    ${c.grit[b.id] ? `<p class="learned">${gritLine(b, c.grit[b.id])}</p>` : ''}
    ${c.militia > 0 ? `<div class="militia"><img class="mpt" src="art/pt-militia.webp" alt=""><span><b>Militia</b> ${c.militia} freed ${c.militia > 1 ? 'folk wait' : 'person waits'} at the camp. One can come along: 1 more Armor for every hero this battle.</span><span class="step"><button class="ghost small" id="mminus" aria-label="Fewer">\u2212</button><b id="mnum">${Math.min(pendingMilitia, c.militia)}</b><button class="ghost small" id="mplus" aria-label="More">+</button></span></div>` : ''}
    ${b.road ? `<p class="learned">Mile ${b.road} \u00b7 farthest so far: ${c.road.best ? `mile ${c.road.best}` : 'none yet'}. Pays ${b.iron} Iron and ${b.purse} Crowns.</p>` : b.bounty ? `<p class="learned">Pays ${b.iron} Iron and ${b.purse} Crowns.</p>` : b.trial ? `<p class="learned">${b.done ? 'Won today already: a win now pays 10 Crowns. A new Trial comes tomorrow.' : `Pays ${b.iron} Iron and ${b.purse} Crowns${c.trials.last === C.dayBefore(b.trial) ? `, and ${10 * Math.min(4, c.trials.streak)} more for days in a row` : ''}.${c.charms.includes('ember') ? '' : ' The first Trial won also brings the Ember charm.'}`}</p>` : ''}
    <div class="row pinned">${b.vault && !b.ready ? btn('x2', 'Back', 'primary gold') : btn('fight', c.won[b.id] ? 'Fight again' : b.vault ? 'Open the vault' : 'Fight', 'primary gold')}${btn('tocamp', campAlert() ? 'Camp first <i class="dot"></i>' : 'Camp first', 'ghost')}</div>`, 'intro');
  if (!quiet) speak(b.id + '-intro');
  let swapFrom = null;
  overlay.querySelectorAll('.hchip.swap').forEach((x) => x.addEventListener('click', () => {
    unlock(); sfx.pick();
    if (!swapFrom) { swapFrom = x.dataset.h; x.classList.add('on'); return; }
    const a = swapFrom, z = x.dataset.h; swapFrom = null;
    if (a !== z) { const o = c.order, i = o.indexOf(a), j = o.indexOf(z); [o[i], o[j]] = [o[j], o[i]]; Save.save(S); }
    intro(b, true);
  }));
  const setM = (d) => { pendingMilitia = Math.max(0, Math.min(C.MILITIA_PER_BATTLE, c.militia, Math.min(pendingMilitia, c.militia) + d)); $('mnum').textContent = pendingMilitia; sfx.pick(); };
  on('mminus', () => setM(-1));
  on('mplus', () => setM(1));
  on('fight', () => { hush(); start(b); });
  on('tocamp', () => { hush(); campScreen(() => intro(b)); });
  on('x2', () => title());
  on('x', () => (b.road || b.trial || b.vault ? title() : b.bounty ? bountyBoard(C.CHAPTERS.find((ch) => ch.id === b.bounty)) : map()));
}
// What a lost battle taught the company, for its next try (balance pass, 25 Dec: a heist and a forgery learn too).
function gritLine(b, g) {
  if (b.type === 'heist') return `The company knows the house now: the alarm comes ${g} turn${g > 1 ? 's' : ''} later.`;
  if (b.type === 'forgery') return `Pike has practiced the hand: ${g} more move${g > 1 ? 's' : ''} for the forgery.`;
  return `The company has learned these foes: they start with ${g * 5}% less Life.`;
}
// A forgery's list: each gem it needs, with how many so far.
function goalTiles(need, got) {
  return Object.entries(need).map(([k, n]) => `<span class="gtile" data-k="${k}"><img src="${gemIcon(+k)}" alt="${KIND_NAMES[+k]}"><b>${got ? `${got[k]}/${n}` : n}</b></span>`).join('');
}

function start(b, seed = null) {
  closeDialog(); cancelPick();
  battleNo++;
  const sd = seed ?? (params.has('seed') ? Number(params.get('seed')) + battleNo - 1 : (Date.now() ^ (battleNo * 2654435761)) >>> 0);
  const militia = C.takeMilitia(camp(), pendingMilitia);
  if (militia) Save.save(S);
  picking = null; $('pick').hidden = true; document.body.classList.remove('pickfoe', 'pickgem');
  B = Bt.newBattle({ seed: sd, fight: b, party: C.partyFor(camp(), b), level: S.settings.level, stats: (id) => C.heroStats(id, camp()), memory: camp().memory, militia, grit: camp().grit[b.id] || 0 });
  for (const f of B.foes) C.meetFoe(camp(), f.id);
  if (b.boss) setTimeout(() => sfx.boss(), 600);
  vis.clear(); dying = []; parts = []; beams = []; flashes = [];
  document.body.dataset.screen = 'battle';
  document.body.dataset.party = B.heroes.length;
  // The tray and the blurred backdrop follow the chapter: its own painted map behind the board.
  const bch = battleChapter(b); tray = TRAYS[bch.id] || TRAYS.c1;
  document.body.style.setProperty('--battlebg', bch.id === 'c1' ? 'url(art/bg-c1.webp)' : `url(${bch.map})`);
  buildCards(); setTurn(); layout();
  { const tr = battleTrack(b, B); music(tr, hashOf(b) + (S.wins || 0)); }
  busy = true;
  const jobs = [];
  B.board.grid.forEach((row, r) => row.forEach((g, c) => {
    const v = { x: c, y: r - SIZE - 1, s: 1, a: 1, gem: true };
    vis.set(g.id, v);
    jobs.push(wait(c * 35 + (SIZE - r) * 18).then(() => tween(v, { y: r }, 380, ease.inq)).then(() => bounce(v)));
  }));
  Promise.all(jobs).then(() => { resync(); busy = false; banner(b.boss ? b.name : militia ? `Militia: +${militia} Armor` : 'Your move'); idle(); refresh(); });
}

// What each reward is for, shown when it's tapped on the victory screen (Eric, 26 Dec).
function rewardTip(g) {
  const c = camp();
  if (g.kind === 'deed') { const d = C.DEEDS.find((x) => x.id === g.id); return `A deed for the book: ${d.text} It pays ${C.payText(d.pay)}. The book is at the camp.`; }
  if (g.kind === 'key') return `A key for the vault heist. Three open the vault, from the title screen, the map or the camp. You have ${c.keys} of ${C.KEYS_FOR_VAULT}.`;
  if (g.kind === 'iron') return `Iron, from the battle. Erwin\u2019s forge uses Iron and Crowns to make better weapons and armor. You have ${c.iron} Iron.`;
  if (g.kind === 'crowns') return `Crowns, the battle\u2019s purse, on top of the Crowns picked up on the board. Spend them at Erwin\u2019s forge. You have ${S.crowns}.`;
  if (g.kind === 'level') { const H = Bt.HEROES[g.hero], st = C.heroStats(g.hero, c); return `${H.short} is level ${g.level}: Life ${st.life}, Attack ${st.attack}, Magic ${st.magic}.${g.learned ? ` ${H.short} has learned ${H.abilities.find((a) => a.id === g.learned).name}; choose at the camp which two abilities to bring.` : ''}${g.pick ? ' A choice waits at the camp: how one ability grows.' : ''}`; }
  if (g.kind === 'charm') return `${C.CHARMS[g.id].name}: ${C.CHARMS[g.id].text} Each hero wears one charm; put it on at the camp.`;
  if (g.kind === 'keepsake') return `${C.KEEPSAKES[g.id].name}: ${C.KEEPSAKES[g.id].text} Each hero carries one keepsake; give it at the camp.`;
  if (g.kind === 'militia') return `Freed folk who came to the camp. Before a battle, one can go along: 1 more Armor for every hero. ${c.militia} wait at the camp.`;
  if (g.kind === 'hero') return `${Bt.HEROES[g.id].name} joins the company. Four fight at a time; set the line at the camp.`;
  return '';
}
// The victory screen's rewards: a formatted card floats over the screen beside the reward, so nothing
// on the screen moves whatever its length (Eric, 27 Dec).
// A formatted card that floats beside a control: on hover, and on demand with showTip.
let tipPop = null;
function showTip(x, html) {
  if (!tipPop || !tipPop.isConnected) { tipPop = document.createElement('div'); tipPop.className = 'rwpop'; document.body.appendChild(tipPop); }
  tipPop.innerHTML = html; tipPop.hidden = false;
  const r = x.getBoundingClientRect(), pw = tipPop.offsetWidth, ph = tipPop.offsetHeight;
  const left = Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)), above = r.top - ph - 12 > 8;
  tipPop.style.left = left + 'px'; tipPop.style.top = (above ? r.top - ph - 10 : r.bottom + 10) + 'px';
  tipPop.style.setProperty('--ax', `${Math.round(r.left + r.width / 2 - left)}px`); tipPop.classList.toggle('below', !above);
  clearTimeout(showTip.t); showTip.t = setTimeout(hideTip, 4500);
}
function hideTip() { if (tipPop) tipPop.hidden = true; }
function floatTip(x, html) { x.addEventListener('mouseenter', () => showTip(x, typeof html === 'function' ? html() : html)); x.addEventListener('mouseleave', hideTip); }
function wireRewards() {
  const pop = document.createElement('div'); pop.className = 'rwpop'; pop.hidden = true; overlay.appendChild(pop);
  let on = null;
  const hide = () => { pop.hidden = true; if (on) on.classList.remove('on'); on = null; };
  const show = (x) => {
    if (on) on.classList.remove('on'); on = x; x.classList.add('on');
    const lines = x.dataset.tip.split(/(?<=[.!?])\s+(?=[A-Z])/);
    pop.innerHTML = `<b class="rpt">${x.textContent.trim()}</b>${lines.map((l) => `<span class="${/^(You have|The book is|Three open|Spend them|Each hero|Four fight|Before a battle)/.test(l) ? 'rpm' : ''}">${l}</span>`).join('')}`;
    pop.hidden = false;
    const r = x.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    const left = Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2));
    const above = r.top - ph - 12 > 8;
    pop.style.left = left + 'px'; pop.style.top = (above ? r.top - ph - 10 : r.bottom + 10) + 'px';
    pop.style.setProperty('--ax', `${Math.round(r.left + r.width / 2 - left)}px`); pop.classList.toggle('below', !above);
  };
  overlay.querySelectorAll('.rw[data-tip]').forEach((x) => {
    x.addEventListener('click', (e) => { e.stopPropagation(); sfx.pick(); if (on === x) hide(); else show(x); });
    x.addEventListener('mouseenter', () => show(x)); x.addEventListener('mouseleave', hide);
  });
  overlay.querySelector('.dlg').addEventListener('click', hide);
}
function rewardLine(g) {
  return rewardChip(g).replace(/^<span class="rw([^"]*)">/, (m, more) => `<button class="rw${more}" data-tip="${rewardTip(g).replace(/"/g, '&quot;')}">`).replace(/<\/span>$/, '</button>');
}
function rewardChip(g) {
  if (g.kind === 'deed') return `<span class="rw deedrw"><img src="art/ic-ledger.webp" alt="">Deed: ${C.DEEDS.find((d) => d.id === g.id).name}</span>`;
  if (g.kind === 'key') return `<span class="rw"><img src="${KEY_ICON}" alt="">+${g.n || 1} vault key${(g.n || 1) > 1 ? 's' : ''}</span>`;
  if (g.kind === 'iron') return `<span class="rw"><img src="art/ic-iron.webp" alt="">+${g.n} Iron</span>`;
  if (g.kind === 'level') return `<span class="rw"><img src="${Bt.HEROES[g.hero].pic}" alt="">${Bt.HEROES[g.hero].short}: level ${g.level}${g.pick ? ', a choice waits at the camp' : ''}</span>`;
  if (g.kind === 'crowns') return `<span class="rw"><img src="art/gem-crown.webp" alt="">+${g.n} Crowns</span>`;
  if (g.kind === 'charm') return `<span class="rw"><img src="${charmIcon(g.id)}" alt="">${C.CHARMS[g.id].name}</span>`;
  if (g.kind === 'keepsake') return `<span class="rw"><img src="${keepsakeIcon(g.id)}" alt="">${C.KEEPSAKES[g.id].name}</span>`;
  if (g.kind === 'militia') return `<span class="rw"><img src="art/fg-militia.webp" alt="">+${g.n} militia</span>`;
  if (g.kind === 'hero') return `<span class="rw"><img src="${Bt.HEROES[g.id].pic}" alt="">${Bt.HEROES[g.id].short} joins</span>`;
  return '';
}

let keyNote = null;
function finish() {
  keyNote = null;
  busy = true; closeAbilities(); cancelPick();
  const won = B.over === 'won', b = B.battle, c = camp();
  const side = !!(b.bounty || b.road || b.trial || b.vault); // a bounty, a mile of the Long Road or a Trial: no tale after it
  const first = won && !side && !c.won[b.id];
  let got = [];
  sting(won ? (b.boss ? STING.boss : STING.won) : STING.lost);
  if (won) { S.wins++; S.crowns += B.crowns; got = C.award(c, b); { const k = C.dropKey(c, b, first); if (k) { got.push(k); keyNote = c.keys >= C.KEYS_FOR_VAULT ? 'ready' : !seen('vault:key') ? 'first' : null; } } for (const g of got) if (g.kind === 'crowns') S.crowns += g.n; if (b.boss) music(HORNS); const l = Bt.front(B.heroes); if (l) setTimeout(() => bark(l.id, 'won', true), 700); }
  let kept = null;
  if (!won) { S.losses++; kept = C.lose(c, b, B.crowns); S.crowns += kept.crowns; }
  const asides = C.afterBattle(c, { sung: B.sung, freed: B.freed });
  const pre = Object.fromEntries(c.joined.map((id) => [id, C.heroStats(id, c)]));
  const ups = C.gainXp(c, B.heroes.map((x) => x.id), b, won);
  got.push(...ups.map((u) => ({ kind: 'level', ...u })));
  const standing = B.heroes.filter(Bt.alive).length;
  C.noteFoes(c, B.foes);
  // The book of deeds: anything this battle finished pays now.
  const alarms = B.foes.filter((f) => Bt.alive(f) && f.move && f.move.alarm).map((f) => f.left);
  const deeds = C.checkDeeds(c, { won, b, chain: B.maxChain || 0, fives: B.fives || 0, standing, of: B.heroes.length, foes: B.foes.length, alarmLeft: alarms.length ? Math.min(...alarms) : 9, movesLeft: B.goal ? B.goal.left : 0 });
  for (const d of deeds) S.crowns += d.crowns;
  got.push(...deeds);
  // A hero joining and a deed done each have their own small fanfare, after the music's.
  if (got.some((g) => g.kind === 'hero')) setTimeout(() => sfx.joins(), 2600); else if (deeds.length) setTimeout(() => sfx.deed(), 2600);
  const newItems = got.filter((g) => g.kind === 'charm' || g.kind === 'keepsake');
  if (got.some((g) => g.kind === 'key' && g.n >= 3)) keyNote = 'gift';
  Save.save(S);
  const after = () => {
    // The story goes on after a first win; the chapter's end comes after the boss.
    const ch = C.chapterOf(b);
    // A key: the first one explains the vault; the third offers to open it now (Eric, 26 Dec).
    if (keyNote) { const k = keyNote; keyNote = null; return keyTold(k, after); }
    // A charm or keepsake found for the first time is shown, with who could wear it (Eric, 25 Dec).
    const item = newItems.shift();
    if (item) return showFind(item, after);
    // Ouldeon's word about Simonus's Memory comes first, once for each mark it passes.
    if (asides.length) { const a = asides[asides.length - 1]; asides.slice(0, -1).forEach((x) => markSeen('mem:' + x.at)); asides.length = 0; return tale([a.text], 'mem:' + a.at, after, 'Ouldeon', OULDEON, ['mem-' + a.at]); }
    if (first && b.after) return tale([b.after], b.id + ':after', () => map(), 'Ouldeon', b.joins ? THEME[b.joins] : b.theme ? THEME[b.theme] : OULDEON, [b.id + '-after']);
    if (first && b.boss) return chapterOutro(ch, () => map());
    if (b.road) return won ? intro(C.roadBattle(c)) : title();
    if (b.bounty) return bountyBoard(C.CHAPTERS.find((x) => x.id === b.bounty));
    if (b.trial || b.vault) return title();
    map();
  };
  const showEnd = () => {
    dialog(`
      ${won ? '<img class="laurel" src="art/rw-laurel.webp" alt="">' : ''}<div class="h big">${won ? 'Victory' : 'Fallen back'}</div>
      <p>${won ? (b.won || (b.type === 'forgery' ? 'Every line in its place. Nobody will ever know.' : b.type === 'heist' ? 'The last lock clicks open, and nobody heard a thing.' : 'The foes are beaten, and the road goes on.'))
        : B.lostWhy === 'alarm' ? 'A bell, then shouting. The company is over the rooftops before the guards reach the stairs, empty-handed.'
        : B.lostWhy === 'escaped' ? 'Lord Breck is out of the window and gone. He will be counting somewhere else tonight.'
        : B.lostWhy === 'moves' ? 'The ink dried before the work was done. Try it again with a fresh page.'
        : kept && kept.roadEnd ? `The Long Road ends at mile ${kept.roadEnd} this time. The farthest the company has come is mile ${c.road.best || 0}.`
        : 'The company falls back to the camp to mend. Nothing is lost but the time.'}</p>
      ${kept ? `<p class="learned">${kept.crowns ? `You keep ${kept.crowns} of the Crowns you picked up. ` : ''}${kept.learned ? `Next time: ${gritLine(b, kept.grit)}` : kept.grit ? `${gritLine(b, kept.grit)} That is as far as it goes.` : ''}</p>` : ''}
      <div class="facts"><span>Moves <b>${B.turns}</b></span>${B.freed ? `<span>Freed <b>${B.freed}</b></span>` : ''}${won ? `<span>Crowns <b>+${B.crowns}</b></span>` : kept && kept.crowns ? `<span>Crowns kept <b>+${kept.crowns}</b></span>` : ''}<span>Standing <b>${standing} of ${B.heroes.length}</b></span></div>
      ${B.freed ? (got.push({ kind: 'militia', n: B.freed }), '') : ''}${got.length ? `<div class="rewards"><img class="chest" src="art/rw-chest.webp" alt="">${got.map(rewardLine).join('')}</div><p class="rwtip">Tap a reward, or point at it, to see what it does.</p>` : ''}
      <div class="row pinned">${won ? btn('on', b.road ? `On to mile ${b.road + 1}` : 'Go on', 'primary gold') : btn('again', b.road ? 'Walk it again' : 'Try again', 'primary gold')}${won ? '' : btn('camp', 'Camp', 'ghost')}${b.road || b.vault ? '' : btn('replay', 'Same board again', 'ghost')}</div>
      <div class="row small">${btn('tomap', 'Map', 'ghost')}</div>`, 'end ' + (won ? 'won' : 'lost'));
    const seed = B.seed;
    wireRewards();
    on('on', after);
    on('again', () => start(b.road ? C.roadBattle(c) : b));
    on('camp', () => campScreen(() => intro(b.road ? C.roadBattle(c) : b)));
    on('replay', () => start(b, seed));
    on('tomap', won && !side ? after : () => map());
  };
  // A hero who levelled up gets a moment of their own first (Eric, 25 Dec): fanfare, portrait, stats climbing.
  setTimeout(() => revealLevels(ups, pre, showEnd), 900);
}
// ---------- Ouldeon's bestiary: every foe faced, with what Ouldeon knows (the plan's draft) ----------
function bestiary(back, open = null) {
  const c = camp(), ids = Object.keys(Bt.FOES), met = ids.filter((id) => c.met[id]);
  if (open) {
    const f = Bt.FOES[open], moves = f.moves || [f.move];
    dialog(`
      <button class="close" id="x" aria-label="Back"></button>
      <div class="h">${f.name}</div>
      <div class="bhead"><img class="bigpic" src="${f.pic}" alt=""><div class="bstats"><span>Life <b>${f.life}</b></span><span>Attack <b>${f.attack}</b></span><span>Armor <b>${f.armor || 0}</b></span><span class="fcolour"><img src="${gemIcon(f.colour)}" alt="">${KIND_NAMES[f.colour]}</span>${f.processed ? '<span class="taken">One of the taken</span>' : ''}${f.boss ? '<span class="bossmark">A chapter\u2019s boss</span>' : ''}</div></div>
      <p class="said"><img src="art/pt-ouldeon.webp" alt="">${C.LORE[open] || ''}</p>
      <div class="bmoves">${moves.map((m) => `<div><b>${m.name}</b><span>${m.text}, every ${m.every} foe turns.</span></div>`).join('')}</div>
      <p class="learned">Beaten or freed: ${c.beaten[open] || 0}. With Life and Attack as they are on Steady; later chapters make them tougher.</p>
      <div class="row pinned">${btn('bback', 'Back to the bestiary', 'primary gold')}</div>`, 'intro bestiary');
    on('x', () => bestiary(back)); on('bback', () => bestiary(back));
    return;
  }
  dialog(`
    <button class="close" id="x" aria-label="Back"></button>
    <div class="h">Ouldeon\u2019s bestiary</div>
    <p class="note">Faced so far: <b>${met.length} of ${ids.length}</b>. Tap one to read what Ouldeon knows.</p>
    <div class="bgrid">${ids.map((id) => { const f = Bt.FOES[id], m = !!c.met[id]; return `<button class="bcard ${m ? '' : 'unmet'} ${f.boss ? 'boss' : ''}" data-f="${id}" ${m ? '' : 'disabled'}><img src="${f.pic}" alt=""><b>${m ? f.short : '?'}</b>${m ? `<i>${c.beaten[id] || 0}</i>` : ''}</button>`; }).join('')}</div>`, 'intro bestiary');
  overlay.querySelectorAll('.bcard[data-f]').forEach((x) => x.addEventListener('click', () => { sfx.pick(); bestiary(back, x.dataset.f); }));
  on('x', back);
}
// ---------- The Fox's vault: a treasure board of its own (Eric, 26 Dec) ----------
// Eric's painted treasure (art kit sheet coo-22, Prompt 20). The key borrows the lock until Prompt 19 is painted.
const KEY_ICON = 'art/ic-key.webp';
const VAULT_ART = VT.TIERS.map((t) => `art/vt-${t.id}.webp`);
const vArt = (t) => (t === VT.HOURGLASS ? 'art/vt-hourglass.webp' : VAULT_ART[t]);
function keyTold(kind, then) {
  const c = camp(); sfx.key();
  markSeen('vault:key');
  dialog(`
    <div class="h">${kind === 'gift' ? 'The Fox\u2019s keys' : kind === 'ready' ? 'Three keys' : 'A key'}</div>
    <div class="findhead"><img src="${Bt.HEROES.fox.pic}" alt=""><div><b>${kind === 'gift' ? 'Three keys, to start' : kind === 'ready' ? 'The vault can be opened' : 'A key for the vault heist'}</b><span>${kind === 'gift'
      ? '\u201cA gift for the company,\u201d says The Fox, and lays three keys on the table. \u201cThey open a vault under the city that nobody has touched in a hundred years. Shall we go and empty it?\u201d The vault is a treasure board of its own: match coins into greater treasure, then count it all into Crowns. It opens from the title screen, the map or the camp.'
      : kind === 'ready'
      ? 'The Fox has all three keys. The vault is a treasure board of its own: match coins into greater treasure, then count it all into Crowns.'
      : `The Fox turns it over and smiles. Three keys open the vault, a treasure board of its own. Won battles sometimes drop one, and a chapter\u2019s boss always does the first time. You have ${c.keys} of ${C.KEYS_FOR_VAULT}.`}</span></div></div>
    <div class="row pinned">${kind === 'ready' || kind === 'gift' ? btn('kgo', 'Open the vault now', 'primary gold') + btn('klater', 'Later', 'ghost') : btn('klater', 'Go on', 'primary gold')}</div>`, 'find');
  on('kgo', () => vaultIntro(then));
  on('klater', then);
}
function vaultIntro(back) {
  const c = camp(), b = C.vaultFor(c);
  dialog(`
    <button class="close" id="x" aria-label="Back"></button>
    <div class="h">The vault heist</div>
    <div class="vladder">${VT.TIERS.map((t, i) => `<span title="${t.name}"><img class="vt${i}" src="${vArt(i)}" alt="${t.name}">${i < VT.MAX ? '<i>\u203a</i>' : ''}</span>`).join('')}</div>
    <p class="said"><img src="${Bt.HEROES.fox.pic}" alt="">The Fox has found a vault under the city that nobody has opened in a hundred years, and tonight the company empties it. Line up three of a kind and they become one of the next: copper to silver, silver to gold, on up to a hoard.</p>
    <ul class="vrules">
      <li><b>${b.turns} turns</b> to start${b.turns > VT.BASE_TURNS ? `, ${b.turns - VT.BASE_TURNS} of them from The Fox\u2019s level and the vaults already opened` : ''}.</li>
      <li>A match of four or five earns a turn. Three hourglasses in a line earn two.</li>
      <li>Merges fill The Fox\u2019s meter: full, Light Fingers lifts one piece up a kind.</li>
      <li>When the turns run out, everything on the board is counted into Crowns. The further the tale has gone, the richer the vault.</li>
      <li>Every hoard you make holds a vault key, and so does one chest in four.</li>
    </ul>
    <p class="learned">${b.ready ? `Keys: ${c.keys} of ${C.KEYS_FOR_VAULT}. Opening the vault spends them.` : `Keys: ${c.keys} of ${C.KEYS_FOR_VAULT}. Won battles sometimes drop one, and a chapter\u2019s boss always does the first time.`}</p>
    <div class="row pinned">${b.ready ? btn('vopen', 'Open the vault', 'primary gold') : btn('vback', 'Back', 'primary gold')}</div>`, 'intro vintro');
  on('x', back); on('vback', back);
  on('vopen', () => { if (!C.spendVaultKeys(c)) return; Save.save(S); sfx.unlockVault(); vaultPlay(b, back); });
}
let VS = null;
function vaultPlay(b, back) {
  const V = VT.newVault({ seed: (Date.now() % 1e9) | 0, turns: b.turns });
  VS = { V, b, back, busy: false, lf: false, els: new Map(), cell: 0, sel: null, k: C.vaultScale(camp()) };
  document.body.dataset.screen = 'vault';
  music(HEIST_LIST(), V.opened || camp().vaults || 0);
  dialog(`
    <div class="vhead"><div class="vturns"><span>Turns</span><b id="vleft">${V.left}</b></div><div class="vworth"><span>Worth</span><b id="vworth">0</b><img src="${gemIcon(6)}" alt=""></div>
      <div class="vmeter"><span class="vbar"><i id="vbar"></i></span><button id="vlf" class="ghost small dim" aria-describedby="vlftip"><img src="art/ab-lightfingers.webp" alt="">Light Fingers</button></div></div>
    <div class="vboard" id="vboard"></div><div class="vbanner" id="vbanner" aria-live="polite"></div>
    <div class="vfoot"><p class="vhint" id="vhint">Swap two pieces side by side to line up three of a kind.</p><button id="vhelp" class="ghost small vhelp" aria-label="How the vault works"><img src="art/ic-ledger.webp" alt="">Help</button></div>`, 'vaultdlg');
  const bd = $('vboard');
  VS.cell = Math.floor(bd.clientWidth / VT.SIZE);
  bd.style.height = VS.cell * VT.SIZE + 'px';
  // The vault's stone floor, two shades in a checker, under the pieces.
  bd.innerHTML = Array.from({ length: VT.SIZE * VT.SIZE }, (_, k) => { const r = Math.floor(k / VT.SIZE), c = k % VT.SIZE; return `<img class="vfloor" src="art/vt-floor${(r + c) % 2 ? '2' : ''}.webp" alt="" style="width:${VS.cell}px;height:${VS.cell}px;transform:translate(${c * VS.cell}px,${r * VS.cell}px)">`; }).join('');
  for (let r = 0; r < VT.SIZE; r++) for (let c = 0; c < VT.SIZE; c++) vTile(V.grid[r][c], r, c);
  vHud();
  bd.addEventListener('pointerdown', vDown);
  bd.addEventListener('pointerup', vUp);
  // Light Fingers explains itself: point at it, or tap it before the meter is full (Eric, 27 Dec).
  const lfTip = () => `<b class="rpt"><img src="art/ab-lightfingers.webp" alt="">Light Fingers</b><span>The Fox\u2019s knack. Every merge fills the purple meter.</span><span>When it\u2019s full, tap Light Fingers, then a piece: The Fox lifts it up one kind, a copper to silver, a jewel to a goblet. Not a chest or the hoard.</span><span class="rpm">The meter: ${Math.min(VS.V.meter, VT.METER)} of ${VT.METER}.${VS.V.meter >= VT.METER ? ' Ready now.' : ''}</span>`;
  floatTip($('vlf'), lfTip);
  on('vhelp', () => { sfx.pick(); vaultHelp(); });
  on('vlf', () => { if (VS.V.meter < VT.METER) { showTip($('vlf'), lfTip()); sfx.pick(); return; } VS.lf = !VS.lf; $('vlf').classList.toggle('on', VS.lf); $('vhint').textContent = VS.lf ? 'Tap a piece: The Fox lifts it up a kind (not a chest or the hoard).' : 'Swap two pieces side by side to line up three of a kind.'; sfx.pick(); });
}
// A turned tablet or a resized window: the board takes its new size, and every piece and floor stone moves with it.
function vRelayout() {
  const bd = VS && $('vboard'); if (!bd || VS.busy) return;
  bd.style.height = '';
  const cell = Math.floor(bd.clientWidth / VT.SIZE); if (!cell || cell === VS.cell) { bd.style.height = VS.cell * VT.SIZE + 'px'; return; }
  VS.cell = cell; bd.style.height = cell * VT.SIZE + 'px';
  bd.querySelectorAll('.vfloor').forEach((f, k) => { f.style.width = f.style.height = cell + 'px'; f.style.transform = `translate(${(k % VT.SIZE) * cell}px,${Math.floor(k / VT.SIZE) * cell}px)`; });
  for (const el of VS.els.values()) el.style.width = el.style.height = cell + 'px';
  vResync();
}
window.addEventListener('resize', () => setTimeout(vRelayout, 120));
// How the vault works, opened from its Help button (Eric, 27 Dec): the ladder of treasure, kind by kind, and the rules.
function vaultHelp() {
  const T = VT.TIERS, kinds = T.map((t, i) => `<div class="vhrow"><img src="${vArt(i)}" alt=""><span class="vhn"><b>${t.name}</b><span>${t.value} point${t.value === 1 ? '' : 's'}</span></span>${i < VT.MAX ? `<span class="vhto" title="Three make ${T[i + 1].name}"><i>\u2192</i><img src="${vArt(i + 1)}" alt="${T[i + 1].name}"></span>` : '<span class="vhto top">The top</span>'}</div>`).join('');
  campModal(`<div class="cmtitle">How the vault works</div>
    <p class="cmnote">Three of a kind in a line make one piece of the next kind.</p>
    <div class="vhlist">${kinds}</div>
    <ul class="vhrules">
      <li><b>Lines of five,</b> or an L or T of five, skip a kind: three coppers become silver, five become gold. Three hoards are counted at once, in full.</li>
      <li><b>Turns:</b> a match of four or five earns one more. <img src="${vArt(VT.HOURGLASS)}" alt=""> Three hourglasses earn two.</li>
      <li><b>Light Fingers:</b> merges fill The Fox\u2019s meter. When it\u2019s full, he lifts one piece up a kind.</li>
      <li><b>Keys:</b> one chest in four you make has a key in it, and every hoard does. A chest or hoard left on the board can still hold one at the count.</li>
      <li><b>The count:</b> when the turns run out, every piece is counted, and every 10 points is a Crown.${VS && VS.k < 1 ? ` Early in the tale the vault pays ${Math.round(VS.k * 100)} in every 100; it pays in full from chapter 7.` : ''}</li>
    </ul>
    <div class="cmrow">${btn('cmno', 'Back to the vault', 'primary gold')}</div>`, 'vhelpcard');
  on('cmno', () => { sfx.pick(); campModalOff(); });
}
function vTile(p, r, c, fromRow = null) {
  const el = document.createElement('div');
  el.className = 'vt'; el.dataset.id = p.id;
  el.innerHTML = `<img class="vt${p.t === VT.HOURGLASS ? 'h' : p.t}" src="${vArt(p.t)}" alt="">`;
  el.style.width = el.style.height = VS.cell + 'px';
  vPos(el, fromRow === null ? r : fromRow, c);
  $('vboard').append(el); VS.els.set(p.id, el);
  if (fromRow !== null) { void el.offsetWidth; vPos(el, r, c); }
  return el;
}
const vPos = (el, r, c) => { el.style.transform = `translate(${c * VS.cell}px, ${r * VS.cell}px)`; };
function vSetKind(el, t) { const im = el.querySelector('img'); im.src = vArt(t); im.className = 'vt' + (t === VT.HOURGLASS ? 'h' : t); }
function vHud() {
  const V = VS.V, t = VT.tally(V);
  $('vleft').textContent = V.left; $('vworth').textContent = Math.round(t.crowns * VS.k);
  $('vbar').style.width = `${(100 * V.meter) / VT.METER}%`;
  $('vlf').disabled = !!V.over; $('vlf').classList.toggle('dim', V.meter < VT.METER); $('vlf').classList.toggle('full', V.meter >= VT.METER);
  $('vleft').parentNode.classList.toggle('low', V.left <= 3);
  if (V.left === 3 && VS.lowSaid !== V.left) { VS.lowSaid = V.left; sfx.timeLow(); }
}
// Where a finger or the mouse is, from the board's size as the screen draws it. Large screens zoom the dialog,
// and then the board's own width (in layout pixels) is smaller than it looks (Eric, 27 Dec: on a landscape
// tablet a swipe picked the piece one down and one to the right).
const vShown = () => $('vboard').getBoundingClientRect().width / VT.SIZE;
const vCellAt = (e) => { const r = $('vboard').getBoundingClientRect(), cs = r.width / VT.SIZE; const c = Math.floor((e.clientX - r.left) / cs), rr = Math.floor((e.clientY - r.top) / cs); return rr >= 0 && rr < VT.SIZE && c >= 0 && c < VT.SIZE ? [rr, c] : null; };
function vDown(e) { unlock(); if (!VS || VS.busy) return; const at = vCellAt(e); if (!at) return; VS.down = { at, x: e.clientX, y: e.clientY }; }
function vUp(e) {
  if (!VS || VS.busy || !VS.down) return;
  const d = VS.down; VS.down = null;
  if (VS.lf) { VS.lf = false; $('vlf').classList.remove('on'); return vLift(d.at); }
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (Math.hypot(dx, dy) > vShown() * 0.35) { const to = Math.abs(dx) > Math.abs(dy) ? [d.at[0], d.at[1] + Math.sign(dx)] : [d.at[0] + Math.sign(dy), d.at[1]]; return vTry(d.at, to); }
  // Tap one piece, then a neighbor.
  if (VS.sel && Math.abs(VS.sel[0] - d.at[0]) + Math.abs(VS.sel[1] - d.at[1]) === 1) { const a = VS.sel; vSelect(null); return vTry(a, d.at); }
  vSelect(VS.sel && VS.sel[0] === d.at[0] && VS.sel[1] === d.at[1] ? null : d.at);
}
function vSelect(at) {
  document.querySelectorAll('.vt.sel').forEach((x) => x.classList.remove('sel'));
  VS.sel = at; if (at) { const p = VS.V.grid[at[0]][at[1]]; VS.els.get(p.id)?.classList.add('sel'); sfx.pick(); }
}
async function vTry(a, b) {
  if (b[0] < 0 || b[0] >= VT.SIZE || b[1] < 0 || b[1] >= VT.SIZE || VS.V.over) return;
  VS.busy = true;
  const V = VS.V, pa = V.grid[a[0]][a[1]], pb = V.grid[b[0]][b[1]], ea = VS.els.get(pa.id), eb = VS.els.get(pb.id);
  sfx.swap(); vPos(ea, b[0], b[1]); vPos(eb, a[0], a[1]);
  await wait(170);
  const res = VT.move(V, a, b);
  if (!res) { sfx.swapBack(); vPos(ea, a[0], a[1]); vPos(eb, b[0], b[1]); await wait(170); VS.busy = false; return; }
  await vPlay(res);
}
async function vLift(at) {
  const V = VS.V, p = V.grid[at[0]][at[1]];
  const res = VT.lightFingers(V, at[0], at[1]);
  if (!res) { sfx.nope(); $('vhint').textContent = 'Light Fingers lifts a coin, a purse, a jewel or a goblet.'; return; }
  VS.busy = true;
  const el = VS.els.get(p.id); vSetKind(el, res.lifted.t); el.classList.remove('grow'); void el.offsetWidth; el.classList.add('grow');
  fly('fx-loot', $('vlf'), el, { size: 40, ms: 360, arc: 30 }); sfx.lift();
  await wait(320);
  await vPlay(res);
}
async function vPlay(res) {
  let chain = 0;
  for (const st of res.steps) { chain++; await vStep(st, chain); }
  // Extra turns are shown as the battles show them (Eric, 27 Dec): a banner, the sound, and the count.
  if (res.turns) {
    const glass = res.steps.some((s) => s.groups.some((g) => g.t === VT.HOURGLASS));
    const vb = $('vbanner');
    if (vb) { vb.textContent = glass ? `Hourglasses! +${res.turns} turns` : 'Extra turn!'; vb.classList.remove('show'); void vb.offsetWidth; vb.classList.add('show'); clearTimeout(vb.t); vb.t = setTimeout(() => vb.classList.remove('show'), 1300); }
    popText($('vleft').parentNode, `+${res.turns} turn${res.turns > 1 ? 's' : ''}`, 'heal'); sfx.extra();
    $('vleft').parentNode.classList.remove('gain'); void $('vleft').parentNode.offsetWidth; $('vleft').parentNode.classList.add('gain');
    await wait(450);
  }
  vResync();
  if (res.shuffled) { sfx.shuffle(); for (const el of VS.els.values()) el.remove(); VS.els.clear(); const V = VS.V; for (let r = 0; r < VT.SIZE; r++) for (let c = 0; c < VT.SIZE; c++) vTile(V.grid[r][c], r, c, r - VT.SIZE); await wait(380); }
  vHud();
  VS.busy = false;
  if (VS.V.over) { await wait(400); vaultTally(); }
}
// The pieces on screen made to match the board exactly: none left behind, none missing, each in its cell.
function vResync() {
  const V = VS.V, live = new Set();
  for (let r = 0; r < VT.SIZE; r++) for (let c = 0; c < VT.SIZE; c++) {
    const p = V.grid[r][c]; if (!p) continue; live.add(p.id);
    const el = VS.els.get(p.id);
    if (!el) vTile(p, r, c); else { vPos(el, r, c); const im = el.querySelector('img'); if (im && !im.src.endsWith(vArt(p.t).split('/').pop())) vSetKind(el, p.t); }
  }
  for (const [id, el] of VS.els) if (!live.has(id)) { el.remove(); VS.els.delete(id); }
  document.querySelectorAll('#vboard .vt').forEach((el) => { if (!VS.els.has(+el.dataset.id) && !el.classList.contains('gone')) el.remove(); });
}
async function vStep(st, chain) {
  // Pieces that merge slide into the one they become, then vanish; that one grows into the next kind.
  const posOf = new Map();
  for (const [id, el] of VS.els) { const m = /translate\((-?\d+(?:\.\d+)?)px, (-?\d+(?:\.\d+)?)px\)/.exec(el.style.transform); if (m) posOf.set(id, [Math.round(+m[2] / VS.cell), Math.round(+m[1] / VS.cell)]); }
  const idAt = (r, c) => { for (const [id, p] of posOf) if (p[0] === r && p[1] === c) return id; return null; };
  let best = 0;
  for (const g of st.groups) {
    const [ar, ac] = g.at;
    g.cells.forEach(([r, c], i) => {
      const id = g.ids ? g.ids[i] : idAt(r, c); if (id === null || id === undefined) return;
      const el = VS.els.get(id); if (!el) return;
      if (g.newT !== undefined && id === g.id) return;
      if (g.newT !== undefined) vPos(el, ar, ac);
      el.classList.add('gone'); VS.els.delete(id); setTimeout(() => el.remove(), 260);
    });
    if (g.newT !== undefined) { const el = VS.els.get(g.id); setTimeout(() => { if (!el) return; vSetKind(el, g.newT); el.classList.remove('grow'); void el.offsetWidth; el.classList.add('grow'); if (g.newT >= 3) bloom('fx-gleam', el, { size: 0.9 + 0.12 * g.newT, ms: 520 }); }, 150); best = Math.max(best, g.newT); }
    const anchor = VS.els.get(g.id) || $('vboard');
    if (g.t === VT.HOURGLASS) { popText(anchor, '+2 turns', 'heal'); sfx.hourglass(); }
    else if (g.cashed && (sfx.hoard(), true)) popText(anchor, `Hoard cashed! +${Math.round(VT.crownsFor(g.cashed) * VS.k)}`, 'freed');
    else if (g.newT >= 4) setTimeout(() => popText(VS.els.get(g.id), VT.TIERS[g.newT].name, 'freed'), 200);
    if (g.key) setTimeout(() => { popText(VS.els.get(g.id) || anchor, g.newT === VT.MAX ? 'A key in the hoard!' : 'A key in the chest!', 'heal'); fly('fx-loot', VS.els.get(g.id) || anchor, $('vleft'), { size: 40, ms: 600, arc: 40 }); sfx.keyFound(); }, 650);
  }
  sfx.merge(best >= 4);
  if (best >= 6) sfx.rare(best >= 7);
  await wait(230);
  for (const f of st.falls) { const el = VS.els.get(f.id); if (el) vPos(el, f.to[0], f.to[1]); }
  for (const p of st.spawns) vTile(p, p.r, p.c, p.from);
  await wait(270);
}
// The count: every piece, kind by kind from copper up, flies into the total; then the total turns into Crowns.
async function vaultTally() {
  const V = VS.V, t = VT.tally(V), c = camp();
  t.crowns = Math.round(t.crowns * VS.k); // early vaults pay less (Eric, 27 Dec)
  const got = C.awardVault(c, t);
  for (const g of got) if (g.kind === 'crowns') S.crowns += g.n;
  const deeds = C.checkDeeds(c, { vault: t, best: V.best });
  for (const d of deeds) S.crowns += d.crowns;
  got.push(...deeds);
  Save.save(S);
  VS.busy = true;
  const bd = $('vboard');
  bd.insertAdjacentHTML('afterend', `<div class="vtally" id="vtally"><img src="art/ic-ledger.webp" alt=""><span>Treasure</span><b id="vpts">0</b></div>`);
  $('vhint').textContent = 'The Fox counts it all up.';
  let pts = 0, k = 0;
  const posOf = (id) => { const m = /translate\((-?\d+(?:\.\d+)?)px, (-?\d+(?:\.\d+)?)px\)/.exec(VS.els.get(id).style.transform); return m ? [Math.round(+m[2] / VS.cell), Math.round(+m[1] / VS.cell)] : [0, 0]; };
  for (let tier = 0; tier <= VT.MAX; tier++) {
    const pieces = V.grid.flat().filter((p) => p.t === tier);
    if (!pieces.length) continue;
    const gap = Math.max(25, Math.min(90, 900 / pieces.length));
    for (const p of pieces) {
      const el = VS.els.get(p.id); if (!el) continue;
      el.classList.add('counted');
      fly('fx-sparks', el, $('vpts'), { size: 24, ms: 260 });
      pts += VT.TIERS[tier].value; k++;
      $('vpts').textContent = pts;
      if (k % 2 === 0 || tier >= 4) tone2(tier, k);
      await new Promise((r) => setTimeout(r, gap));
    }
    popText($('vtally'), `${VT.TIERS[tier].name}: ${pieces.length}`, tier >= 5 ? 'freed' : 'mana');
    await new Promise((r) => setTimeout(r, 250));
  }
  if (t.bonus) { pts += t.bonus; $('vpts').textContent = pts; popText($('vtally'), `Hoards cashed: +${t.bonus}`, 'freed'); await new Promise((r) => setTimeout(r, 400)); }
  sfx.won();
  $('vtally').insertAdjacentHTML('beforeend', `<i class="vto">=</i><img src="art/ic-crowns.webp" alt=""><b id="vcr">0</b>`);
  const t0 = performance.now();
  await new Promise((res) => { const tick = (now) => { const q = Math.min(1, (now - t0) / 900); $('vcr').textContent = Math.round(t.crowns * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
  sfx.coins();
  await new Promise((r) => setTimeout(r, 700));
  const key = got.find((g) => g.kind === 'key');
  // The win after the vault (Eric, 27 Dec: "didn't look good"): the best piece in its laurel, the Crowns large,
  // what was counted by kind, three facts, and any other find as a reward chip.
  const crowns = (got.find((g) => g.kind === 'crowns') || { n: t.crowns }).n;
  const others = got.filter((g) => g.kind !== 'crowns');
  const kinds = t.counts.map((n, tier) => [tier, n]).filter(([, n]) => n > 0).reverse();
  dialog(`
    <div class="vehead"><img class="velaurel" src="art/rw-laurel.webp" alt=""><img class="vebest" src="${vArt(V.best)}" alt=""></div>
    <div class="h big">The vault, counted</div>
    <p class="vesay">${key ? (key.n > 1 ? `${key.n} keys turned up in the treasure. The Fox pockets them without a word.` : 'Among the treasure, wrapped in oilcloth: another key. The Fox pockets it without a word.') : 'The Fox locks the vault behind the company, out of habit.'}</p>
    <div class="vecrowns"><img src="art/ic-crowns.webp" alt=""><b>+${crowns}</b><span>Crowns</span></div>
    <div class="vekinds">${kinds.map(([tier, n]) => `<span title="${VT.TIERS[tier].name}: ${VT.TIERS[tier].value} each"><img src="${vArt(tier)}" alt="${VT.TIERS[tier].name}"><b>\u00d7${n}</b></span>`).join('')}</div>
    <div class="vefacts"><span><i>Treasure</i><b>${t.points}</b></span><span><i>Best piece</i><b>${VT.TIERS[V.best].name}</b></span><span><i>Turns earned</i><b>${V.gained}</b></span></div>
    ${others.length ? `<div class="rewards">${others.map(rewardLine).join('')}</div><p class="rwtip">Tap a reward, or point at it, to see what it does.</p>` : ''}
    <div class="row pinned">${btn('von', 'Go on', 'primary gold')}</div>`, 'end won vaultend');
  wireRewards();
  const back = VS.back; VS = null;
  on('von', back);
}
// A rising chime for the count, higher for the greater kinds.
function tone2(tier, k) { if (tier >= 4) sfx.merge(true); else sfx.coin(); }
function revealLevels(ups, pre, then) {
  const u = ups.shift();
  if (!u) return then();
  const c = camp(), H = Bt.HEROES[u.hero], was = pre[u.hero] || C.heroStats(u.hero, c), now = C.heroStats(u.hero, c);
  const rows = [['life', 'Life'], ['attack', 'Attack'], ['magic', 'Magic'], ['armor', 'Armor']].filter(([k]) => (now[k] || 0) !== (was[k] || 0));
  const learned = u.learned && H.abilities.find((a) => a.id === u.learned);
  const pick = u.pick && C.pendingPick(c, u.hero);
  sfx.fanfare();
  dialog(`
    <div class="lvrays" aria-hidden="true"></div>
    <div class="lvhead"><img class="lvcrest" src="art/ic-levelup.webp" alt=""><span class="lvring"><img src="${H.pic}" alt=""></span><b class="lvnum">Level <i>${u.level}</i></b><span class="lvname">${H.name}</span></div>
    <div class="lvstats">${rows.map(([k, label], i) => `<div class="lvst" style="--d:${0.5 + i * 0.25}s"><span>${label}</span><b data-from="${was[k] || 0}" data-to="${now[k] || 0}">${was[k] || 0}</b><em>+${(now[k] || 0) - (was[k] || 0)}</em></div>`).join('') || '<p class="note">Stronger in ways the numbers don\u2019t show yet.</p>'}</div>
    ${learned ? `<div class="lvnew" style="--d:${0.6 + rows.length * 0.25}s"><img src="${learned.icon}" alt=""><span><b>Learns ${learned.name}</b>${learned.text} At the camp, choose which two abilities ${H.short} brings.</span></div>` : ''}
    ${pick ? `<div class="lvnew" style="--d:${0.7 + rows.length * 0.25}s"><img src="${pick.ability.icon}" alt=""><span><b>A choice at the camp</b>How ${pick.ability.name} grows: cheaper, or half charged at the start of every battle.</span></div>` : ''}
    <div class="row pinned">${btn('lvon', ups.length ? 'Next' : 'Go on', 'primary gold')}</div>`, 'levelup');
  // Each stat climbs from the old number to the new one.
  overlay.querySelectorAll('.lvst b').forEach((el, i) => {
    const a = +el.dataset.from, z = +el.dataset.to, t0 = performance.now() + 500 + i * 250, ms = 700;
    const tick = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); el.textContent = Math.round(a + (z - a) * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(tick); else if (el.isConnected) { el.parentNode.classList.add('done'); sfx.coin(); } };
    requestAnimationFrame(tick);
  });
  on('lvon', () => revealLevels(ups, pre, then));
}

// A new charm or keepsake: what it does, and a button to put it on each hero, with what it would change.
function showFind(g, then) {
  const c = camp(), isCharm = g.kind === 'charm', item = isCharm ? C.CHARMS[g.id] : C.KEEPSAKES[g.id];
  const first = isCharm ? c.charms.length === 1 : c.keepsakes.length === 1;
  const line = c.order.filter((id) => c.joined.includes(id));
  const change = (id) => { const before = C.heroStats(id, c); const trial = JSON.parse(JSON.stringify(c)); C.wear(trial, id, g.kind, g.id); return statChanges(before, C.heroStats(id, trial)).map((d) => `<em class="${d.to < d.from ? 'down' : 'up'}">${d.label} ${d.from} \u2192 ${d.to}</em>`).join(' '); };
  dialog(`
    <div class="h">${isCharm ? 'A charm' : 'A keepsake'}</div>
    <div class="findhead"><img src="${isCharm ? charmIcon(g.id) : keepsakeIcon(g.id)}" alt=""><div><b>${item.name}</b><span>${item.text}</span></div></div>
    <p class="note">${first ? (isCharm ? 'Charms are found on the road. Each hero can wear one; it works in every battle, and you can move it at the camp any time.' : 'Keepsakes come from the people the company helps. Each hero can carry one, and you can move it at the camp any time.') : 'Who should have it?'}</p>
    <div class="findpick">${line.map((id) => { const H = Bt.HEROES[id], now = c.gear[id][g.kind]; return `<button class="ghost findhero" data-h="${id}"><img src="${H.pic}" alt=""><b>${H.short}</b><span>${change(id) || 'no change'}</span>${now ? `<i>swaps for ${(isCharm ? C.CHARMS : C.KEEPSAKES)[now].name}</i>` : ''}</button>`; }).join('')}</div>
    <div class="row pinned">${btn('later', 'Decide at the camp', 'ghost')}</div>`, 'find');
  overlay.querySelectorAll('.findhero').forEach((x) => x.addEventListener('click', () => { C.wear(c, x.dataset.h, g.kind, g.id); Save.save(S); sfx.wear(); then(); }));
  on('later', then);
}
// What a change of gear does to a hero, in a few words: "Attack 9 \u2192 11".
const STAT_LABELS = [['life', 'Life'], ['armor', 'Armor'], ['attack', 'Attack'], ['magic', 'Magic'], ['mana', 'Starting mana'], ['ward', 'Blows turned aside']];
function statChanges(a, b) { return STAT_LABELS.filter(([k]) => (a[k] || 0) !== (b[k] || 0)).map(([k, label]) => ({ label, from: a[k] || 0, to: b[k] || 0 })); }
function statDiff(a, b) { return statChanges(a, b).map((d) => `${d.label} ${d.from} \u2192 ${d.to}`).join(', '); }

// ---------- the camp: each hero's sheet, and Erwin's forge ----------
// Eric's painted gear (art kit sheets coo-02 and coo-06).
// Simonus has no painted gear yet (art prompt 11): his figure stands in.
const WEAPON_ICON = { erwin: 'art/wp-erwin.webp', gideon: 'art/wp-gideon.webp', pike: 'art/wp-pike.webp', fox: 'art/wp-fox.webp', simonus: 'art/wp-simonus.webp', eryss: 'art/wp-eryss.webp' };
const armorIcon = (id, t) => `art/ar-${id}-${Math.min(2, t)}.webp`;
const ARMOR_ICON = new Proxy({}, { get: (_, id) => armorIcon(id, camp().gear[id] ? camp().gear[id].armor : 0) });
// Painted charms (the Ember, Crown and Blade charms from Prompt 19).
const CHARM_ART = new Set(['oak', 'tide', 'lantern', 'shade', 'ember', 'crown', 'blade']);
function charmIcon(id) { return CHARM_ART.has(id) ? `art/ch-${id}.webp` : `art/gem-${id}.webp`; }
function keepsakeIcon(id) { return `art/ks-${id}.webp`; }
const coin = (c) => `<img src="${gemIcon(6)}" alt="Crowns">${c.crowns}<img src="art/ic-iron.webp" alt="Iron">${c.iron}`;
function gearLine(slot, id, t) {
  if (slot === 'weapon') return t ? `+${C.WEAPON_ATTACK[t]} Attack` : 'Their own';
  const b = C.ARMOR_BONUS[t];
  return t ? `+${b.armor} Armor, +${b.life} Life` : 'Their own';
}
let campTab = 'company', campHero = 'erwin', campSel = null;
// Something at the camp worth a look: a piece the forge can make now, or a charm or keepsake nobody wears.
function campAlert() {
  const c = camp();
  const forge = c.joined.some((id) => C.canForge(c, S.crowns, id, 'weapon') || C.canForge(c, S.crowns, id, 'armor'));
  const worn = (slot) => new Set(Object.values(c.gear).map((g) => g[slot]));
  const idle = c.charms.some((x) => C.CHARMS[x] && !worn('charm').has(x)) || c.keepsakes.some((x) => C.KEEPSAKES[x] && !worn('keepsake').has(x));
  return forge || idle || c.joined.some((id) => C.pendingPick(c, id) || C.kitWaits(c, id));
}
// A hero's level, and how far to the next, under the name on the sheet (the plan's levels; numbers are drafts).
function levelLine(c, id) {
  const xp = c.xp[id] || 0, L = C.heroLevel(c, id);
  if (L >= C.LEVEL_MAX) return `<span class="lvl"><b>Level ${L}</b> \u00b7 the most there is</span>`;
  const lo = C.XP_AT[L], hi = C.XP_AT[L + 1], pct = Math.round((100 * (xp - lo)) / (hi - lo));
  return `<span class="lvl"><b>Level ${L}</b><i class="xpbar"><i style="width:${pct}%"></i></i><span>${hi - xp} to level ${L + 1}</span></span>`;
}
// At levels 5 and 10 a hero's ability takes one of two forms: Swift or Ready. The choice is kept for good.
// The abilities a hero brings: two of three once the third is learned (Eric, 25 Dec), chosen here.
// The book of deeds: every deed, done or not, with what it pays and how far along it is.
function deedsTab(c) {
  const fresh = C.checkDeeds(c, {});
  if (fresh.length) { for (const d of fresh) S.crowns += d.crowns; Save.save(S); }
  const n = C.DEEDS.filter((d) => c.deeds[d.id]).length;
  return `<div class="deeds"><p class="note">Deeds done: <b>${n} of ${C.DEEDS.length}</b>. Each pays once.${fresh.length ? ` Just now: ${fresh.map((f) => C.DEEDS.find((d) => d.id === f.id).name).join(', ')}.` : ''}</p>
    ${C.DEEDS.map((d) => { const done = !!c.deeds[d.id], cnt = !done && d.count ? d.count(c) : null; return `<div class="deed ${done ? 'done' : ''}"><i class="dk">${done ? '\u2713' : ''}</i><span class="dt"><b>${d.name}</b><span>${d.text}${cnt ? ` <em>${Math.min(cnt[0], cnt[1])} of ${cnt[1]}</em>` : ''}</span></span><span class="dp">${C.payText(d.pay)}</span></div>`; }).join('')}</div>`;
}
function kitPanel(c, h, st) {
  const kit = C.kitOf(c, h.id), L = C.heroLevel(c, h.id), learned = L >= C.LEARN_AT;
  const cost = (a) => Math.max(4, a.cost + ((st.costs || {})[a.id] || 0));
  const rows = h.abilities.map((a) => {
    const on = kit.includes(a.id), locked = a.learn && !learned;
    const side = locked ? `<i class="kitnote">Learned at level ${C.LEARN_AT}</i>` : !learned ? '' : on ? `<button class="ghost small kitleave" data-a="${a.id}">Leave behind</button>` : `<i class="kitnote">Left at camp</i>`;
    return `<div class="kitrow ${on ? 'on' : 'off'} ${locked ? 'locked' : ''}"><img src="${a.icon}" alt=""><span class="kt"><b>${a.name}${a.quick ? ' <em>quick</em>' : ''}</b><span>${a.text}</span>${abilityMath(h.id, st, a, null, C.statParts(h.id, c))}</span><i class="kc">${cost(a)}</i>${side}</div>`;
  }).join('');
  const wait = C.kitWaits(c, h.id) ? `<div class="kithead new"><b>New: ${h.abilities.find((a) => a.learn).name}.</b> Two abilities go into battle. Leave one behind, or keep these. ${btn('kitkeep', 'Keep these two', 'ghost small')}</div>` : learned ? '<div class="kithead">Two abilities go into battle; the third waits at the camp.</div>' : '';
  return `<div class="kit ${C.kitWaits(c, h.id) ? "waits" : ""}">${wait}${rows}</div>`;
}
function pickPanel(c, id) {
  const p = C.pendingPick(c, id); if (!p) return '';
  const a = p.ability;
  return `<div class="pickpanel"><b>Level ${p.at}: choose how ${a.name} grows</b>
    <div class="row"><button class="pickform" data-at="${p.at}" data-form="swift"><img src="${a.icon}" alt=""><span><b>Swift</b>Costs ${Math.max(4, a.cost - 2)} mana instead of ${a.cost}.</span></button>
    <button class="pickform" data-at="${p.at}" data-form="ready"><img src="${a.icon}" alt=""><span><b>Ready</b>Starts every battle with ${Math.ceil(a.cost / 2)} of its ${a.cost} mana.</span></button></div>
    <span class="note">The choice is for good.</span></div>`;
}
function campScreen(back = map, theme = false) {
  document.body.dataset.screen = 'camp';
  music(theme && THEME[campHero] ? THEME[campHero] : CALM);
  const c = camp();
  if (!c.joined.includes(campHero)) campHero = 'erwin';
  const H = (id) => Bt.HEROES[id];
  const line = c.order.filter((id) => c.joined.includes(id));
  const lpos = line.indexOf(campHero);
  const again = (th = theme) => campScreen(back, th);

  // Erwin's forge: every hero, a weapon and armor each.
  const forgeBtn = (id, slot) => {
    const t = c.gear[id][slot], cost = C.forgeCost(c, id, slot), can = C.canForge(c, S.crowns, id, slot);
    const names = slot === 'weapon' ? C.WEAPONS[id] : C.ARMORS[id];
    return `<div class="fslot"><img src="${(slot === 'weapon' ? WEAPON_ICON : ARMOR_ICON)[id]}" alt=""><div class="fsl"><b>${names[t]}</b>${cost ? `<span>Next: ${names[t + 1]}, ${gearLine(slot, id, t + 1)}</span>` : '<span>The best for now</span>'}</div>
      ${cost ? `<button class="forge ${can ? 'primary gold' : 'ghost'}" data-h="${id}" data-s="${slot}">${coin(cost)}</button>` : ''}</div>`;
  };
  const forgeTab = `<p class="note">Erwin forges with Crowns from the board and Iron won on the road. Better metal comes in later chapters.</p>
    <div class="frows">${line.map((id) => `<div class="frow2"><img class="fp" src="${H(id).pic}" alt=""><div class="fcol2">${forgeBtn(id, 'weapon')}${forgeBtn(id, 'armor')}</div></div>`).join('')}</div>`;

  // The hero's sheet (Eric, 27 Dec: no more swapping dialogs). One screen: the line, the hero, the gear,
  // the satchel of charms and keepsakes, and one box that always shows what the chosen thing would do.
  const st = C.heroStats(campHero, c), g = c.gear[campHero], h = H(campHero);
  const plus = (n, base) => (n > base ? `<i>+${n - base}</i>` : '');
  const ownerOf = (slot, x) => Object.keys(c.gear).find((id) => c.joined.includes(id) && c.gear[id][slot] === x);
  if (campSel && campSel.hero !== campHero) campSel = null;
  const sel = campSel || {};
  const slotCard = (slot, label, icon, name, effect, note = '') => `<button class="cslot ${sel.slot === slot ? 'on' : ''}" data-slot="${slot}"><span class="sl">${label}</span><img src="${icon}" alt=""><span class="st"><b>${name}</b><span>${effect}</span></span>${note}</button>`;
  const forgeNote = (slot) => { const cost = C.forgeCost(c, campHero, slot); return cost ? `<i class="cfn ${C.canForge(c, S.crowns, campHero, slot) ? 'can' : ''}">Forge</i>` : ''; };
  const wT = g.weapon, aT = g.armor;
  const slotsHtml = `<div class="cslots">
      ${slotCard('weapon', 'Weapon', WEAPON_ICON[campHero], C.WEAPONS[campHero][wT], gearLine('weapon', campHero, wT), forgeNote('weapon'))}
      ${slotCard('armor', 'Armor', ARMOR_ICON[campHero], C.ARMORS[campHero][aT], gearLine('armor', campHero, aT), forgeNote('armor'))}
      ${slotCard('charm', 'Charm', g.charm ? charmIcon(g.charm) : 'art/ch-oak.webp', g.charm ? C.CHARMS[g.charm].name : 'None', g.charm ? C.CHARMS[g.charm].text : c.charms.length ? 'Choose one from the satchel' : 'Found on the road')}
      ${slotCard('keepsake', 'Keepsake', g.keepsake ? keepsakeIcon(g.keepsake) : 'art/ks-dove.webp', g.keepsake ? C.KEEPSAKES[g.keepsake].name : 'None', g.keepsake ? C.KEEPSAKES[g.keepsake].text : c.keepsakes.length ? 'Choose one from the satchel' : 'Given by the story')}
    </div>`;
  const items = [...c.charms.filter((x) => C.CHARMS[x]).map((x) => ['charm', x]), ...c.keepsakes.filter((x) => C.KEEPSAKES[x]).map((x) => ['keepsake', x])];
  const satchel = `<div class="csatchel"><span class="sl">The satchel: charms and keepsakes</span>${items.length ? `<div class="citems">${items.map(([slot, x]) => {
      const own = ownerOf(slot, x), item = slot === 'charm' ? C.CHARMS[x] : C.KEEPSAKES[x];
      return `<button class="citem ${sel.x === x ? 'on' : ''} ${own === campHero ? 'worn' : ''}" data-slot="${slot}" data-x="${x}" title="${item.name}: ${item.text.replace(/"/g, '&quot;')}"><img src="${slot === 'charm' ? charmIcon(x) : keepsakeIcon(x)}" alt=""><b>${item.name}</b>${own ? `<img class="who" src="${H(own).pic}" alt="${H(own).short}">` : ''}</button>`;
    }).join('')}</div>` : '<p class="note">Empty for now. Charms are found on the road, and keepsakes come from the people the company helps.</p>'}</div>`;
  const sheet = `<div class="campco">
    <div class="ccols"><section class="csheet">
    <div class="cline"><span>The line, front to back. Drag a hero to move them, or tap to see them.</span>
      <div class="pickers" id="pickers">${line.map((id, k) => `<button class="hpick ${id === campHero ? 'on' : ''} ${k >= 4 ? 'resting' : ''}" data-h="${id}"><img src="${H(id).pic}" alt="" draggable="false"><span><i class="pos">${k < 4 ? k + 1 : 'rest'}</i>${H(id).short}</span></button>`).join('')}</div></div>
      <div class="sheethead"><img class="big" src="${h.pic}" alt=""><div><b class="hn">${h.name}</b><span class="role">${h.role}</span><span class="hcols">${h.colours.map((k) => `<img src="${gemIcon(k)}" alt="${KIND_NAMES[k]}">`).join('')} mana</span>${levelLine(c, h.id)}</div>
        <div class="inline"><span>${lpos >= 4 ? 'Resting' : 'In line'}</span><b>${lpos + 1} of ${line.length}</b><span class="arrows"><button class="ghost small" id="fwd" aria-label="Move forward">\u25b2</button><button class="ghost small" id="bwd" aria-label="Move back">\u25bc</button></span></div></div>
      <p class="note leadnote">${lpos >= 4 ? `Four fight; ${h.short} rests at the camp. Move ${h.short} up to fight.` : lpos === 0 ? `${h.short} leads: the Blades strike with ${h.short}\u2019s Attack, and foes\u2019 Blades hit ${h.short} first.` : `${line[0] ? H(line[0]).short : ''} leads the line. Move ${h.short} up to lead.`}</p>
      <div class="stats4">${[['life', 'Life', h.life], ['armor', 'Armor', h.armor], ['attack', 'Attack', h.attack], ['magic', 'Magic', h.magic || 0]].map(([k, label, base]) => `<button class="stile" data-stat="${k}"><i>${label}</i><b>${st[k]}</b>${st[k] > base ? `<em>+${st[k] - base}</em>` : '<em class="none">\u00a0</em>'}</button>`).join('')}</div>
      ${campHero === 'simonus' ? `<div class="memrow"><span>Memory</span><span class="memo big"><i style="width:${(100 * c.memory) / Bt.MEMORY_MAX}%"></i></span><b>${c.memory} of ${Bt.MEMORY_MAX}</b></div>` : ''}
      ${pickPanel(c, h.id)}
      ${kitPanel(c, h, st)}
    </section><section class="cgear">
      ${slotsHtml}
      ${satchel}
    </section></div></div>`;
  const kept = keepScroll();
  dialog(`
    <button class="close" id="x" aria-label="Back"></button>
    <div class="h">The camp</div>
    ${purse()}${C.vaultOpen(c) ? `<button id="campvault" class="ghost small cvault ${C.vaultFor(c).ready ? 'ready' : ''}"><img src="art/ic-vault.webp" alt="">The vault heist${C.vaultFor(c).ready ? '' : ` \u00b7 ${c.keys} of ${C.KEYS_FOR_VAULT} keys`}</button>` : ''}
    <div class="tabs"><button class="tab ${campTab === 'company' ? 'on' : ''}" data-t="company"><img src="art/md-company.webp" alt=""><span class="tl">The company</span><span class="ts">Party</span></button><button class="tab ${campTab === 'forge' ? 'on' : ''}" data-t="forge"><img src="art/md-forge.webp" alt=""><span class="tl">Erwin\u2019s forge</span><span class="ts">Forge</span></button><button class="tab ${campTab === 'deeds' ? 'on' : ''}" data-t="deeds"><img src="art/ic-ledger.webp" alt="">Deeds</button></div>
    <div class="tabbody">${campTab === 'forge' ? forgeTab : campTab === 'deeds' ? deedsTab(c) : sheet}</div>
    <div class="row pinned">${btn('done', 'Back to the road', 'primary gold')}</div>`, 'camp' + (kept.same ? ' still' : ''));
  kept.put();
  overlay.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => { sfx.tab(); campTab = t.dataset.t; campSel = null; again(); }));
  // The forge tab: each piece shows what it would do in the box at the top before anything is spent.
  overlay.querySelectorAll('.forge').forEach((f) => f.addEventListener('click', () => { sfx.pick(); forgeAsk(c, f.dataset.h, f.dataset.s, again); }));
  // A slot or an item: show it in the box; Forge, Wear and Take off act from there, and the screen stays put.
  // Eric, 27 Dec: forging asks "are you sure" in a small summary, and a charm or keepsake slot opens a list of
  // what could go there, each with what it would change.
  overlay.querySelectorAll('.cslot').forEach((x) => x.addEventListener('click', () => { sfx.pick(); const slot = x.dataset.slot; if (slot === 'weapon' || slot === 'armor') forgeAsk(c, campHero, slot, again); else wearAsk(c, campHero, slot, null, again); }));
  overlay.querySelectorAll('.citem').forEach((x) => x.addEventListener('click', () => { sfx.pick(); wearAsk(c, campHero, x.dataset.slot, x.dataset.x, again); }));
  on('cdforge', () => { const p = campSel; const spent = C.forge(c, S.crowns, p.hero, p.slot); if (spent) { S.crowns -= spent; sfx.forge(); Save.save(S); } again(); });
  on('cdwear', () => { const p = campSel; if (C.wear(c, p.hero, p.slot, p.x)) { sfx.ember(); Save.save(S); } again(); });
  on('cdoff', () => { const p = campSel; C.wear(c, p.hero, p.slot, null); sfx.pick(); Save.save(S); again(); });
  on('cdclear', () => { campSel = null; sfx.pick(); again(); });
  overlay.querySelectorAll('.kitleave').forEach((x) => x.addEventListener('click', () => { const kit = C.kitOf(c, campHero), all = Bt.HEROES[campHero].abilities.map((a) => a.id); const out = all.find((id) => !kit.includes(id)); if (C.setKit(c, campHero, kit.map((id) => (id === x.dataset.a ? out : id)))) { sfx.ember(); Save.save(S); } again(); }));
  on('kitkeep', () => { C.setKit(c, campHero, C.kitOf(c, campHero)); sfx.pick(); Save.save(S); again(); });
  // Each stat explains itself and where its number comes from (Eric, 27 Dec).
  const parts = C.statParts(campHero, c);
  overlay.querySelectorAll('.stile').forEach((x) => { const html = () => statTip(x.dataset.stat, st[x.dataset.stat], parts[x.dataset.stat], h); floatTip(x, html); x.addEventListener('click', () => { sfx.pick(); showTip(x, html()); }); });
  // The line: tap a hero to see them; drag one along the row to move them (Eric, 27 Dec: no separate mode).
  dragLine($('pickers'), (id) => { if (id === campHero) return; sfx.pick(); campHero = id; campSel = null; again(true); }, (id, to) => {
    const ord = line.filter((x) => x !== id); ord.splice(to, 0, id);
    const rest = c.order.filter((x) => !line.includes(x)); c.order = [...ord, ...rest];
    Save.save(S); sfx.ember(); again();
  });
  // Swap places with the next hero in the line, in front or behind.
  const moveIn = (d) => {
    const other = line[lpos + d]; if (!other) return;
    const i = c.order.indexOf(campHero), j = c.order.indexOf(other);
    [c.order[i], c.order[j]] = [c.order[j], c.order[i]];
    Save.save(S); sfx.pick(); again();
  };
  if ($('fwd')) { $('fwd').disabled = lpos === 0; $('bwd').disabled = lpos === line.length - 1; }
  on('fwd', () => moveIn(-1));
  overlay.querySelectorAll('.pickform').forEach((x) => x.addEventListener('click', () => { unlock(); if (C.choosePick(c, campHero, +x.dataset.at, x.dataset.form)) { Save.save(S); sfx.spark(); again(); } }));
  on('bwd', () => moveIn(1));
  // The vault opens from the camp too (Eric, 27 Dec); its end comes back here.
  on('campvault', () => { sfx.pick(); campSel = null; vaultIntro(() => campScreen(back)); });
  on('done', () => { campSel = null; back(); });
  on('x', () => { campSel = null; back(); });
}
const STAT_WORDS = {
  life: 'How much harm the hero can take. At none, the hero falls for the rest of the battle.',
  armor: 'Taken off every blow that lands on the hero, from Blades and from foes\u2019 moves. A blow always does at least 1.',
  attack: 'The hero\u2019s strength. Blades strike the front foe with the front hero\u2019s Attack, and most abilities that harm are worked out from it.',
  magic: 'Makes abilities stronger: each point adds 10% to what an ability harms or heals.',
};
function statTip(k, n, parts, h) {
  const label = { life: 'Life', armor: 'Armor', attack: 'Attack', magic: 'Magic' }[k];
  const sum = parts && (parts.length > 1 || (parts[0] && parts[0][0] !== h.short)) ? `<span class="rpm">${parts.map(([nm, v]) => `${nm} ${v}`).join(' + ')} = ${n}</span>` : '';
  return `<b class="rpt">${label} ${n}</b><span>${STAT_WORDS[k]}</span>${k === 'magic' && n ? `<span>For ${h.short} now: \u00d7${fmtK(1 + 0.1 * n)}.</span>` : ''}${sum}`;
}
// Keep the camp where it was when it draws again: no pop, and every list scrolled as before.
function keepScroll() {
  const d = overlay.querySelector('.dlg.camp'), same = !overlay.hidden && !!d;
  const tops = same ? [...d.querySelectorAll('.tabbody, .citems, .frows')].map((e) => e.scrollTop) : [];
  return { same, put: () => { if (!same) return; const els = [...overlay.querySelectorAll('.dlg.camp .tabbody, .dlg.camp .citems, .dlg.camp .frows')]; els.forEach((e, i) => { if (tops[i] !== undefined) e.scrollTop = tops[i]; }); } };
}
// The box under the gear: what the chosen piece or item does for this hero, and the one button to act on it.
// A small dialog over the camp, with its own backdrop; the camp stays where it was underneath.
function campModal(html, cls = '') {
  campModalOff();
  overlay.insertAdjacentHTML('beforeend', `<div class="cmodal" id="cmodal"><div class="cmcard ${cls}" role="dialog" aria-modal="true">${html}</div></div>`);
  const m = $('cmodal');
  m.addEventListener('click', (e) => { if (e.target === m) { sfx.pick(); campModalOff(); } });
  requestAnimationFrame(() => m.classList.add('in'));
  return m;
}
function campModalOff() { const m = $('cmodal'); if (m) m.remove(); }
const diffChips = (before, after) => { const d = statChanges(before, after); return `<div class="pvdiff">${d.length ? d.map((x) => `<span class="${x.to < x.from ? 'down' : 'up'}">${x.label} ${x.from}<i>\u2192</i>${x.to}</span>`).join('') : '<span class="same">No change to the numbers</span>'}</div>`; };
const costChips = (cost, c) => `<span class="cmcost"><span class="${cost.crowns > S.crowns ? 'short' : ''}"><img src="${gemIcon(6)}" alt="">${cost.crowns} Crowns</span><span class="${cost.iron > c.iron ? 'short' : ''}"><img src="art/ic-iron.webp" alt="">${cost.iron} Iron</span></span>`;
// Forging: what it is, who it's for, what changes, what it costs, and Forge and Cancel side by side.
function forgeAsk(c, id, slot, again) {
  const H = Bt.HEROES[id], t = c.gear[id][slot], cost = C.forgeCost(c, id, slot), names = slot === 'weapon' ? C.WEAPONS : C.ARMORS;
  const icon = (k) => (slot === 'weapon' ? WEAPON_ICON[id] : armorIcon(id, k));
  if (!cost) {
    campModal(`<div class="cmhead"><img src="${icon(t)}" alt=""><div><b>${names[id][t]}</b><span>${H.short}\u2019s ${slot === 'weapon' ? 'weapon' : 'armor'}</span></div></div>
      <p class="cmnote">This is the best Erwin can make for now. Better metal comes in later chapters.</p>
      <div class="cmrow">${btn('cmno', 'Close', 'ghost')}</div>`, 'forgeask');
    on('cmno', () => { sfx.pick(); campModalOff(); });
    return;
  }
  const trial = JSON.parse(JSON.stringify(c)); trial.gear[id][slot] = t + 1;
  const ok = C.canForge(c, S.crowns, id, slot);
  const short = [cost.crowns > S.crowns ? `${cost.crowns - S.crowns} more Crowns` : '', cost.iron > c.iron ? `${cost.iron - c.iron} more Iron` : ''].filter(Boolean).join(' and ');
  campModal(`<div class="cmtitle">Forge this?</div>
    <div class="cmhead"><img src="${icon(t + 1)}" alt=""><div><b>${names[id][t + 1]}</b><span>For ${H.short}. Now: ${names[id][t]}</span></div></div>
    <div class="cmline"><span class="cml">Changes</span>${diffChips(C.heroStats(id, c), C.heroStats(id, trial))}</div>
    <div class="cmline"><span class="cml">Costs</span>${costChips(cost, c)}</div>
    <p class="cmnote ${ok ? '' : 'short'}">${ok ? `You have ${S.crowns} Crowns and ${c.iron} Iron.` : `Needs ${short}.`}</p>
    <div class="cmrow">${ok ? btn('cmyes', 'Forge it', 'primary gold') : ''}${btn('cmno', ok ? 'Cancel' : 'Close', 'ghost')}</div>`, 'forgeask');
  on('cmno', () => { sfx.pick(); campModalOff(); });
  on('cmyes', () => { const spent = C.forge(c, S.crowns, id, slot); if (spent) { S.crowns -= spent; sfx.forge(); Save.save(S); } campModalOff(); again(); });
}
// A charm or keepsake slot: every one in the satchel, what it would change for this hero, and who has it now.
function wearAsk(c, id, slot, pick, again) {
  const H = Bt.HEROES[id], list = slot === 'charm' ? C.CHARMS : C.KEEPSAKES, have = (slot === 'charm' ? c.charms : c.keepsakes).filter((x) => list[x]);
  const now = c.gear[id][slot], before = C.heroStats(id, c), icon = slot === 'charm' ? charmIcon : keepsakeIcon;
  const owner = (x) => Object.keys(c.gear).find((o) => o !== id && c.joined.includes(o) && c.gear[o][slot] === x);
  const rows = have.map((x) => {
    const trial = JSON.parse(JSON.stringify(c)); if (now !== x) C.wear(trial, id, slot, x);
    const o = owner(x), item = list[x];
    return `<button class="cmopt ${now === x ? 'worn' : ''} ${pick === x ? 'pick' : ''}" data-x="${x}"><img src="${icon(x)}" alt=""><span class="cmo"><b>${item.name}${now === x ? '<em>Worn now</em>' : o ? `<em class="who">${Bt.HEROES[o].short} has it</em>` : ''}</b><span>${item.text}</span>${now === x ? '' : diffChips(before, C.heroStats(id, trial))}</span></button>`;
  });
  if (now) { const trial = JSON.parse(JSON.stringify(c)); C.wear(trial, id, slot, null); rows.push(`<button class="cmopt off" data-x=""><span class="cmnone">\u2715</span><span class="cmo"><b>Nothing</b><span>Put the ${list[now].name} back in the satchel.</span>${diffChips(before, C.heroStats(id, trial))}</span></button>`); }
  campModal(`<div class="cmtitle">${slot === 'charm' ? 'A charm' : 'A keepsake'} for ${H.short}</div>
    ${have.length ? `<p class="cmnote">Tap one to ${slot === 'charm' ? 'wear' : 'carry'} it. Taking one from another hero leaves them without.</p><div class="cmlist">${rows.join('')}</div>` : `<p class="cmnote">${slot === 'charm' ? 'No charms yet. They are found on the road.' : 'No keepsakes yet. They come from the people the company helps.'}</p>`}
    <div class="cmrow">${btn('cmno', 'Cancel', 'ghost')}</div>`, 'wearask');
  on('cmno', () => { sfx.pick(); campModalOff(); });
  $('cmodal').querySelectorAll('.cmopt').forEach((b) => b.addEventListener('click', () => {
    const x = b.dataset.x || null;
    if (x === now) { sfx.pick(); campModalOff(); return; }
    if (C.wear(c, id, slot, x) || !x) { x ? sfx.wear() : sfx.pick(); Save.save(S); }
    campModalOff(); again();
  }));
  const p = pick && $('cmodal').querySelector(`.cmopt[data-x="${pick}"]`); if (p) p.scrollIntoView({ block: 'nearest' });
}
function campDetail(c, id, sel) {
  const H = Bt.HEROES[id], before = C.heroStats(id, c), trial = JSON.parse(JSON.stringify(c));
  const diffHtml = (after) => { const d = statChanges(before, after); return `<div class="pvdiff">${d.length ? d.map((x) => `<span class="${x.to < x.from ? 'down' : 'up'}">${x.label} ${x.from}<i>\u2192</i>${x.to}</span>`).join('') : '<span>No change to the numbers</span>'}</div>`; };
  if (!sel.slot) return `<div class="cdetail empty"><p class="note">Tap a piece of gear to forge it better, or an item in the satchel to see what it would do for ${H.short}.</p></div>`;
  if (sel.slot === 'weapon' || sel.slot === 'armor') {
    const t = c.gear[id][sel.slot], cost = C.forgeCost(c, id, sel.slot);
    if (!cost) return `<div class="cdetail"><div class="cdh"><img src="${sel.slot === 'weapon' ? WEAPON_ICON[id] : armorIcon(id, t)}" alt=""><span><b>${(sel.slot === 'weapon' ? C.WEAPONS : C.ARMORS)[id][t]}</b>The best Erwin can make for now. Better metal comes in later chapters.</span></div><div class="row">${btn('cdclear', 'Close', 'ghost small')}</div></div>`;
    trial.gear[id][sel.slot] = t + 1;
    const ok = C.canForge(c, S.crowns, id, sel.slot);
    const short = [cost.crowns > S.crowns ? `${cost.crowns - S.crowns} more Crowns` : '', cost.iron > c.iron ? `${cost.iron - c.iron} more Iron` : ''].filter(Boolean).join(' and ');
    return `<div class="cdetail"><div class="cdh"><img src="${sel.slot === 'weapon' ? WEAPON_ICON[id] : armorIcon(id, t + 1)}" alt=""><span><b>Forge: ${(sel.slot === 'weapon' ? C.WEAPONS : C.ARMORS)[id][t + 1]}</b>for ${H.short}: ${gearLine(sel.slot, id, t + 1)}</span></div>
      ${diffHtml(C.heroStats(id, trial))}
      <div class="row">${ok ? `<button id="cdforge" class="primary gold small">Forge it ${coin(cost)}</button>` : `<span class="pvshort">Costs ${coin(cost)}. Needs ${short}.</span>`}${btn('cdclear', 'Close', 'ghost small')}</div></div>`;
  }
  // A charm or keepsake.
  const slot = sel.slot, x = sel.x;
  if (!x) return `<div class="cdetail empty"><p class="note">${H.short} has no ${slot}. Tap one in the satchel to see what it would do.</p><div class="row">${btn('cdclear', 'Close', 'ghost small')}</div></div>`;
  const item = slot === 'charm' ? C.CHARMS[x] : C.KEEPSAKES[x], worn = c.gear[id][slot] === x;
  const owner = Object.keys(c.gear).find((o) => o !== id && c.joined.includes(o) && c.gear[o][slot] === x);
  if (!worn) C.wear(trial, id, slot, x);
  const now = c.gear[id][slot];
  const swap = [owner ? `${Bt.HEROES[owner].short} takes it off.` : '', now && !worn ? `${H.short} puts away the ${(slot === 'charm' ? C.CHARMS : C.KEEPSAKES)[now].name}.` : ''].filter(Boolean).join(' ');
  return `<div class="cdetail"><div class="cdh"><img src="${slot === 'charm' ? charmIcon(x) : keepsakeIcon(x)}" alt=""><span><b>${item.name}</b>${item.text}</span></div>
    ${worn ? `<div class="pvdiff"><span class="worn">${H.short} wears it</span></div>` : diffHtml(C.heroStats(id, trial))}
    ${swap ? `<span class="pvshort">${swap}</span>` : ''}
    <div class="row">${worn ? btn('cdoff', 'Take it off', 'ghost small') : `<button id="cdwear" class="primary gold small">${slot === 'charm' ? 'Wear it' : 'Carry it'}</button>`}${btn('cdclear', 'Close', 'ghost small')}</div></div>`;
}
// The camp's line of heroes: a tap picks one; a drag along the row moves one to a new place.
function dragLine(row, onTap, onMove) {
  if (!row) return;
  let d = null;
  row.querySelectorAll('.hpick').forEach((el) => {
    el.addEventListener('pointerdown', (e) => { if (e.button > 0) return; d = { el, id: el.dataset.h, x0: e.clientX, y0: e.clientY, moved: false, pid: e.pointerId }; });
    el.addEventListener('click', (e) => e.preventDefault());
  });
  const picks = () => [...row.querySelectorAll('.hpick')];
  const slotAt = (x, el) => { const ps = picks().filter((p) => p !== el); let k = 0; for (const p of ps) { const r = p.getBoundingClientRect(); if (x > r.left + r.width / 2) k++; } return k; };
  const move = (e) => {
    if (!d || e.pointerId !== d.pid) return;
    const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - d.y0)) { d.moved = true; d.el.classList.add('dragging'); row.classList.add('dragging'); try { d.el.setPointerCapture(e.pointerId); } catch {} }
    if (!d.moved) return;
    e.preventDefault();
    d.el.style.transform = `translateX(${dx}px) scale(1.08)`;
    const k = slotAt(e.clientX, d.el); picks().forEach((p) => p.classList.remove('gapl', 'gapr'));
    const ps = picks().filter((p) => p !== d.el); if (ps[k]) ps[k].classList.add('gapl'); else if (ps[k - 1]) ps[k - 1].classList.add('gapr');
  };
  const up = (e) => {
    if (!d || e.pointerId !== d.pid) return;
    const was = d; d = null; row.classList.remove('dragging');
    if (!was.moved) { onTap(was.id); return; }
    const k = slotAt(e.clientX, was.el);
    was.el.style.transform = ''; was.el.classList.remove('dragging');
    const from = picks().indexOf(was.el);
    if (k !== from) onMove(was.id, k); else picks().forEach((p) => p.classList.remove('gapl', 'gapr'));
  };
  row.addEventListener('pointermove', move); row.addEventListener('pointerup', up); row.addEventListener('pointercancel', (e) => { if (d) { d.el.style.transform = ''; d.el.classList.remove('dragging'); d = null; row.classList.remove('dragging'); } });
}

let paused = false, resumeWait = null;
function pause() {
  if (!B || B.over) return settings(() => closeDialog());
  paused = true; pauseMusic(true);
  dialog(`
    <button class="close" id="x" aria-label="Close"></button>
    <div class="h">Paused</div>
    <div class="col">${btn('resume', 'Resume', 'primary gold')}${btn('restart', 'Start this fight again', 'ghost')}${btn('howto', 'How to play', 'ghost')}${btn('settings', 'Settings', 'ghost')}${testOn() ? btn('tests', 'Test tools', 'ghost') : ''}${btn('home', 'Leave for the map', 'ghost')}<a class="ghost book" href="${LIBRARY_URL}"><img src="art/ui-md-ledger.webp" alt="">Library</a></div>`, 'pause');
  const resume = () => { paused = false; pauseMusic(false); closeDialog(); if (resumeWait) { const r = resumeWait; resumeWait = null; r(); } };
  on('x', resume); on('resume', resume);
  on('restart', () => { paused = false; pauseMusic(false); start(B.battle, B.seed); });
  on('howto', () => howto(pause));
  on('settings', () => settings(pause));
  on('tests', () => testTools(pause));
  on('home', () => { paused = false; pauseMusic(false); map(); });
}

function howto(back) {
  dialog(`
    <button class="close" id="x" aria-label="Close"></button>
    <div class="h">How to play</div>
    <ul class="how">
      <li><img src="${gemIcon(0)}" alt="">Swap two touching gems to make a line of three or more. Drag, or tap one and then the other.</li>
      <li><img src="${gemIcon(5)}" alt="">Blades strike the front foe with your front hero\u2019s Attack. Five in a line is a heavy blow.</li>
      <li><img src="${gemIcon(3)}" alt="">Each hero fills from two colors. Tap a hero to see and use their two abilities. Quick ones keep your turn.</li>
      <li><img src="${gemIcon(7)}" alt="">Wither tiles can\u2019t move. Match beside one to clear it. They spread each foe turn, and a third of the board gray halves your mana.</li>
      <li><span class="xt">!</span>Each foe shows its next move and how many turns until it lands. Tap a foe to see what that move will do and to make it your target.</li>
      <li><span class="xt">+1</span>A line of four, or an L or T, gives another turn. A line of five leaves a Spark that clears its row and column.</li>
      <li><span class="xt">\u2193</span>The row above the board falls next. The foes see that row and nothing more.</li>
      <li><img src="art/pt-simonus.webp" alt="">From chapter 5, with Simonus standing, the taken you beat are freed, not felled, and come to the camp as militia. His Song frees them sooner, at a cost to him that only you can see.</li>
      <li><img src="art/camp-forge.webp" alt="">Between battles, the camp: Erwin forges better weapons from Crowns and Iron, and each hero can wear one charm and one keepsake. Who stands in front takes the Blades\u2019 blows.</li>
    </ul>`, 'howto');
  on('x', back);
}

// Playing it as an app: Chrome and Edge offer an install button; on iPhone and iPad it's Safari's
// Share menu. Once installed, the game opens full screen, with no browser bars.
let installEvt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
function installRow() {
  if (standalone()) return '';
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (installEvt) return `<div class="h2">Play it as an app</div><div class="row">${btn('install', 'Install the game', 'ghost')}</div>`;
  if (ios) return `<div class="h2">Play it as an app</div><p class="note">In Safari, tap Share, then Add to Home Screen. It opens full screen and plays offline.</p>`;
  return '';
}
function settings(back) {
  const st = S.settings;
  dialog(`
    <button class="close" id="x" aria-label="Close"></button>
    <div class="h" id="sethead">Settings</div>
    ${testOn() ? `<div class="row">${btn('tests', '<img class="bi" src="art/ic-ledger.webp" alt="">Test tools', 'ghost')}</div>` : ''}
    <div class="col">
      <label class="tog"><input type="checkbox" id="sfx" ${st.fx ? 'checked' : ''}> Sound effects</label>
      <label class="tog"><input type="checkbox" id="mus" ${st.music ? 'checked' : ''}> Music</label>
      <label class="tog"><input type="checkbox" id="voi" ${st.voice ? 'checked' : ''}> Voices</label>
      <label class="tog"><input type="checkbox" id="spt" ${st.spot !== false ? 'checked' : ''}> Show each foe\u2019s move on a large card</label>
      <label class="tog"><input type="checkbox" id="ptest" ${camp().playtest ? 'checked' : ''}> Playtest: every chapter and battle open</label>
    </div>
    ${installRow()}
    <div class="h2">Move your progress to another device</div>
    <p class="note">Export saves a file with your progress. On the other device, open the game and import that file.</p>
    <div class="row">${btn('export', 'Export progress', 'ghost')}${btn('import', 'Import progress', 'ghost')}</div>
    <input type="file" id="file" accept=".txt,.json,text/plain,application/json" hidden>
    <details class="astext"><summary>Use text instead of a file</summary>
      <textarea id="savetext" rows="3" spellcheck="false" placeholder="Paste progress text here"></textarea>
      <div class="row">${btn('copytext', 'Copy my progress', 'ghost')}${btn('loadtext', 'Load pasted text', 'ghost')}</div>
    </details>
    ${(() => { const bk = Save.backup(); return bk && Save.progress(bk) > Save.progress(S) ? `<div class="h2">Earlier progress</div><p class="note">This device kept an earlier save with more of the tale done (${Object.keys(bk.camp.won).length} battles won, against ${Object.keys(S.camp.won).length} now).</p><div class="row">${btn('restore', 'Bring it back', 'ghost')}</div>` : ''; })()}
    <p class="note" id="iomsg"></p>`, 'settings');
  on('x', back);
  on('tests', () => testTools(() => settings(back)));
  // Five taps on the word Settings turn the test tools on (or ?test in the address, once).
  { let n = 0, t0 = 0; $('sethead').addEventListener('click', () => { const now = Date.now(); n = now - t0 < 900 ? n + 1 : 1; t0 = now; if (n >= 5 && !testOn()) { setTest(true); sfx.spark(); settings(back); } }); }
  on('restore', () => { const bk = Save.backup(); if (!bk) return; const now = S; S = bk; Save.save(S); Save.keepAside(now); sfx.pick(); settings(back); $('iomsg').textContent = 'Your earlier progress is back.'; });
  $('sfx').addEventListener('change', (e) => { st.fx = e.target.checked; setFx(st.fx); Save.save(S); });
  $('ptest').addEventListener('change', (e) => { camp().playtest = e.target.checked; Save.save(S); });
  $('mus').addEventListener('change', (e) => { st.music = e.target.checked; setMusicOn(st.music); Save.save(S); });
  $('voi').addEventListener('change', (e) => { st.voice = e.target.checked; setVoiceOn(st.voice); Save.save(S); });
  $('spt').addEventListener('change', (e) => { st.spot = e.target.checked; Save.save(S); });
  on('export', exportSave);
  on('install', async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; settings(back); });
  // The packed text is made as Settings opens, so Copy and Export can hand it over at once (iPhone wants that).
  packed = null; Save.packText(S, Bt.VERSION).then((t) => { packed = t; }).catch(() => {});
  on('copytext', async () => {
    const text = packed || await Save.packText(S, Bt.VERSION);
    $('savetext').value = text;
    try { await navigator.clipboard.writeText(text); $('iomsg').textContent = 'Copied. Paste it into the game on the other device.'; }
    catch { $('savetext').select(); $('iomsg').textContent = 'Select the text above and copy it.'; }
  });
  on('loadtext', async () => {
    const r = await Save.importAny($('savetext').value.trim());
    if (!r.ok) { $('iomsg').textContent = r.error; return; }
    confirmImport(r, () => settings(back));
  });
  on('import', () => $('file').click());
  $('file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = await Save.importAny(await f.text());
    if (!r.ok) { $('iomsg').textContent = r.error; return; }
    confirmImport(r, () => settings(back));
  });
}

// ---------- Test tools (Eric, 27 Dec): hidden from players; turned on by five taps on "Settings", or ?test ----------
const TEST_KEY = 'coo-test', PRETEST_KEY = 'coo-save-pretest';
function testOn() { try { return localStorage.getItem(TEST_KEY) === '1'; } catch { return false; } }
function setTest(v) { try { v ? localStorage.setItem(TEST_KEY, '1') : localStorage.removeItem(TEST_KEY); } catch { /* private mode */ } }
if (params.has('test')) setTest(true);
// The first change keeps a copy of the save as it was, so testing can always be undone.
function pretest() { try { if (!localStorage.getItem(PRETEST_KEY)) localStorage.setItem(PRETEST_KEY, Save.exportText(S, Bt.VERSION)); } catch { /* full */ } }
function testTools(back) {
  const c = camp(), inBattle = !!(B && !B.over);
  const has = (() => { try { return !!localStorage.getItem(PRETEST_KEY); } catch { return false; } })();
  dialog(`
    <button class="close" id="x" aria-label="Back"></button>
    <div class="h">Test tools</div>
    <p class="note">For testing only. Each one changes this device\u2019s save. The first change keeps a copy of the save as it was, and the last button puts it back.</p>
    ${inBattle ? `<div class="h2">This battle</div><div class="row tt">${btn('t_win', 'Win it now', 'primary gold small')}${btn('t_mana', 'Fill every hero\u2019s mana', 'ghost small')}${btn('t_lose', 'Lose it now', 'ghost small')}</div>` : ''}
    <div class="h2">The tale</div>
    <div class="row tt"><span class="ttl">Chapters done up to</span>${C.CHAPTERS.map((ch, i) => `<button class="ghost small t_ch" data-i="${i}">${i + 1}</button>`).join('')}</div>
    <div class="row tt">${btn('t_all', 'Every hero joins', 'ghost small')}<span class="ttl">Every hero to level</span>${[4, 7, C.LEVEL_MAX].map((l) => `<button class="ghost small t_lv" data-l="${l}">${l}</button>`).join('')}</div>
    <div class="h2">The purse and the satchel</div>
    <div class="row tt">${btn('t_cr', '+500 Crowns', 'ghost small')}${btn('t_ir', '+20 Iron', 'ghost small')}${btn('t_key', '+3 vault keys', 'ghost small')}${btn('t_mil', '+3 militia', 'ghost small')}</div>
    <div class="row tt">${btn('t_items', 'Every charm and keepsake', 'ghost small')}${btn('t_gear', 'Best gear for everyone', 'ghost small')}</div>
    <div class="h2">Side games</div>
    <div class="row tt">${btn('t_vault', 'Open the vault now', 'ghost small')}${btn('t_trial', 'Today\u2019s Trial again', 'ghost small')}</div>
    <div class="row tt">${btn('t_forge', 'Play a forgery', 'ghost small')}${btn('t_heist', 'Play a heist', 'ghost small')}</div>
    <p class="note" id="ttmsg">${C.CHAPTERS.filter((ch) => C.chapterDone(c, ch)).length} chapters done \u00b7 ${c.joined.length} heroes \u00b7 ${S.crowns} Crowns \u00b7 ${c.iron} Iron \u00b7 ${c.keys} keys</p>
    <div class="row">${has ? btn('t_back', 'Put my save back as it was', 'ghost small') : ''}${btn('t_off', 'Turn test tools off', 'ghost small')}</div>`, 'settings tests');
  const done = (msg) => { Save.save(S); sfx.pick(); testTools(back); $('ttmsg').textContent = msg; };
  on('x', back);
  const joinAll = () => { for (const id of Object.keys(Bt.HEROES)) if (!c.joined.includes(id) && c.order.includes(id)) c.joined.push(id); };
  overlay.querySelectorAll('.t_ch').forEach((x) => x.addEventListener('click', () => {
    pretest(); const n = +x.dataset.i;
    for (const ch of C.CHAPTERS.slice(0, n + 1)) { for (const b of ch.battles) { c.won[b.id] = c.won[b.id] || 1; if (b.joins && !c.joined.includes(b.joins)) c.joined.push(b.joins); } if (!c.seen.includes(ch.id + ':intro')) c.seen.push(ch.id + ':intro'); }
    done(`Chapters 1 to ${n + 1} are done.`);
  }));
  on('t_all', () => { pretest(); joinAll(); done('Every hero has joined.'); });
  overlay.querySelectorAll('.t_lv').forEach((x) => x.addEventListener('click', () => { pretest(); const L = +x.dataset.l; for (const id of c.joined) c.xp[id] = Math.max(c.xp[id] || 0, C.XP_AT[L]); done(`Every hero is level ${L} or more.`); }));
  on('t_cr', () => { pretest(); S.crowns += 500; done('500 Crowns added.'); });
  on('t_ir', () => { pretest(); c.iron += 20; done('20 Iron added.'); });
  on('t_key', () => { pretest(); if (!c.joined.includes('fox')) c.joined.push('fox'); c.keys = Math.min(C.KEYS_MAX, c.keys + 3); done(`${c.keys} vault keys.`); });
  on('t_mil', () => { pretest(); c.militia = (c.militia || 0) + 3; done(`${c.militia} militia at the camp.`); });
  on('t_items', () => { pretest(); for (const k of Object.keys(C.CHARMS)) if (!c.charms.includes(k)) c.charms.push(k); for (const k of Object.keys(C.KEEPSAKES)) if (!c.keepsakes.includes(k)) c.keepsakes.push(k); done('Every charm and keepsake is in the satchel.'); });
  on('t_gear', () => { pretest(); const cap = C.tierCap(c); for (const id of Object.keys(c.gear)) { c.gear[id].weapon = Math.max(c.gear[id].weapon, cap); c.gear[id].armor = Math.max(c.gear[id].armor, cap); } done('Everyone has the best gear the forge can make.'); });
  on('t_vault', () => { pretest(); if (!c.joined.includes('fox')) c.joined.push('fox'); c.keys = Math.max(c.keys, C.KEYS_FOR_VAULT); Save.save(S); B = null; vaultIntro(title); });
  // Straight into one of Pike's forgeries or one of The Fox's heists, whatever the save (Eric, 27 Dec).
  const play = (id) => { pretest(); for (const h of ['pike', 'fox']) if (!c.joined.includes(h)) c.joined.push(h); Save.save(S); paused = false; pauseMusic(false); B = null; start(C.battleById(id)); };
  on('t_forge', () => play('c3b1'));
  on('t_heist', () => play('c4b1'));
  on('t_trial', () => { pretest(); c.trials.last = null; done('Today\u2019s Trial can be fought again.'); });
  on('t_mana', () => { for (const h of B.heroes) if (Bt.alive(h)) h.mana = Bt.MANA_MAX; paused = false; pauseMusic(false); closeDialog(); refresh(); });
  on('t_win', () => { pretest(); for (const f of B.foes) { f.life = 0; } if (B.goal) for (const k of Object.keys(B.goal.need)) B.goal.got[k] = B.goal.need[k]; if (B.heist) B.heist.got = B.heist.locks; B.over = 'won'; paused = false; pauseMusic(false); closeDialog(); finish(); });
  on('t_lose', () => { for (const h of B.heroes) h.life = 0; B.over = 'lost'; paused = false; pauseMusic(false); closeDialog(); finish(); });
  on('t_back', () => { try { const r = Save.importText(localStorage.getItem(PRETEST_KEY) || ''); if (r && r.ok) { S = r.data; Save.save(S); Save.forgetCopies(); localStorage.removeItem(PRETEST_KEY); } } catch { /* bad copy */ } sfx.pick(); B = null; title(); });
  on('t_off', () => { setTest(false); sfx.pick(); back(); });
}

let packed = null; // the current progress, packed, made when Settings opens
async function exportSave() {
  const text = packed || await Save.packText(S, Bt.VERSION);
  const name = 'company-of-the-oak-save.txt';
  const file = typeof File === 'function' ? new File([text], name, { type: 'text/plain' }) : null;
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'The Company of the Oak progress' }); $('iomsg').textContent = 'Progress exported.'; return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $('iomsg').textContent = 'Progress exported as ' + name + '.';
}

// What a save holds, in a line: the chapter reached and battles won in all, so two saves can be compared.
function describe(d) { const c = d.camp || C.blankCamp(); const all = C.CHAPTERS.flatMap((x) => x.battles); const w = all.filter((b) => c.won[b.id]).length; const ch = C.currentChapter(c); return `chapter ${C.CHAPTERS.indexOf(ch) + 1}, ${w} of ${all.length} battles won, ${d.crowns} Crowns, ${c.iron} Iron, ${c.joined.length} heroes`; }
function confirmImport(r, back) {
  const when = r.savedAt ? new Date(r.savedAt).toLocaleString() : 'an unknown time';
  dialog(`
    <button class="close" id="x" aria-label="Close"></button>
    <div class="h">Replace this device\u2019s progress?</div>
    <div class="cmp"><div><b>On this device</b><span>${cap(describe(S))}</span></div><div><b>In the file</b><span>${cap(describe(r.data))}</span><em>Saved ${when}</em></div></div>
    <p class="note">The progress on this device will be replaced and can\u2019t be brought back.</p>
    <div class="row">${btn('yes', 'Replace it', 'primary gold')}${btn('no', 'Keep mine', 'ghost')}</div>`, 'confirm');
  on('x', back); on('no', back);
  on('yes', () => { S = r.data; Save.save(S); setFx(S.settings.fx); setMusicOn(S.settings.music); setVoiceOn(S.settings.voice); speed = S.settings.speed; setSpeedLabel(); title(); });
}

// ---------- controls ----------
const SPEEDS = [0.5, 1, 2, 3];
function setSpeedLabel() { $('spd').textContent = speed + '\u00d7'; }
function stepSpeed(d) {
  const i = Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed) + d));
  speed = SPEEDS[i]; S.settings.speed = speed; Save.save(S); setSpeedLabel();
}
on('pausebtn', pause);
on('slower', () => stepSpeed(-1));
on('faster', () => stepSpeed(1));
setSpeedLabel();
document.addEventListener('visibilitychange', () => { if (document.hidden) { Save.save(S); if (B && !B.over && !paused) pause(); } });
// Progress is kept the moment the game is put away or closed, as well as at every win (Eric, 27 Dec).
addEventListener('pagehide', () => Save.save(S));
document.addEventListener('pointerdown', (e) => { if ((abilFor || foeFor) && !e.target.closest('#abil') && !e.target.closest('.hcard') && !e.target.closest('.fcard')) closeAbilities(); });

// Updates: the new version downloads in the background with its progress shown at the top; once it's all here the
// game saves and restarts into it, or, in the middle of a battle, waits for the battle to end (Eric, 26 Dec).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  let waiting = null, reloading = false, lastV = '';
  const bar = () => $('upd') || (document.body.insertAdjacentHTML('beforeend', '<div id="upd" hidden><span id="updtext"></span><i class="updbar"><i id="updfill"></i></i><button id="updgo" class="primary gold small" hidden>Restart now</button></div>'), $('upd'));
  const show = (text, pct = null, button = false) => { const el = bar(); el.hidden = false; $('updtext').textContent = text; el.querySelector('.updbar').hidden = pct === null; if (pct !== null) $('updfill').style.width = pct + '%'; $('updgo').hidden = !button; };
  const inBattle = () => !!(B && !B.over) || !!VS;
  // Ask the waiting version to take over, and ask again until it does (a message can arrive too early).
  let asking = 0;
  const ask = () => navigator.serviceWorker.getRegistration().then((r) => { const w = (r && r.waiting) || waiting; if (w) w.postMessage({ type: 'skip' }); }).catch(() => {});
  const apply = () => { if (!waiting || reloading || asking) return; if (S) Save.save(S); show('Updating\u2026 your game is saved.', 100); ask(); asking = setInterval(() => (reloading ? clearInterval(asking) : ask()), 1000); };
  const ready = (w) => { waiting = w; if (inBattle()) show(`Version ${lastV || 'new'} is ready. It will start after this ${VS ? 'vault' : 'battle'}.`, 100, true); else apply(); };
  navigator.serviceWorker.addEventListener('message', (e) => {
    const m = e.data || {};
    if (m.version && m.version !== Bt.VERSION) lastV = m.version;
    if (m.type === 'progress' && navigator.serviceWorker.controller && m.version !== Bt.VERSION) show(`Downloading version ${m.version}: ${m.done} of ${m.total} files`, Math.round((100 * m.done) / Math.max(1, m.total)));
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading || !waiting) return; reloading = true; location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const watch = (w) => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w); });
    if (reg.waiting && navigator.serviceWorker.controller) ready(reg.waiting);
    reg.addEventListener('updatefound', () => { if (navigator.serviceWorker.controller) show('A new version is on its way\u2026', 0); watch(reg.installing); });
    // Look again whenever the game comes back to the front, and every half hour while it's open.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    // Once a battle or the vault ends, a waiting update goes in.
    setInterval(() => { if (waiting && !reloading && !inBattle()) apply(); }, 2000);
  }).catch(() => {});
  document.addEventListener('click', (e) => { if (e.target && e.target.id === 'updgo') apply(); });
}
// Ask the browser to keep this game's save even when space runs low (it may say no; the save still works).
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if (params.has('debug')) window.__coo = { get B() { return B; }, Bd, Bt, C, get S() { return S; }, start, title, map, playerMove, get campHero() { return campHero; }, set campHero(v) { campHero = v; }, campScreen, intro, finish, refresh, showFoeActs, resync, vis, get busy() { return busy; }, get VS() { return VS; }, VT, vTry, vaultPlay, vResync,
  debugHoles: () => { const out = { nulls: 0, novis: 0, off: [] }; B.board.grid.forEach((row, r) => row.forEach((g, c) => { if (!g) { out.nulls++; return; } const v = vis.get(g.id); if (!v) out.novis++; else if (Math.abs(v.x - c) > 0.01 || Math.abs(v.y - r) > 0.01 || v.a < 0.99 || v.s < 0.9) out.off.push([r, c, +v.x.toFixed(2), +v.y.toFixed(2), +v.a.toFixed(2), +v.s.toFixed(2)]); })); const seen = new Map(); B.board.grid.flat().forEach((g) => { const v = g && vis.get(g.id); if (!v) return; const k = Math.round(v.x) + ',' + Math.round(v.y); seen.set(k, (seen.get(k) || 0) + 1); }); out.stacked = [...seen].filter(([, n]) => n > 1).map(([k]) => k); out.dying = dying.length; out.extraVis = vis.size - 64; return out; } };

(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('40px Fell'), document.fonts.load('20px Lilita')]), new Promise((r) => setTimeout(r, 1500))]); } catch { /* fonts are a nicety */ }
  layout();
  requestAnimationFrame(frame);
  $('boot').remove();
  title();
})();
