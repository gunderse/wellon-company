// The Fox's vault (Eric, 26 Dec): a treasure board of its own. Three of a kind merge into one piece of the next
// kind, copper up to a hoard; a set number of turns, more for a match of four or five and for hourglasses; when the
// turns run out the treasure is counted into Crowns, and very rarely another key turns up. The plan's draft.
// No foes and no Wither. It costs three keys and pays back well under one on average (a key in one chest made
// in four, and in every hoard), so it can't feed itself.
import { rng } from './board.js';

export const SIZE = 7;
export const TIERS = [
  { id: 'copper', name: 'Copper coin', value: 1 },
  { id: 'silver', name: 'Silver coin', value: 3 },
  { id: 'gold', name: 'Gold coin', value: 9 },
  { id: 'purse', name: 'A purse of coin', value: 26 },
  { id: 'jewel', name: 'A cut jewel', value: 75 },
  { id: 'goblet', name: 'A jeweled goblet', value: 210 },
  { id: 'chest', name: 'A treasure chest', value: 600 },
  { id: 'hoard', name: 'The vault\u2019s hoard', value: 1600 },
];
export const MAX = TIERS.length - 1;
export const HOURGLASS = 99; // three hourglasses in a line give three more turns
export const METER = 10; // merges fill The Fox's meter; full, Light Fingers lifts one piece a tier
export const BASE_TURNS = 12;
// The top of the ladder can hold a key (Eric, 27 Dec): one in four chests made has a key in it, and every hoard
// made has one. A key a vault is about the best a strong player sees, against the three it costs.
export const CHEST_KEY = 0.25;
// Points to Crowns, after the tally.
export const crownsFor = (points) => Math.round(points / 10);
// The chance of another key: chests and hoards make it likelier, never above about one in seven.
export const keyChance = (counts) => Math.min(0.15, 0.03 * (counts[6] || 0) + 0.06 * (counts[7] || 0));
// Starting turns: The Fox's level and how many vaults the company has opened (it learns the way in), a little each.
export const startTurns = (foxLevel = 1, opened = 0) => BASE_TURNS + Math.floor(foxLevel / 3) + Math.min(3, Math.floor(opened / 2));

function spawnKind(r) {
  const x = r();
  if (x < 0.03) return HOURGLASS;
  if (x < 0.40) return 0;
  if (x < 0.69) return 1;
  if (x < 0.89) return 2;
  return 3;
}
const at = (g, r, c) => (r >= 0 && r < SIZE && c >= 0 && c < SIZE ? g[r][c] : null);

export function newVault({ seed = 1, turns = BASE_TURNS } = {}) {
  const V = { grid: [], left: turns, start: turns, meter: 0, merges: 0, best: 0, bonus: 0, nextId: 1, rand: rng(seed), over: false, gained: 0, keys: 0 };
  for (let r = 0; r < SIZE; r++) {
    V.grid.push([]);
    for (let c = 0; c < SIZE; c++) {
      let t;
      do t = spawnKind(V.rand); while ((c >= 2 && V.grid[r][c - 1].t === t && V.grid[r][c - 2].t === t) || (r >= 2 && V.grid[r - 1][c].t === t && V.grid[r - 2][c].t === t));
      V.grid[r].push({ id: V.nextId++, t });
    }
  }
  if (!movesOf(V.grid).length) shuffle(V);
  return V;
}

// Lines of three or more, joined where they touch, as groups of cells.
export function findGroups(grid) {
  const mark = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  const runs = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; ) { let e = c; while (e + 1 < SIZE && grid[r][e + 1].t === grid[r][c].t) e++; if (e - c >= 2) runs.push(Array.from({ length: e - c + 1 }, (_, k) => [r, c + k])); c = e + 1; }
  for (let c = 0; c < SIZE; c++) for (let r = 0; r < SIZE; ) { let e = r; while (e + 1 < SIZE && grid[e + 1][c].t === grid[r][c].t) e++; if (e - r >= 2) runs.push(Array.from({ length: e - r + 1 }, (_, k) => [r + k, c])); r = e + 1; }
  // Join runs that share a cell.
  const groups = [];
  for (const run of runs) {
    const hit = groups.filter((g) => run.some(([r, c]) => g.has(r * SIZE + c)));
    const merged = new Set(run.map(([r, c]) => r * SIZE + c));
    for (const g of hit) { for (const k of g) merged.add(k); groups.splice(groups.indexOf(g), 1); }
    groups.push(merged);
  }
  return groups.map((g) => { const cells = [...g].map((k) => [Math.floor(k / SIZE), k % SIZE]); const longest = longestLine(cells), bent = longest < cells.length; return { t: grid[cells[0][0]][cells[0][1]].t, cells, longest, bent, power: bent && cells.length >= 5 ? Math.max(longest, 5) : longest }; });
}
function longestLine(cells) {
  const s = new Set(cells.map(([r, c]) => r * SIZE + c)); let best = 0;
  for (const [r, c] of cells) { let h = 0; while (s.has(r * SIZE + c + h) && c + h < SIZE) h++; let v = 0; while (s.has((r + v) * SIZE + c) && r + v < SIZE) v++; best = Math.max(best, h, v); }
  return best;
}

export function movesOf(grid) {
  const out = [];
  const swap = (a, b) => { const t = grid[a[0]][a[1]]; grid[a[0]][a[1]] = grid[b[0]][b[1]]; grid[b[0]][b[1]] = t; };
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const b = [r + dr, c + dc]; if (!at(grid, b[0], b[1])) continue;
    swap([r, c], b); if (findGroups(grid).length) out.push([[r, c], b]); swap([r, c], b);
  }
  return out;
}
export function shuffle(V) {
  const all = V.grid.flat();
  for (let k = 0; k < 50; k++) {
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(V.rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) V.grid[r][c] = all[r * SIZE + c];
    if (!findGroups(V.grid).length && movesOf(V.grid).length) return true;
  }
  // A stuck board gets fresh coins.
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) V.grid[r][c] = { id: V.nextId++, t: (r + c) % 3 === 0 ? 1 : 0 };
  return false;
}

// One round of merging, then falling. `origin` is the cell the player moved into, so the merged piece lands there.
function resolveOnce(V, origin) {
  const groups = findGroups(V.grid);
  if (!groups.length) return null;
  const step = { groups: [], falls: [], spawns: [], turns: 0, points: 0 };
  const gone = new Set();
  for (const g of groups) {
    const inG = origin && g.cells.find(([r, c]) => r === origin[0] && c === origin[1]);
    const mid = inG || g.cells.slice().sort((a, b) => b[0] - a[0] || a[1] - b[1])[Math.floor(g.cells.length / 2)];
    // Each cell's piece id goes with it, so the screen removes exactly these pieces (Eric, 27 Dec: a T of five
    // showed four gone, and a new coin then landed on top of the one left behind).
    const out = { t: g.t, n: g.cells.length, cells: g.cells, ids: g.cells.map(([r, c]) => V.grid[r][c].id), at: mid, turns: 0 };
    if (g.power >= 4) out.turns += 1; // a match of four or five: one more turn (one a move at most, below)
    if (g.t === HOURGLASS) { out.turns += 2; for (const [r, c] of g.cells) gone.add(r * SIZE + c); }
    else if (g.t === MAX) { out.cashed = TIERS[MAX].value * g.cells.length; V.bonus += out.cashed; for (const [r, c] of g.cells) gone.add(r * SIZE + c); }
    else {
      // Three make one of the next kind; a line of five or more skips a kind.
      const nt = Math.min(MAX, g.t + 1 + (g.power >= 5 ? 1 : 0));
      const keep = V.grid[mid[0]][mid[1]];
      keep.t = nt; out.newT = nt; out.id = keep.id;
      for (const [r, c] of g.cells) if (r !== mid[0] || c !== mid[1]) gone.add(r * SIZE + c);
      V.merges++; V.meter = Math.min(METER, V.meter + 1 + Math.floor(g.t / 2)); V.best = Math.max(V.best, nt);
      if (nt === MAX || (nt === MAX - 1 && V.rand() < CHEST_KEY)) { V.keys++; out.key = true; }
    }
    step.turns += out.turns;
    step.groups.push(out);
  }
  for (const k of gone) V.grid[Math.floor(k / SIZE)][k % SIZE] = null;
  // Fall, then fill from the top.
  for (let c = 0; c < SIZE; c++) {
    let w = SIZE - 1;
    for (let r = SIZE - 1; r >= 0; r--) { const p = V.grid[r][c]; if (!p) continue; if (w !== r) { V.grid[w][c] = p; V.grid[r][c] = null; step.falls.push({ id: p.id, from: [r, c], to: [w, c] }); } w--; }
    for (let r = w, k = 1; r >= 0; r--, k++) { const p = { id: V.nextId++, t: spawnKind(V.rand) }; V.grid[r][c] = p; step.spawns.push({ id: p.id, t: p.t, r, c, from: -k }); }
  }
  return step;
}
function settle(V, origin) {
  const steps = [];
  // The player's own match of four or five earns one turn (not what falls after it); hourglasses always pay.
  let four = 0, glass = 0;
  for (let k = 0; k < 40; k++) {
    const s = resolveOnce(V, k === 0 ? origin : null); if (!s) break;
    for (const g of s.groups) { if (g.t === HOURGLASS) glass += 2; else if (g.turns && k === 0) four = 1; }
    steps.push(s);
  }
  V.left += four + glass; V.gained += four + glass;
  let shuffled = false;
  if (!movesOf(V.grid).length) { shuffle(V); shuffled = true; }
  return { steps, shuffled, turns: four + glass };
}

// A swap. Returns what happened, for the screen, or null if it makes no line.
export function move(V, a, b) {
  if (V.over || V.left <= 0) return null;
  if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return null;
  const g = V.grid, t = g[a[0]][a[1]]; g[a[0]][a[1]] = g[b[0]][b[1]]; g[b[0]][b[1]] = t;
  if (!findGroups(g).length) { g[b[0]][b[1]] = g[a[0]][a[1]]; g[a[0]][a[1]] = t; return null; }
  V.left--;
  const r = settle(V, b);
  if (V.left <= 0) V.over = true;
  return r;
}
// Light Fingers: The Fox lifts one piece a kind, when the meter is full. It costs no turn.
export function lightFingers(V, r, c) {
  const p = V.grid[r] && V.grid[r][c];
  if (V.over || V.meter < METER || !p || p.t === HOURGLASS || p.t >= MAX - 1) return null; // a chest is lifted by merging only
  p.t++; V.meter = 0; V.best = Math.max(V.best, p.t);
  const s = settle(V, [r, c]);
  return { lifted: { id: p.id, t: p.t }, ...s };
}
// The count at the end: every piece on the board by kind, its points, and what was cashed in on the way.
export function tally(V) {
  const counts = Array(TIERS.length).fill(0);
  for (const row of V.grid) for (const p of row) if (p.t !== HOURGLASS) counts[p.t]++;
  const points = counts.reduce((a, n, t) => a + n * TIERS[t].value, 0) + V.bonus;
  return { counts, points, bonus: V.bonus, crowns: crownsFor(points), keyChance: keyChance(counts), found: V.keys || 0 };
}

// A simple player for tests and tuning: the move that merges the highest kinds.
export function botMove(V) {
  let best = null, bs = -1;
  for (const [a, b] of movesOf(V.grid)) {
    const g = V.grid, t = g[a[0]][a[1]]; g[a[0]][a[1]] = g[b[0]][b[1]]; g[b[0]][b[1]] = t;
    const s = findGroups(g).reduce((x, q) => x + (q.t === HOURGLASS ? 30 : Math.pow(3, q.t)) * q.cells.length + (q.longest >= 4 ? 20 : 0), 0) + V.rand() * 0.5;
    g[b[0]][b[1]] = g[a[0]][a[1]]; g[a[0]][a[1]] = t;
    if (s > bs) { bs = s; best = [a, b]; }
  }
  return best;
}
