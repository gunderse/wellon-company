// Saving, and moving progress to another device (Eric, 24 Dec 2026): Export writes one file holding
// everything this device has saved; Import checks it and, once the player says yes, replaces it.
import { blankCamp, checkCamp } from './campaign.js';
export const GAME = 'company-of-the-oak';
export const SAVE_VERSION = 2;
const KEY = 'coo-save';

export function blank() {
  return { ladder: 0, best: 0, crowns: 60, wins: 0, losses: 0, camp: blankCamp(), settings: { fx: true, music: true, voice: true, speed: 1, level: 'steady' } };
}

export function load(store = globalThis.localStorage) {
  try {
    const raw = store && store.getItem(KEY);
    if (!raw) return blank();
    const r = check(JSON.parse(raw));
    return r.ok ? r.data : blank();
  } catch { return blank(); }
}
export function save(data, store = globalThis.localStorage) {
  try { store && store.setItem(KEY, JSON.stringify(data)); } catch { /* private mode or full: play on */ }
}

// The file a player carries to another device.
export function exportText(data, version = '') {
  return JSON.stringify({ game: GAME, saveVersion: SAVE_VERSION, gameVersion: version, savedAt: new Date().toISOString(), data }, null, 2);
}

const num = (x, lo, hi) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;

// Checks a save's contents and fills anything missing from a fresh save. Never throws.
export function check(d) {
  if (!d || typeof d !== 'object') return { ok: false, error: 'The file holds no saved game.' };
  const out = blank();
  if (!num(d.ladder, 0, 99) || !num(d.best, 0, 99) || !num(d.crowns, 0, 1e9)) return { ok: false, error: 'Some numbers in the file are out of range.' };
  out.ladder = Math.floor(d.ladder); out.best = Math.floor(d.best); out.crowns = Math.floor(d.crowns);
  if (num(d.wins, 0, 1e7)) out.wins = Math.floor(d.wins);
  if (num(d.losses, 0, 1e7)) out.losses = Math.floor(d.losses);
  out.camp = checkCamp(d.camp);
  const s = d.settings || {};
  if (typeof s.fx === 'boolean') out.settings.fx = s.fx;
  if (typeof s.music === 'boolean') out.settings.music = s.music;
  if (typeof s.voice === 'boolean') out.settings.voice = s.voice;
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
