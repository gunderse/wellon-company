// The Company of the Oak: the board itself. Pure rules, no drawing, so tests and bots can run it.
// An 8x8 grid of gems. A swap that makes a line of three or more clears it; gems above fall and new
// ones drop in from each column's queue. The first gem of every queue is the "next row" that both
// sides can see. Everything is driven by one seeded random stream, so a board can be replayed.

export const SIZE = 8;
// Gem kinds. Names are drafts (see the plan). The five colors fill mana; Blade strikes; Crown is coin.
export const EMBER = 0, OAK = 1, TIDE = 2, LANTERN = 3, SHADE = 4, BLADE = 5, CROWN = 6, WITHER = 7;
export const KINDS = ['ember', 'oak', 'tide', 'lantern', 'shade', 'blade', 'crown', 'wither'];
export const KIND_NAMES = ['Ember', 'Oak', 'Tide', 'Lantern', 'Shade', 'Blade', 'Crown', 'Wither'];
// Wither tiles are laid by foes. They never match, can't be moved, and clear when a match is made beside them.
const still = (t) => t === UNKNOWN || t === WITHER;
export const COLOURS = [EMBER, OAK, TIDE, LANTERN, SHADE];
// A gem that no one has seen yet, used only when the computer looks ahead. It never matches.
export const UNKNOWN = -1;
const WEIGHTS = [1, 1, 1, 1, 1, 0.95, 0.6];
const WSUM = WEIGHTS.reduce((a, b) => a + b, 0);

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.state = () => a;
  next.setState = (s) => { a = s >>> 0; };
  return next;
}

function rollKind(r) {
  let x = r() * WSUM;
  for (let k = 0; k < WEIGHTS.length; k++) { x -= WEIGHTS[k]; if (x < 0) return k; }
  return CROWN;
}

export function newBoard(seed) {
  const b = { seed, rand: rng(seed), nextId: 1, grid: [], queue: [] };
  for (let c = 0; c < SIZE; c++) b.queue.push([]);
  fillFresh(b);
  return b;
}

const gem = (b, t, spark = false) => ({ id: b.nextId++, t, spark });

// Fill the whole grid with no ready-made lines and at least one move.
function fillFresh(b) {
  for (let tries = 0; tries < 200; tries++) {
    b.grid = [];
    for (let r = 0; r < SIZE; r++) {
      const row = [];
      for (let c = 0; c < SIZE; c++) {
        let t;
        do t = rollKind(b.rand);
        while ((c >= 2 && row[c - 1].t === t && row[c - 2].t === t) || (r >= 2 && b.grid[r - 1][c].t === t && b.grid[r - 2][c].t === t));
        row.push(gem(b, t));
      }
      b.grid.push(row);
    }
    if (hasMove(b.grid)) break;
  }
  for (let c = 0; c < SIZE; c++) if (!b.queue[c].length) b.queue[c].push(rollKind(b.rand));
}

// The gem kind about to fall into column c (the "next row").
export const peek = (b, c) => b.queue[c][0];
// A fresh row of kinds, as the board would deal them (for Eryss's Read the Stars).
export const dealRow = (rand) => Array.from({ length: SIZE }, () => rollKind(rand));
export const nextRow = (b) => b.queue.map((q) => q[0]);
function draw(b, c) {
  const t = b.queue[c].shift();
  b.queue[c].push(rollKind(b.rand));
  return t;
}

export const inside = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;
export const adjacent = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

// Every group of matched gems: runs of three or more of one kind, joined where they cross or touch
// (an L or T shape is one group). Gems of kind UNKNOWN never match.
export function findGroups(grid) {
  const runs = [];
  for (let r = 0; r < SIZE; r++) {
    let c = 0;
    while (c < SIZE) {
      const t = grid[r][c] ? grid[r][c].t : null;
      let e = c + 1;
      while (e < SIZE && grid[r][e] && grid[r][e].t === t) e++;
      if (t !== null && !still(t) && e - c >= 3) runs.push({ t, dir: 'h', cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) });
      c = e;
    }
  }
  for (let c = 0; c < SIZE; c++) {
    let r = 0;
    while (r < SIZE) {
      const t = grid[r][c] ? grid[r][c].t : null;
      let e = r + 1;
      while (e < SIZE && grid[e][c] && grid[e][c].t === t) e++;
      if (t !== null && !still(t) && e - r >= 3) runs.push({ t, dir: 'v', cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) });
      r = e;
    }
  }
  // Join runs of the same kind that share a cell.
  const parent = runs.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const owner = new Map();
  runs.forEach((run, i) => run.cells.forEach(([r, c]) => {
    const k = r * SIZE + c;
    if (owner.has(k) && runs[owner.get(k)].t === run.t) parent[find(i)] = find(owner.get(k));
    else owner.set(k, i);
  }));
  const groups = new Map();
  runs.forEach((run, i) => {
    const g = find(i);
    if (!groups.has(g)) groups.set(g, { t: run.t, keys: new Set(), longest: 0, h: false, v: false, runs: [] });
    const G = groups.get(g);
    run.cells.forEach(([r, c]) => G.keys.add(r * SIZE + c));
    G.longest = Math.max(G.longest, run.cells.length);
    G[run.dir] = true;
    G.runs.push(run);
  });
  return [...groups.values()].map((G) => ({
    t: G.t,
    cells: [...G.keys].map((k) => [Math.floor(k / SIZE), k % SIZE]),
    longest: G.longest,
    bent: G.h && G.v,
    size: G.keys.size,
    // An L or T of five or more counts as a line of five: a Spark, a heavy blow, another turn (Eric, 27 Dec).
    power: G.h && G.v && G.keys.size >= 5 ? Math.max(G.longest, 5) : G.longest,
    runs: G.runs,
  }));
}

// A group earns another turn when it has a line of four or more, or is an L or T.
export const earnsTurn = (g) => g.power >= 4 || g.bent;

export function swapCells(grid, a, b) {
  const t = grid[a[0]][a[1]];
  grid[a[0]][a[1]] = grid[b[0]][b[1]];
  grid[b[0]][b[1]] = t;
}

// Does swapping a and b make a line? Checked locally around the two cells.
export function swapMatches(grid, a, b) {
  if (!inside(...a) || !inside(...b) || !adjacent(a, b)) return false;
  if (grid[a[0]][a[1]].t === WITHER || grid[b[0]][b[1]].t === WITHER) return false;
  swapCells(grid, a, b);
  const ok = lineAt(grid, a[0], a[1]) || lineAt(grid, b[0], b[1]);
  swapCells(grid, a, b);
  return ok;
}
function lineAt(grid, r, c) {
  const g = grid[r][c];
  if (!g || still(g.t)) return false;
  const t = g.t;
  const same = (rr, cc) => inside(rr, cc) && grid[rr][cc] && grid[rr][cc].t === t;
  let h = 1; for (let k = c - 1; same(r, k); k--) h++; for (let k = c + 1; same(r, k); k++) h++;
  if (h >= 3) return true;
  let v = 1; for (let k = r - 1; same(k, c); k--) v++; for (let k = r + 1; same(k, c); k++) v++;
  return v >= 3;
}

export function allMoves(grid) {
  const moves = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if (c + 1 < SIZE && swapMatches(grid, [r, c], [r, c + 1])) moves.push([[r, c], [r, c + 1]]);
    if (r + 1 < SIZE && swapMatches(grid, [r, c], [r + 1, c])) moves.push([[r, c], [r + 1, c]]);
  }
  return moves;
}
export const hasMove = (grid) => {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if (c + 1 < SIZE && swapMatches(grid, [r, c], [r, c + 1])) return true;
    if (r + 1 < SIZE && swapMatches(grid, [r, c], [r + 1, c])) return true;
  }
  return false;
};

// One round of clearing, falling and refilling. Returns null when nothing matched.
// `at` is the cell the player moved into, where a Spark is left after a line of five.
// `refill(c)` gives the kind of each new gem; by default the column's queue.
export function step(b, at = null, refill = null) {
  const grid = b.grid;
  const groups = findGroups(grid);
  if (!groups.length) return null;
  const clear = new Map(); // key -> gem
  const made = []; // Sparks left behind
  let extra = false;
  for (const g of groups) {
    if (earnsTurn(g)) extra = true;
    for (const [r, c] of g.cells) clear.set(r * SIZE + c, grid[r][c]);
    if (g.power >= 5) {
      // The Spark sits where the player moved, or in the middle of the long line, or where an L or T bends.
      let spot = null;
      if (at) spot = g.cells.find(([r, c]) => at.some(([ar, ac]) => ar === r && ac === c)) || null;
      if (!spot) {
        const run = g.runs.find((x) => x.cells.length >= 5);
        if (run) spot = run.cells[Math.floor(run.cells.length / 2)];
        else { const seen = new Map(); for (const x of g.runs) for (const [r, c] of x.cells) { const k = r * SIZE + c; seen.set(k, (seen.get(k) || 0) + 1); } const k = [...seen].find(([, n]) => n > 1); spot = k ? [Math.floor(k[0] / SIZE), k[0] % SIZE] : g.cells[0]; }
      }
      made.push({ r: spot[0], c: spot[1], t: g.t });
    }
  }
  // Wither beside any matched gem crumbles with it. Stone (a golem's rockfall) takes two: the first match
  // beside it cracks it, the second breaks it. A Spark's burst breaks it at once.
  const cracked = [], hit = new Set();
  for (const g of groups) for (const [r, c] of g.cells) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const rr = r + dr, cc = c + dc, k = rr * SIZE + cc;
    if (!inside(rr, cc) || !grid[rr][cc] || grid[rr][cc].t !== WITHER || hit.has(k)) continue;
    hit.add(k);
    const t = grid[rr][cc];
    if (t.stone > 1) { t.stone--; cracked.push({ r: rr, c: cc, id: t.id }); } else clear.set(k, t);
  }
  // A Spark that is cleared bursts its whole row and column; a burst can set off other Sparks.
  const blasts = [];
  const madeKey = new Set(made.map((m) => m.r * SIZE + m.c));
  let todo = [...clear.entries()].filter(([, g]) => g && g.spark).map(([k]) => k);
  const burst = new Set();
  while (todo.length) {
    const k = todo.pop();
    if (burst.has(k)) continue;
    burst.add(k);
    const r = Math.floor(k / SIZE), c = k % SIZE;
    blasts.push({ r, c });
    for (let i = 0; i < SIZE; i++) for (const kk of [r * SIZE + i, i * SIZE + c]) {
      if (madeKey.has(kk) || !grid[Math.floor(kk / SIZE)][kk % SIZE]) continue;
      const g = grid[Math.floor(kk / SIZE)][kk % SIZE];
      if (!clear.has(kk)) clear.set(kk, g);
      if (g.spark && !burst.has(kk)) todo.push(kk);
    }
  }
  const counts = [0, 0, 0, 0, 0, 0, 0, 0];
  const cleared = [];
  for (const [k, g] of clear) {
    if (madeKey.has(k)) continue;
    const r = Math.floor(k / SIZE), c = k % SIZE;
    if (g.t !== UNKNOWN) counts[g.t]++;
    cleared.push({ r, c, t: g.t, id: g.id, spark: g.spark, lock: !!g.lock });
    grid[r][c] = null;
  }
  const sparks = [];
  for (const m of made) {
    const old = grid[m.r][m.c];
    if (old && old.t !== UNKNOWN && old.t !== WITHER) counts[old.t]++;
    if (old) cleared.push({ r: m.r, c: m.c, t: old.t, id: old.id, spark: old.spark, lock: !!old.lock, keep: true });
    const s = gem(b, m.t, true);
    grid[m.r][m.c] = s;
    sparks.push({ r: m.r, c: m.c, t: m.t, id: s.id });
  }
  // Blade groups strike; how hard depends on the longest line in each.
  const strikes = groups.filter((g) => g.t === BLADE).map((g) => ({ size: g.size, longest: g.power }));
  // Blades caught in a burst but not in a line still graze.
  const inLines = new Set(groups.flatMap((g) => g.cells.map(([r, c]) => r * SIZE + c)));
  const grazes = cleared.filter((x) => x.t === BLADE && !x.keep && !inLines.has(x.r * SIZE + x.c)).length;
  const { falls, spawns } = gravity(b, refill);
  const locks = cleared.filter((x) => x.lock).length;
  return { groups, cleared, sparks, blasts, counts, strikes, grazes, extra, falls, spawns, locks, cracked };
}

function gravity(b, refill) {
  const grid = b.grid, falls = [], spawns = [];
  for (let c = 0; c < SIZE; c++) {
    let write = SIZE - 1;
    for (let r = SIZE - 1; r >= 0; r--) {
      const g = grid[r][c];
      if (!g) continue;
      if (write !== r) { grid[write][c] = g; grid[r][c] = null; falls.push({ id: g.id, c, from: r, to: write }); }
      write--;
    }
    let n = 0;
    for (let r = write; r >= 0; r--) {
      const t = refill ? refill(c, n) : draw(b, c);
      const g = gem(b, t);
      grid[r][c] = g;
      spawns.push({ id: g.id, c, from: -1 - n, to: r, t });
      n++;
    }
  }
  return { falls, spawns };
}

// Shuffle the gems already on the board until there is a move and no ready-made line.
// No moves left: shake the gems up. Wither tiles stay where they are; only the gems around them move.
// If no order of those gems gives a move, they are dealt again as new gems; only if even that fails
// (a board almost all Wither) is the whole board laid fresh.
export function reshuffle(b) {
  const cells = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (b.grid[r][c].t !== WITHER) cells.push([r, c]);
  const all = cells.map(([r, c]) => b.grid[r][c]);
  const ok = () => !findGroups(b.grid).length && hasMove(b.grid);
  for (let tries = 0; tries < 500; tries++) {
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(b.rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    cells.forEach(([r, c], i) => (b.grid[r][c] = all[i]));
    if (ok()) return true;
  }
  for (let tries = 0; tries < 300; tries++) {
    for (const [r, c] of cells) {
      let t;
      do t = rollKind(b.rand);
      while ((c >= 2 && b.grid[r][c - 1].t === t && b.grid[r][c - 2].t === t) || (r >= 2 && b.grid[r - 1][c].t === t && b.grid[r - 2][c].t === t));
      b.grid[r][c] = gem(b, t);
    }
    if (ok()) return true;
  }
  fillFresh(b);
  return false;
}

// A copy of the board for looking ahead: the real gems, the visible next row, and UNKNOWN beyond.
export function lookahead(b) {
  const nb = { seed: 0, rand: rng(1), nextId: b.nextId, grid: b.grid.map((row) => row.map((g) => (g ? { ...g } : null))), queue: b.queue.map((q) => [q[0]]) };
  const refill = (c, n) => (n === 0 && nb.queue[c].length ? nb.queue[c].shift() : UNKNOWN);
  return { nb, refill };
}

export function snapshot(b) {
  return { seed: b.seed, state: b.rand.state(), nextId: b.nextId, grid: b.grid.map((row) => row.map((g) => [g.t, g.spark ? 1 : 0, g.id])), queue: b.queue.map((q) => [...q]) };
}
export function restore(s) {
  const b = { seed: s.seed, rand: rng(1), nextId: s.nextId, grid: s.grid.map((row) => row.map(([t, sp, id]) => ({ t, spark: !!sp, id }))), queue: s.queue.map((q) => [...q]) };
  b.rand.setState(s.state);
  return b;
}

// Take gems off the board (an ability), then let the rest fall and refill. Same shape as a step's fall.
export function removeCells(b, cells) {
  const removed = [];
  for (const [r, c] of cells) { const g = b.grid[r][c]; if (g) { removed.push({ r, c, t: g.t, id: g.id }); b.grid[r][c] = null; } }
  return { removed, ...gravity(b, null) };
}
// Stone isn't Wither: it doesn't spread or choke the mana.
export const witherCount = (grid) => grid.flat().filter((g) => g && g.t === WITHER && !g.stone).length;
// The Wither creeps: each gray tile turns one touching gem gray. Returns the cells that changed.
export function spreadWither(b, rand = b.rand, limit = 99) {
  const grid = b.grid, from = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (grid[r][c].t === WITHER && !grid[r][c].stone) from.push([r, c]);
  const changed = [];
  for (const [r, c] of from) {
    if (changed.length >= limit) break;
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dr, dc]) => [r + dr, c + dc]).filter(([rr, cc]) => inside(rr, cc) && grid[rr][cc].t !== WITHER && !grid[rr][cc].spark && !grid[rr][cc].lock);
    if (!opts.length) continue;
    const [rr, cc] = opts[Math.floor(rand() * opts.length)];
    grid[rr][cc].t = WITHER;
    changed.push({ r: rr, c: cc, id: grid[rr][cc].id });
  }
  return changed;
}
// A golem's rockfall: n Stone tiles down one column, chosen at random among the columns with room.
export function layStone(b, n, rand = Math.random) {
  const free = (r, c) => { const g = b.grid[r][c]; return g.t !== WITHER && !g.spark && !g.lock; };
  const cols = [];
  for (let c = 0; c < SIZE; c++) { const rows = []; for (let r = 0; r < SIZE; r++) if (free(r, c)) rows.push(r); if (rows.length >= n) cols.push({ c, rows }); }
  if (!cols.length) return [];
  const { c, rows } = cols[Math.floor(rand() * cols.length)];
  const out = [];
  for (let i = 0; i < n && rows.length; i++) {
    const r = rows.splice(Math.floor(rand() * rows.length), 1)[0];
    const g = b.grid[r][c]; g.t = WITHER; g.stone = 2;
    out.push({ r, c, id: g.id, stone: true });
  }
  return out;
}
// Put a lock on n ordinary gems, chosen at random (a heist's strongbox locks).
export function layLocks(b, n, rand = b.rand) {
  const opts = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) { const g = b.grid[r][c]; if (g.t !== WITHER && !g.spark && !g.lock) opts.push([r, c]); }
  const out = [];
  for (let i = 0; i < n && opts.length; i++) { const [r, c] = opts.splice(Math.floor(rand() * opts.length), 1)[0]; b.grid[r][c].lock = true; out.push({ r, c, id: b.grid[r][c].id }); }
  return out;
}
// Lay n Wither tiles on ordinary gems, chosen at random.
// Vile's Column Sword: Wither down one column, from the top (chapter 9, the plan's draft).
export function layColumn(b, n, rand = Math.random) {
  const c = Math.floor(rand() * SIZE), out = [];
  for (let r = 0; r < SIZE && out.length < n; r++) { const g = b.grid[r][c]; if (g.t === WITHER || g.spark || g.lock) continue; g.t = WITHER; out.push({ r, c, id: g.id }); }
  return out;
}
export function layWither(b, n, rand = b.rand) {
  const opts = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) { const g = b.grid[r][c]; if (g.t !== WITHER && !g.spark && !g.lock) opts.push([r, c]); }
  const changed = [];
  for (let i = 0; i < n && opts.length; i++) {
    const [r, c] = opts.splice(Math.floor(rand() * opts.length), 1)[0];
    b.grid[r][c].t = WITHER;
    changed.push({ r, c, id: b.grid[r][c].id });
  }
  return changed;
}
// Turn up to n Wither tiles (not stone) back into gems, in place: Sorsha's planting and Maren's cure. Each
// becomes `prefer` where that makes no line of three, else another color that makes none, so nothing clears
// by itself. Returns the tiles turned, for the screen.
export function bloomWither(b, n, rand = b.rand, prefer = null) {
  const cells = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) { const g = b.grid[r][c]; if (g.t === WITHER && !g.stone) cells.push([r, c]); }
  const out = [];
  const t = (r, c) => (r >= 0 && r < SIZE && c >= 0 && c < SIZE ? b.grid[r][c].t : -1);
  const lines = (r, c, k) => (t(r, c - 1) === k && t(r, c - 2) === k) || (t(r, c + 1) === k && t(r, c + 2) === k) || (t(r, c - 1) === k && t(r, c + 1) === k)
    || (t(r - 1, c) === k && t(r - 2, c) === k) || (t(r + 1, c) === k && t(r + 2, c) === k) || (t(r - 1, c) === k && t(r + 1, c) === k);
  while (out.length < n && cells.length) {
    const [r, c] = cells.splice(Math.floor(rand() * cells.length), 1)[0];
    const kinds = [...COLOURS].sort(() => rand() - 0.5);
    if (prefer !== null) kinds.unshift(prefer);
    const k = kinds.find((x) => !lines(r, c, x));
    if (k === undefined) continue;
    b.grid[r][c].t = k;
    out.push({ r, c, id: b.grid[r][c].id, t: k });
  }
  return out;
}
