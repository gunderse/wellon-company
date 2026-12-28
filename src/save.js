// Saving, and moving progress to another device (Eric, 24 Dec 2026): Export writes one file holding
// everything this device has saved; Import checks it and, once the player says yes, replaces it.
import { blankCamp, checkCamp } from './campaign.js';
import { VERSION } from './battle.js';
export const GAME = 'company-of-the-oak';
export const SAVE_VERSION = 2;
const KEY = 'coo-save', BACKUP = 'coo-save-backup', PRETEST = 'coo-save-pretest', ROLL = 'coo-save-roll', LOST = 'coo-save-unreadable';
const ROLL_KEEP = 3; // one copy a day, the last three days the game was played

// Saves must come through updates (Eric, 25 Dec). Every save says which version wrote it. If this copy of
// the game is older than the one that last saved here (an old copy still in the browser's cache), it plays
// but writes nothing, so it can't throw away what the newer version knows. And before any save that would
// leave fewer battles won than the one it replaces, the old one is kept as a backup the player can bring back.
const vnum = (v) => (typeof v === 'string' ? v.split('.').map((x) => parseInt(x, 10) || 0) : []);
export function newer(a, b) { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
let savedBy = null; // the version that wrote this device's save, when newer than this one
export const newerSave = () => savedBy;
export function progress(d) {
  const c = (d && d.camp) || {};
  return Object.keys(c.won || {}).length + Object.values(c.bounties || {}).reduce((a, b) => a + (+b || 0), 0) + ((c.road && +c.road.best) || 0);
}

export function blank() {
  return { ladder: 0, best: 0, crowns: 60, wins: 0, losses: 0, camp: blankCamp(), settings: { fx: true, music: true, voice: true, spot: true, speed: 1, level: 'steady' } };
}

// A save is never lost to the game itself (Eric, 28 Dec: a player came back to a fresh start). Loading reads
// every copy this device holds: the save, the copy kept aside, the copy kept before the test tools, the daily
// copies and any save that once could not be read, and repairs what it can rather than starting over. The
// player never chooses to start over (there is no button for it), so the copy with the most of the tale done
// is the one they want; if that isn't the main save, it takes its place and the main save is kept aside.
const get = (store, k) => { try { return store.getItem(k); } catch { return null; } };
const set = (store, k, v) => { try { store.setItem(k, v); return true; } catch { return false; } };
function candidates(store) {
  const out = [];
  const add = (raw, from) => {
    if (!raw || typeof raw !== 'string') return;
    let d; try { d = JSON.parse(raw); } catch { return; }
    if (d && d.game === GAME && d.data) d = d.data; // an exported file's text, kept whole
    const r = repair(d); if (r) out.push({ data: r, raw: d, from });
  };
  add(get(store, KEY), 'save'); add(get(store, BACKUP), 'backup'); add(get(store, PRETEST), 'pretest');
  try { for (const x of JSON.parse(get(store, ROLL) || '[]')) add(x && x.raw, 'daily'); } catch { /* none */ }
  try { for (const x of JSON.parse(get(store, LOST) || '[]')) add(x && x.raw, 'unreadable'); } catch { /* none */ }
  return out;
}
// check(), but a save with a bad number is mended, not thrown away.
function repair(d) {
  if (!d || typeof d !== 'object') return null;
  const r = check(d); if (r.ok) return r.data;
  const fixed = check({ ...d, crowns: Number.isFinite(+d.crowns) && +d.crowns >= 0 ? Math.min(1e9, +d.crowns) : 0 });
  return fixed.ok ? fixed.data : null;
}
let recovered = null; // what loading brought back, for the title screen to say
export const recoveredFrom = () => recovered;
export function load(store = globalThis.localStorage) {
  savedBy = null; recovered = null;
  if (!store) return blank();
  const raw = get(store, KEY);
  let main = null;
  if (raw) { try { const d = JSON.parse(raw); if (d && newer(d.v, VERSION)) savedBy = d.v; main = repair(d); } catch { /* unreadable: kept below */ } }
  if (raw && !main) keepUnreadable(store, raw);
  const all = candidates(store);
  let best = main, bestP = main ? progress(main) : -1;
  for (const c of all) if (c.from !== 'save' && progress(c.data) > bestP) { best = c.data; bestP = progress(c.data); recovered = { from: c.from, won: Object.keys(c.data.camp.won).length, had: main ? Object.keys(main.camp.won).length : 0 }; }
  if (recovered && !savedBy) {
    if (main) set(store, BACKUP, JSON.stringify({ ...main, v: VERSION }));
    set(store, KEY, JSON.stringify({ ...best, v: VERSION }));
  }
  return best || blank();
}
// A save the game can't read is never written over: it goes into a list of its own, to be mended later.
function keepUnreadable(store, raw) {
  let list = []; try { list = JSON.parse(get(store, LOST) || '[]'); } catch { list = []; }
  if (!Array.isArray(list)) list = [];
  if (list.some((x) => x && x.raw === raw)) return;
  list.push({ at: new Date().toISOString(), raw }); set(store, LOST, JSON.stringify(list.slice(-3)));
}
export function save(data, store = globalThis.localStorage) {
  if (savedBy || !store) return;
  try {
    const old = get(store, KEY);
    if (old) {
      let o = null; try { o = JSON.parse(old); } catch { keepUnreadable(store, old); }
      if (o && progress(o) > progress(data)) set(store, BACKUP, old);
      if (o) roll(store, old);
    }
    const text = JSON.stringify({ ...data, v: VERSION });
    if (store === globalThis.localStorage && globalThis.indexedDB) mirror(text); else idbOk = false;
    store.setItem(KEY, text);
    // Read it back: a browser that is full, or that throws saves away, is told to the player rather than hidden.
    lsFailed = store.getItem(KEY) !== text;
  } catch {
    // Full: let go of the spare copies and try once more before giving up.
    try { store.removeItem(ROLL); store.removeItem(LOST); store.setItem(KEY, JSON.stringify({ ...data, v: VERSION })); lsFailed = false; } catch { lsFailed = true; }
  }
}
let lsFailed = false, idbOk = null; // the last save into localStorage failed; whether the last IndexedDB copy got through
// Only when no copy got through at all is the player told (a copy still on its way to IndexedDB counts as kept).
export const saveFailed = () => lsFailed && idbOk === false;

// ---------- a second copy in IndexedDB (28 Dec) ----------
// Every Wellon game on gunderse.github.io shares one localStorage, a few megabytes in Safari. If the other games
// fill it, a save there fails. So each save is also written to IndexedDB, which has its own, much larger room, and
// on opening the game the fuller of the two copies wins. IndexedDB keeps the newest copy and the one before it.
const IDB = 'coo-saves', IDB_STORE = 'saves';
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((ok) => {
    try {
      const req = globalThis.indexedDB && globalThis.indexedDB.open(IDB, 1);
      if (!req) return ok(null);
      req.onupgradeneeded = () => { try { req.result.createObjectStore(IDB_STORE); } catch { /* already there */ } };
      req.onsuccess = () => ok(req.result); req.onerror = () => ok(null); req.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return dbp;
}
let lastMirror = null, mirroring = false, pending = null;
function mirror(text) {
  pending = text; if (mirroring) return; mirroring = true;
  const run = async () => {
    while (pending) {
      const t = pending; pending = null;
      const d = await db();
      if (!d) { idbOk = false; break; }
      idbOk = await new Promise((ok) => {
        try {
          const tx = d.transaction(IDB_STORE, 'readwrite'), st = tx.objectStore(IDB_STORE);
          if (lastMirror && lastMirror !== t) st.put(lastMirror, 'spare');
          st.put(t, 'save'); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); tx.onabort = () => ok(false);
        } catch { ok(false); }
      });
      if (idbOk) lastMirror = t;
    }
    mirroring = false;
  };
  run();
}
// The copies in IndexedDB, mended, fullest first; [] when there are none or IndexedDB is off.
export async function deepCopies() {
  const d = await db(); if (!d) return [];
  const raws = await new Promise((ok) => {
    try { const st = d.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE), out = []; const a = st.get('save'), b = st.get('spare');
      a.onsuccess = () => { out[0] = a.result; }; b.onsuccess = () => { out[1] = b.result; }; st.transaction.oncomplete = () => ok(out); st.transaction.onerror = () => ok([]); } catch { ok([]); }
  });
  const out = [];
  for (const raw of raws) { if (typeof raw !== 'string') continue; try { const d2 = JSON.parse(raw); const r = repair(d2); if (r) out.push({ data: r, v: d2.v }); } catch { /* unreadable */ } }
  if (raws[0] && !lastMirror) lastMirror = raws[0];
  return out.sort((x, y) => progress(y.data) - progress(x.data));
}
// After opening: if IndexedDB holds a fuller copy than the one loaded, it takes over (the loaded one is kept aside).
export async function deeper(current) {
  if (savedBy) return null;
  const c = (await deepCopies())[0];
  if (!c || progress(c.data) <= progress(current) || newer(c.v, VERSION)) return null;
  recovered = { from: 'indexeddb', won: Object.keys(c.data.camp.won).length, had: Object.keys(current.camp.won).length };
  keepAside(current);
  return c.data;
}
// After the test tools put a save back, the copies made while testing are let go, so loading doesn't bring them back.
export function forgetCopies(store = globalThis.localStorage) {
  try { store.removeItem(BACKUP); store.removeItem(ROLL); } catch { /* nothing to drop */ }
  lastMirror = null; db().then((d) => { try { d && d.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE).delete('spare'); } catch { /* none */ } });
}
// One copy a day of the save as it stood, the last three days played.
function roll(store, raw) {
  const day = new Date().toISOString().slice(0, 10);
  let list = []; try { list = JSON.parse(get(store, ROLL) || '[]'); } catch { list = []; }
  if (!Array.isArray(list)) list = [];
  if (list.length && list[list.length - 1].day === day) return;
  list.push({ day, raw }); set(store, ROLL, JSON.stringify(list.slice(-ROLL_KEEP)));
}
// The save kept aside before progress went down, if any.
export function backup(store = globalThis.localStorage) {
  try { const raw = store && store.getItem(BACKUP); if (!raw) return null; const r = check(JSON.parse(raw)); return r.ok ? r.data : null; } catch { return null; }
}
// Keeps a save aside as the backup (the one replaced when the player brings an earlier one back).
export function keepAside(data, store = globalThis.localStorage) { try { store && store.setItem(BACKUP, JSON.stringify({ ...data, v: VERSION })); } catch { /* full: play on */ } }
export function dropBackup(store = globalThis.localStorage) { try { store && store.removeItem(BACKUP); } catch { /* nothing to drop */ } }

// The file a player carries to another device.
export function exportText(data, version = '') {
  return JSON.stringify({ game: GAME, saveVersion: SAVE_VERSION, gameVersion: version, savedAt: new Date().toISOString(), data }, null, 2);
}

const num = (x, lo, hi) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;

// Checks a save's contents and fills anything missing from a fresh save. Never throws.
export function check(d) {
  if (!d || typeof d !== 'object') return { ok: false, error: 'The file holds no saved game.' };
  const out = blank();
  if (!num(d.crowns, 0, 1e9)) return { ok: false, error: 'Some numbers in the file are out of range.' };
  if (num(d.ladder, 0, 99)) out.ladder = Math.floor(d.ladder);
  if (num(d.best, 0, 99)) out.best = Math.floor(d.best);
  out.crowns = Math.floor(d.crowns);
  if (num(d.wins, 0, 1e7)) out.wins = Math.floor(d.wins);
  if (num(d.losses, 0, 1e7)) out.losses = Math.floor(d.losses);
  out.camp = checkCamp(d.camp);
  const s = d.settings || {};
  if (typeof s.fx === 'boolean') out.settings.fx = s.fx;
  if (typeof s.music === 'boolean') out.settings.music = s.music;
  if (typeof s.voice === 'boolean') out.settings.voice = s.voice;
  if (typeof s.spot === 'boolean') out.settings.spot = s.spot;
  if ([0.5, 1, 2, 3].includes(s.speed)) out.settings.speed = s.speed;
  if (['gentle', 'steady', 'hard'].includes(s.level)) out.settings.level = s.level;
  return { ok: true, data: out };
}

// Older save versions become the current one here, one step at a time.
// 1 to 2 (milestone 3): the campaign arrives. The old four-fight ladder has no place on the map, so the
// camp starts fresh; Crowns, wins and settings carry over.
const MIGRATE = { 1: (d) => ({ ...d, camp: blankCamp() }) };

// ---------- the packed export (Eric, 28 Dec): smaller, and not easy to read or edit by hand ----------
// "WOAK1." + the save's JSON, deflated and written in URL-safe base64, + "." + a keyed checksum. A browser
// without CompressionStream writes "WOAK0." with the JSON in base64, unpacked. An edited text fails the checksum
// and is refused. The key lives in the game's own code, so this stops casual editing, not a determined player.
// Every older form (the plain JSON file, a saveVersion 1 file) still imports.
const PACK = 'WOAK', SALT = 'oak-and-ember:wellon:company';
function sum(str) { // cyrb53, a fast 53-bit hash, keyed with SALT
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const t = SALT + str;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const b64u = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (t) => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
async function through(bytes, stream) { const r = new Response(new Blob([bytes]).stream().pipeThrough(stream)); return new Uint8Array(await r.arrayBuffer()); }
const canPack = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
export async function packText(data, version = '') {
  const json = JSON.stringify({ game: GAME, saveVersion: SAVE_VERSION, gameVersion: version, savedAt: new Date().toISOString(), data });
  const raw = new TextEncoder().encode(json);
  let body, form = '1';
  try { if (!canPack()) throw 0; body = b64u(await through(raw, new CompressionStream('deflate-raw'))); } catch { body = b64u(raw); form = '0'; }
  const head = `${PACK}${form}.${body}`;
  return `${head}.${sum(head)}`;
}
// The JSON inside a packed text, or an error.
export async function unpackText(text) {
  const t = String(text || '').replace(/\s+/g, '');
  const m = /^WOAK([01])\.([A-Za-z0-9_-]+)\.([0-9a-z]+)$/.exec(t);
  if (!m) return { ok: false, error: 'That progress text is incomplete. Copy all of it and try again.' };
  if (sum(`${PACK}${m[1]}.${m[2]}`) !== m[3]) return { ok: false, error: 'That progress text has been changed, so the game can\u2019t load it.' };
  try {
    let bytes = unb64u(m[2]);
    if (m[1] === '1') { if (!canPack()) return { ok: false, error: 'This browser can\u2019t open packed progress. Update it and try again.' }; bytes = await through(bytes, new DecompressionStream('deflate-raw')); }
    return { ok: true, json: new TextDecoder().decode(bytes) };
  } catch { return { ok: false, error: 'That progress text is damaged or incomplete.' }; }
}
// Any form a player may bring: a packed text, or an older plain file.
export async function importAny(text) {
  const t = String(text || '').trim();
  if (/^WOAK/.test(t)) { const u = await unpackText(t); return u.ok ? importText(u.json) : u; }
  return importText(t);
}

export function importText(text) {
  if (typeof text !== 'string' || text.length > 2_000_000) return { ok: false, error: 'That file is too large to be a saved game.' };
  let f;
  try { f = JSON.parse(text); } catch { return { ok: false, error: 'That file is damaged or isn\u2019t a saved game.' }; }
  if (!f || f.game !== GAME) return { ok: false, error: 'That file is from another game.' };
  let v = f.saveVersion, d = f.data;
  if (!Number.isInteger(v) || v < 1) return { ok: false, error: 'That file has no save version.' };
  if (v > SAVE_VERSION) return { ok: false, error: 'That file comes from a newer version of the game. Update the game on this device first.' };
  while (v < SAVE_VERSION) { if (!MIGRATE[v]) return { ok: false, error: 'That save is too old to read.' }; d = MIGRATE[v](d); v++; }
  const r = check(d);
  if (!r.ok) return r;
  return { ok: true, data: r.data, savedAt: typeof f.savedAt === 'string' ? f.savedAt : '', gameVersion: typeof f.gameVersion === 'string' ? f.gameVersion : '' };
}
