// Saving, and moving progress to another device (Eric, 24 Dec 2026): Export writes one file holding
// everything this device has saved; Import checks it and, once the player says yes, replaces it.
import { blankCamp, checkCamp } from './campaign.js';
import { VERSION } from './battle.js';
export const GAME = 'company-of-the-oak';
export const SAVE_VERSION = 2;
const KEY = 'coo-save', BACKUP = 'coo-save-backup';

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

export function load(store = globalThis.localStorage) {
  try {
    const raw = store && store.getItem(KEY);
    if (!raw) return blank();
    const d = JSON.parse(raw);
    if (d && newer(d.v, VERSION)) savedBy = d.v;
    const r = check(d);
    if (r.ok) return r.data;
    const b = backup(store);
    return b || blank();
  } catch { return backup(store) || blank(); }
}
export function save(data, store = globalThis.localStorage) {
  if (savedBy || !store) return;
  try {
    const old = store.getItem(KEY);
    if (old) { try { const o = JSON.parse(old); if (progress(o) > progress(data)) store.setItem(BACKUP, old); } catch { store.setItem(BACKUP, old); } }
    store.setItem(KEY, JSON.stringify({ ...data, v: VERSION }));
  } catch { /* private mode or full: play on */ }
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
