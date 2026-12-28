// Sound for The Company of the Oak: Eric's sound effects and music, with made-in-the-browser sounds as a fallback.
// Music always sits lower than the effects (Eric's rule from Defend the Realm) and pauses only when
// the player presses pause.
let ac = null, out = null, fxOn = true, musicOn = true;
const FX_LEVEL = 0.8, MUSIC_LEVEL = 0.3;

export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    out = ac.createGain();
    out.gain.value = FX_LEVEL;
    const comp = ac.createDynamicsCompressor();
    out.connect(comp); comp.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  loadAll();
  if (track && track.paused && !paused && musicOn) track.play().catch(() => {});
}
export function setFx(on) { fxOn = on; if (amb) amb.g.gain.setTargetAtTime(on ? 0.45 : 0, ac.currentTime, 0.2); }
export function setMusicOn(on) { musicOn = on; if (track) { track.volume = on ? MUSIC_LEVEL : 0; if (on && !paused) track.play().catch(() => {}); } }

function tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0, attack = 0.005 } = {}) {
  if (!ac || !fxOn) return;
  const t = ac.currentTime + at;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, { vol = 0.2, at = 0, freq = 1200, q = 0.8, type = 'bandpass', slide = 1 } = {}) {
  if (!ac || !fxOn) return;
  const t = ac.currentTime + at;
  const n = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (slide !== 1) f.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(out); src.start(t);
}

const synth = {
  pick() { tone(660, 0.06, { type: 'triangle', vol: 0.12 }); },
  swap() { noise(0.14, { vol: 0.18, freq: 900, slide: 2.2 }); tone(330, 0.08, { type: 'triangle', vol: 0.06 }); },
  nope() { tone(150, 0.12, { type: 'square', vol: 0.06 }); tone(120, 0.14, { type: 'square', vol: 0.05, at: 0.08 }); },
  // A bright chime that climbs with each round of a chain.
  match(chain = 1, kind = 0) {
    const base = [523, 587, 659, 698, 784, 880, 988][Math.min(6, chain - 1)];
    const lift = [1, 1.05, 1.12, 1.19, 0.94, 1, 1.26][kind] || 1;
    tone(base * lift, 0.32, { type: 'sine', vol: 0.22 });
    tone(base * lift * 2, 0.22, { type: 'sine', vol: 0.07, at: 0.01 });
    tone(base * lift * 3.01, 0.12, { type: 'triangle', vol: 0.03, at: 0.015 });
  },
  land() { noise(0.05, { vol: 0.08, freq: 400, q: 1.5 }); },
  hit(heavy = false) {
    noise(heavy ? 0.35 : 0.2, { vol: heavy ? 0.5 : 0.35, freq: heavy ? 500 : 800, slide: 0.4, type: 'lowpass', q: 0.5 });
    tone(heavy ? 90 : 120, heavy ? 0.4 : 0.22, { type: 'sine', vol: 0.4, slide: 0.5 });
    noise(0.12, { vol: 0.15, freq: 3200, at: 0.01 });
  },
  spark() { [0, 1, 2, 3].forEach((i) => tone(880 * Math.pow(1.26, i), 0.18, { type: 'triangle', vol: 0.09, at: i * 0.045 })); },
  blast() { noise(0.5, { vol: 0.35, freq: 2000, slide: 0.2 }); tone(220, 0.5, { type: 'sawtooth', vol: 0.05, slide: 0.5 }); },
  coin() { tone(1568, 0.1, { type: 'square', vol: 0.04 }); tone(2093, 0.16, { type: 'square', vol: 0.04, at: 0.06 }); },
  extra() { tone(784, 0.25, { type: 'triangle', vol: 0.14 }); tone(1175, 0.4, { type: 'triangle', vol: 0.12, at: 0.12 }); },
  ember() { noise(0.6, { vol: 0.35, freq: 600, slide: 3, type: 'lowpass' }); tone(110, 0.6, { type: 'sawtooth', vol: 0.08, slide: 2 }); },
  // A hero levels up: a short brass call, then a held chord.
  fanfare() {
    [[392, 0], [523, 0.12], [659, 0.24]].forEach(([f, at]) => { tone(f, 0.22, { type: 'sawtooth', vol: 0.05, at }); tone(f, 0.24, { type: 'triangle', vol: 0.12, at }); });
    [523, 659, 784, 1047].forEach((f) => { tone(f, 1.1, { type: 'triangle', vol: 0.09, at: 0.4, attack: 0.04 }); tone(f, 1.0, { type: 'sawtooth', vol: 0.025, at: 0.4, attack: 0.04 }); });
    noise(0.5, { vol: 0.08, freq: 6000, at: 0.4, slide: 0.5 });
  },
  won() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.14, at: i * 0.12 })); },
  lost() { [392, 330, 262].forEach((f, i) => tone(f, 0.6, { type: 'sine', vol: 0.14, at: i * 0.22 })); },
  shuffle() { for (let i = 0; i < 6; i++) noise(0.06, { vol: 0.1, freq: 1500, at: i * 0.05 }); },
};
// Real sound effects (Eric, 27 Dec: 190 sounds he made, kept in the art kit's export/sfx). Each is fetched and
// decoded once the player first touches the game; until a sound is ready, the old made-in-the-browser one plays.
const SAMPLES = ['ui/tap', 'ui/denied', 'ui/success', 'ui/tab', 'ui/page-turn', 'ui/notify', 'ui/tick', 'coins/coin', 'coins/coins', 'coins/coin-pour', 'coins/buy',
  'keys/key-jingle', 'keys/key-turn', 'keys/chest-open',
  'gems/swap', 'gems/swap-back', 'gems/match-1', 'gems/match-2', 'gems/match-3', 'gems/match-4', 'gems/match-5', 'gems/land', 'gems/fly', 'gems/spark', 'gems/spark-burst',
  'gems/extra-turn', 'gems/shuffle', 'gems/ready', 'gems/target', 'gems/wither', 'gems/stone-crack',
  'vault/merge', 'vault/merge-big', 'vault/hoard', 'vault/hourglass', 'vault/light-fingers', 'vault/time-low', 'vault/key-found',
  'combat/swing', 'combat/hit', 'combat/hit-heavy', 'combat/hit-metal', 'combat/hit-shield', 'combat/cleave', 'combat/slam', 'combat/crit', 'combat/guard', 'combat/hurt', 'combat/fall',
  'combat/defeat-foe', 'combat/bow-shot', 'combat/arrow-hit', 'combat/volley',
  'magic/ember', 'magic/heal', 'magic/ward', 'magic/song', 'magic/starfall', 'magic/stars-read', 'magic/smoke', 'magic/forged-orders', 'magic/white-sun', 'magic/dark-cloak', 'magic/learn',
  'build/anvil', 'build/forge',
  'foes/auger', 'foes/auger-cry', 'foes/golem-step', 'foes/golem-break', 'foes/hound', 'foes/ironclad', 'foes/seer', 'foes/giant-step', 'foes/boss', 'foes/boss-down',
  'stings/level-up', 'stings/rare', 'stings/unique', 'stings/secret', 'stings/joins', 'stings/deed', 'stings/quest-done',
  'world/camp', 'world/vault',
  // Eric's village set (27 Dec): the vault's great iron door, and leather for Ouldeon's bestiary
  'doors/iron-vault-open', 'doors/iron-vault-close', 'books/leather-open', 'books/leather-close',
  // Eric's batch 9 (27 Dec): short, dry gem matches and a short coin, so fast chains don't blur together
  'gems/match-short-1', 'gems/match-short-2', 'gems/match-short-3', 'gems/match-short-4', 'gems/match-short-5', 'coins/coin-short'];
export const SFX_FILES = SAMPLES.map((n) => `sfx/${n}.mp3`);
const bufs = new Map(); let loading = false;
function loadAll() {
  if (loading || !ac) return; loading = true;
  // The loops and the most used first, a few at a time, so the first taps already sound right.
  const order = [...SAMPLES].sort((a, b) => (/^(ui|gems)\//.test(b) ? 1 : 0) - (/^(ui|gems)\//.test(a) ? 1 : 0));
  let i = 0;
  const next = () => { const n = order[i++]; if (!n) return; fetch(`sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => ab && new Promise((ok) => ac.decodeAudioData(ab, ok, () => ok(null)))).then((b) => { if (b) bufs.set(n, b); }).catch(() => {}).then(next); };
  for (let k = 0; k < 4; k++) next();
}
// Plays a sound by its kit name; false if it isn't ready, so the caller can fall back.
const last = new Map();
function snd(name, { vol = 1, rate = 1, at = 0, gap = 0.03 } = {}) {
  if (!ac || !fxOn) return true;
  const b = bufs.get(name); if (!b) return false;
  const now = ac.currentTime;
  if (now - (last.get(name) || -9) < gap) return true; // the same sound twice in a breath is just louder, not richer
  last.set(name, now);
  const src = ac.createBufferSource(); src.buffer = b; src.playbackRate.value = rate;
  const g = ac.createGain(); g.gain.value = vol;
  src.connect(g); g.connect(out); src.start(now + at);
  return true;
}
export function play(name, opts) { snd(name, opts); }
// A background loop under the music: the camp's fire, the vault's dark (Eric's camp and vault sounds).
let amb = null, ambName = null;
export function ambience(name) {
  if (name === ambName && amb) return;
  if (amb) { const a = amb; a.g.gain.setTargetAtTime(0, ac.currentTime, 0.4); setTimeout(() => { try { a.src.stop(); } catch {} }, 2000); amb = null; }
  ambName = name;
  if (!name || !ac) return;
  const b = bufs.get(name);
  if (!b) { setTimeout(() => { if (ambName === name && !amb) { ambName = null; ambience(name); } }, 1500); return; }
  const src = ac.createBufferSource(); src.buffer = b; src.loop = true;
  const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(fxOn ? 0.45 : 0, ac.currentTime, 0.6);
  src.connect(g); g.connect(out); src.start(); amb = { src, g };
}
// What each hero's ability sounds like.
const ABILITY = { emberstrike: 'magic/ember', longbow: 'combat/bow-shot', cover: 'combat/guard', holdline: 'combat/guard', orders: 'magic/forged-orders', fineprint: 'ui/page-turn',
  fingers: 'vault/light-fingers', lock: 'keys/key-turn', song: 'magic/song', tune: 'magic/heal', stars: 'magic/stars-read', ward: 'magic/ward', hammerfall: 'combat/slam',
  volley: 'combat/volley', coin: 'coins/coins', smoke: 'magic/smoke', verse: 'magic/learn', starfall: 'magic/starfall', mend: 'magic/heal' };
// What each kind of foe sounds like when it acts.
const FOE = [[/auger/, 'foes/auger'], [/golem|oldstone/, 'foes/golem-step'], [/hound|garrison/, 'foes/hound'], [/ironclad|guard|breck|captain|andanna/, 'foes/ironclad'],
  [/seer/, 'foes/seer'], [/dreid/, 'magic/dark-cloak'], [/vile/, 'foes/giant-step']];
export const sfx = {
  pick() { snd('ui/tap', { vol: 0.7 }) || synth.pick(); },
  tab() { snd('ui/tab', { vol: 0.8 }) || synth.pick(); },
  swap() { snd('gems/swap') || synth.swap(); },
  swapBack() { snd('gems/swap-back') || synth.nope(); },
  nope() { snd('ui/denied', { vol: 0.8 }) || synth.nope(); },
  // The first match of a move rings out in full; every cascade after it is short and dry, one step higher each time
  match(chain = 1, kind = 0) {
    const n = Math.max(1, Math.min(5, chain)), rate = [1, 1.03, 1.06, 1.09, 0.97, 1, 1.12][kind] || 1;
    (chain > 1 && snd(`gems/match-short-${n}`, { rate, vol: 0.9 })) || snd(`gems/match-${n}`, { rate, vol: 0.9 }) || synth.match(chain, kind);
  },
  land() { snd('gems/land', { vol: 0.6, gap: 0.08 }) || synth.land(); },
  fly() { snd('gems/fly', { vol: 0.5, gap: 0.15 }); },
  hit(heavy = false) { snd(heavy ? 'combat/hit-heavy' : 'combat/hit') || synth.hit(heavy); },
  hurt(heavy = false) { snd(heavy ? 'combat/hit-heavy' : 'combat/hurt') || synth.hit(heavy); },
  spark() { snd('gems/spark') || synth.spark(); },
  blast() { snd('gems/spark-burst') || synth.blast(); },
  coin() { snd('coins/coin-short', { gap: 0.06 }) || snd('coins/coin', { gap: 0.06 }) || synth.coin(); },
  coins() { snd('coins/coins') || synth.coin(); },
  extra() { snd('gems/extra-turn') || synth.extra(); },
  ember() { snd('magic/ember') || synth.ember(); },
  forge() { snd('build/forge') || synth.ember(); },
  wear() { snd('ui/success', { vol: 0.8 }) || synth.ember(); },
  fanfare() { snd('stings/level-up') || synth.fanfare(); },
  won() { snd('coins/coin-pour') || synth.won(); },
  lost() { synth.lost(); },
  shuffle() { snd('gems/shuffle') || synth.shuffle(); },
  wither() { snd('gems/wither', { vol: 0.9, gap: 0.2 }) || synth.blast(); },
  crack() { snd('gems/stone-crack') || synth.spark(); },
  ready() { snd('gems/ready', { vol: 0.6, gap: 0.5 }); },
  target() { snd('gems/target', { vol: 0.8 }); },
  ability(id) { snd(ABILITY[id] || 'gems/spark') || (id === 'emberstrike' ? synth.ember() : synth.spark()); },
  foe(id) { const m = FOE.find(([re]) => re.test(id)); if (m) snd(m[1], { vol: 0.85, gap: 0.3 }); },
  beaten(boss) { snd(boss ? 'foes/boss-down' : 'combat/defeat-foe') || synth.spark(); },
  fall() { snd('combat/fall') || synth.lost(); },
  freed() { snd('magic/heal') || synth.spark(); },
  boss() { snd('foes/boss'); },
  key() { snd('keys/key-jingle') || synth.coin(); },
  joins() { snd('stings/joins'); },
  deed() { snd('stings/deed'); },
  rare(big) { snd(big ? 'stings/unique' : 'stings/rare'); },
  merge(big) { snd(big ? 'vault/merge-big' : 'vault/merge', { gap: 0.08 }) || synth.coin(); },
  hoard() { snd('vault/hoard') || synth.won(); },
  hourglass() { snd('vault/hourglass') || synth.extra(); },
  lift() { snd('vault/light-fingers') || synth.spark(); },
  keyFound() { snd('vault/key-found') || synth.extra(); },
  timeLow() { snd('vault/time-low', { vol: 0.8 }); },
  unlockVault() { snd('keys/key-turn') || synth.coin(); snd('doors/iron-vault-open', { vol: 0.75, at: 0.55 }); },
  vaultShut() { snd('doors/iron-vault-close', { vol: 0.6 }); },
  bookOpen() { snd('books/leather-open', { vol: 0.8 }) || synth.pick(); },
  bookClose() { snd('books/leather-close', { vol: 0.7 }); },
  chest() { snd('keys/chest-open') || synth.coin(); },
  tick() { snd('ui/tick', { vol: 0.5, gap: 0.04 }); },
};


// ---------- music ----------
let track = null, trackSrc = '', paused = false, stingEl = null;
// A list of tracks plays them in turn, each once, round and round (Eric, 27 Dec: heists and forgeries).
let list = null, listAt = 0;
export function music(src, start = 0) {
  const key = Array.isArray(src) ? src.join('|') : src;
  if (key === trackSrc && track) return;
  if (track) { track.pause(); track = null; }
  trackSrc = key;
  if (!src) { list = null; return; }
  if (Array.isArray(src)) { list = src; listAt = ((start % src.length) + src.length) % src.length; src = list[listAt]; } else list = null;
  track = new Audio(src);
  track.loop = !list;
  if (list) { const mine = trackSrc; track.addEventListener('ended', function next() { if (trackSrc !== mine || !list) return; listAt = (listAt + 1) % list.length; const t = new Audio(list[listAt]); t.volume = musicOn ? MUSIC_LEVEL : 0; t.addEventListener('ended', next); track = t; if (!paused) t.play().catch(() => {}); }); }
  track.volume = musicOn ? MUSIC_LEVEL : 0;
  // A sting still sounding finishes first; the new track comes in after it.
  if (stingEl && !stingEl.ended && !stingEl.paused) { const t = track; stingEl.addEventListener('ended', () => { if (track === t && !paused) t.play().catch(() => {}); }, { once: true }); return; }
  if (!paused) track.play().catch(() => {});
}
// A short piece once, in place of the music: a win, a loss, a boss beaten (Eric's picks, 27 Dec).
// The track stops; whatever screen comes next starts its own.
export function sting(src) {
  if (track) { track.pause(); track = null; trackSrc = ''; }
  if (stingEl) { stingEl.pause(); stingEl = null; }
  if (!musicOn || !src) return;
  stingEl = new Audio(src); stingEl.volume = Math.min(1, MUSIC_LEVEL * 1.6);
  stingEl.play().catch(() => {});
}
export function pauseMusic(p) { paused = p; if (amb && ac) amb.g.gain.setTargetAtTime(p || !fxOn ? 0 : 0.45, ac.currentTime, 0.2); if (track) { if (p) track.pause(); else if (musicOn) track.play().catch(() => {}); } }

// ---------- voices ----------
// One spoken line at a time, above the music; the music dips while someone speaks (Eric's rule).
// A line whose file isn't there yet just stays silent.
let voice = null, voiceOn = true;
const DUCK = 0.1;
export function setVoiceOn(on) { voiceOn = on; if (!on && voice) { voice.pause(); voice = null; unduck(); } }
function unduck() { if (track && musicOn) track.volume = MUSIC_LEVEL; }
// Which lines have a file: voice/index.json, written when Eric's recordings are copied in.
let have = new Set();
fetch('voice/index.json').then((r) => (r.ok ? r.json() : [])).then((list) => { have = new Set(list); }).catch(() => {});
export function speak(key) {
  if (!voiceOn || !key || !have.has(key)) return;
  if (voice) { voice.pause(); voice = null; }
  const v = new Audio(`voice/${key}.mp3`);
  voice = v;
  v.volume = 1;
  const done = () => { if (voice === v) { voice = null; unduck(); } };
  v.addEventListener('ended', done); v.addEventListener('error', done);
  v.play().then(() => { if (voice === v && track && musicOn) track.volume = DUCK; }).catch(done);
}
export function hush() { if (voice) { voice.pause(); voice = null; unduck(); } }

// Out of sight, nothing plays (the camp fire and vault loops included).
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
