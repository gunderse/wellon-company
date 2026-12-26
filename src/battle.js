// The Company of the Oak: a battle's rules, apart from drawing. Milestone 2: a party of four heroes
// against up to three foes. Every name, number and line here is Claude's draft for Eric to change.
import { SIZE, EMBER, OAK, TIDE, LANTERN, SHADE, BLADE, CROWN, WITHER, COLOURS, newBoard, step, allMoves, swapCells, swapMatches, reshuffle, hasMove, lookahead, rng, removeCells, spreadWither, layWither, layLocks, layStone, layColumn, bloomWither, witherCount, dealRow, nextRow } from './board.js';

export const VERSION = '0.19.0';
export const MANA_MAX = 16;
// Once a third of the board is grey, every colour match gives half the mana.
export const CHOKE = Math.ceil((SIZE * SIZE) / 3);

// ---------- the heroes ----------
// Stats are plain labels (the RPG plan's rule). Erwin is much the strongest (Eric's rule from Defend the Realm).
export const HEROES = {
  erwin: { id: 'erwin', role: 'Blacksmith of Dove\u2019s Landing', name: 'Erwin Teluron', short: 'Erwin', pic: 'art/pt-erwin.webp', life: 110, attack: 9, armor: 2, colours: [EMBER, OAK],
    abilities: [
      { id: 'emberstrike', name: 'Ember Strike', cost: 10, target: 'foe', icon: 'art/ab-emberstrike.webp', text: 'Strike your target for twice Erwin\u2019s Attack, and every Blade on the board turns to Ember.' },
      { id: 'hammerfall', name: 'Hammerfall', cost: 11, learn: true, icon: 'art/fx-fireburst.webp', text: 'The hammer comes down on the whole line: every foe takes one and a half times Erwin\u2019s Attack, less its Armor.' },
      { id: 'holdline', name: 'Hold the Line', cost: 12, icon: 'art/ab-holdline.webp', text: 'For three foe turns, Erwin takes every blow meant for the company, with 3 more Armor.' },
    ] },
  gideon: { id: 'gideon', role: 'The last of the forestmen', name: 'Gideon Castell', short: 'Gideon', pic: 'art/pt-gideon.webp', life: 80, attack: 7, armor: 1, colours: [OAK, LANTERN],
    abilities: [
      { id: 'longbow', name: 'Longbow Shot', cost: 8, target: 'foe', icon: 'art/ab-longbow.webp', text: 'An arrow at any foe, not only the front one: two and a half times Gideon\u2019s Attack, and Armor doesn\u2019t stop it.' },
      { id: 'cover', name: 'Forest Cover', cost: 6, quick: true, icon: 'art/ab-cover.webp', text: 'For two foe turns no foe can strike Gideon. Your turn goes on.' },
      { id: 'volley', name: 'Volley', cost: 9, learn: true, icon: 'art/fx-arrow.webp', text: 'Three arrows at once, each at a foe of its own: Gideon\u2019s Attack each, and Armor doesn\u2019t stop them.' },
    ] },
  pike: { id: 'pike', role: 'Forger, of the ship the Wren', name: 'Pike Daggert', short: 'Pike', pic: 'art/pt-pike.webp', life: 70, attack: 5, armor: 0, colours: [EMBER, TIDE],
    abilities: [
      { id: 'orders', name: 'Forged Orders', cost: 12, target: 'gem', icon: 'art/ab-orders.webp', text: 'Tap a gem: every gem of that colour becomes a Blade.' },
      { id: 'fineprint', name: 'Fine Print', cost: 6, quick: true, target: 'foe', icon: 'art/ab-fineprint.webp', text: 'Your target\u2019s next move comes two turns later. Your turn goes on.' },
      { id: 'coin', name: 'Counterfeit Coin', cost: 7, learn: true, icon: 'art/gem-crown.webp', text: 'Five gems on the board become Crowns. Crowns that line up pay out, and four in a line earns an extra turn.' },
    ] },
  fox: { id: 'fox', role: 'Nobleman by day, thief by night', name: 'The Fox', short: 'The Fox', pic: 'art/pt-fox.webp', life: 75, attack: 6, armor: 0, colours: [SHADE, LANTERN],
    abilities: [
      { id: 'fingers', name: 'Light Fingers', cost: 8, target: 'foe', icon: 'art/ab-fingers.webp', text: 'Lift a purse: your target\u2019s next move comes a turn later, you take 12 Crowns, and it takes The Fox\u2019s Attack in harm.' },
      { id: 'lock', name: 'Pick the Lock', cost: 6, quick: true, icon: 'art/ab-lock.webp', text: 'Clears up to six Wither tiles, or stone. Your turn goes on.' },
      { id: 'smoke', name: 'Smoke and Mirrors', cost: 8, quick: true, learn: true, icon: 'art/fx-puff.webp', text: 'Every foe\u2019s next move comes a turn later. Your turn goes on.' },
    ] },
};
// Chapter 5's bard. The plan's draft: his song gives the taken back their memories and takes his own,
// and he doesn't understand the cost (canon, Eric). The player sees it on a Memory meter; he never speaks of it.
HEROES.simonus = { id: 'simonus', role: 'A bard with no past he remembers', name: 'Simonus', short: 'Simonus', pic: 'art/pt-simonus.webp', life: 72, attack: 5, armor: 0, colours: [OAK, TIDE],
  abilities: [
    { id: 'song', name: 'The Song That Remembers', cost: 14, target: 'foe', memory: true, icon: 'art/ab-song.webp', text: 'Heals every hero for 16. Your target, if it\u2019s one of the taken at half Life or less (a quarter, for a captain), remembers who it was and is freed.' },
    { id: 'tune', name: 'Campfire Tune', cost: 7, quick: true, icon: 'art/ab-tune.webp', text: 'For the next three foe turns, every hero is healed for 5 after the foes move. Your turn goes on.' },
    { id: 'verse', name: 'Rousing Verse', cost: 9, learn: true, icon: 'art/fx-sparks.webp', text: 'A marching verse: every other hero gains 4 mana.' },
  ] };
// Chapter 7's warden (canon: Eryss, twelfth warden of Greyveil, reads the stars; free to travel, Eric).
HEROES.eryss = { id: 'eryss', role: 'Twelfth Warden of Greyveil', name: 'Eryss', short: 'Eryss', pic: 'art/pt-eryss.webp', life: 68, attack: 5, armor: 0, colours: [LANTERN, SHADE],
  abilities: [
    { id: 'stars', name: 'Read the Stars', cost: 6, quick: true, target: 'stars', icon: 'art/ab-stars.webp', text: 'See another row beside the one about to fall, and choose which of the two falls next. Your turn goes on.' },
    { id: 'ward', name: 'The Ward', cost: 10, icon: 'art/ab-ward.webp', text: 'For the next foe turn, every blow on the company is turned aside.' },
    { id: 'starfall', name: 'Starfall', cost: 11, target: 'foe', learn: true, icon: 'art/fx-wardring.webp', text: 'A star comes down on your target: twice Eryss\u2019s Attack, Armor doesn\u2019t stop it, and a cloak it strikes is torn.' },
  ] };
// What the Song costs Simonus each time, out of MEMORY_MAX. It doesn't come back.
export const MEMORY_MAX = 100, SONG_MEMORY = 3;
export const PARTY = ['erwin', 'gideon', 'pike', 'fox'];
// How fast the Wither creeps when a battle doesn't say: one tile every second foe turn.
export const WITHER_PACE = { spread: Number(globalThis.process?.env?.W_SPREAD ?? 1), every: Number(globalThis.process?.env?.W_EVERY ?? 2) };

// ---------- the foes ----------
// Each foe shows its next move and how many foe turns until it lands. A foe whose colour the foes
// match on their turn brings its move one turn nearer.
export const FOES = {
  farmhand: { id: 'farmhand', name: 'Processed farmhand', short: 'Farmhand', pic: 'art/pt-processed.webp', life: 55, attack: 6, armor: 0, colour: OAK, processed: true,
    move: { id: 'grasp', name: 'Grasp', every: 3, text: 'grabs the front hero', k: 1.6 } },
  skirmisher: { id: 'skirmisher', name: 'Auger skirmisher', short: 'Skirmisher', pic: 'art/pt-auger.webp', life: 55, attack: 8, armor: 0, colour: SHADE,
    move: { id: 'dive', name: 'Dive', every: 3, text: 'dives at the hero at the back', k: 1.5, back: true } },
  seer: { id: 'seer', name: 'Auger seer', short: 'Seer', pic: 'art/pt-auger.webp', life: 45, attack: 5, armor: 0, colour: LANTERN,
    move: { id: 'ash', name: 'Ashen Cry', every: 3, text: 'lays three Wither tiles', lay: Number(globalThis.process?.env?.W_LAY ?? 3) } },
  golem: { id: 'golem', name: 'Stone golem', short: 'Golem', pic: 'art/pt-golem.webp', life: 85, attack: 7, armor: 2, colour: TIDE,
    move: { id: 'fist', name: 'Stone Fist', every: 4, text: 'crushes the front hero', k: 2.8, heavy: true } },
  // Chapter 1's boss. Its moves take turns, so what it shows changes after each one lands.
  greatauger: { id: 'greatauger', name: 'The Great Auger', short: 'Great Auger', pic: 'art/pt-greatauger.webp', life: 190, attack: 8, armor: 1, colour: SHADE, boss: true,
    moves: [
      { id: 'talon', name: 'Talon Sweep', every: 3, text: 'rakes the front hero', k: 2.4, heavy: true },
      { id: 'ashstorm', name: 'Ash Storm', every: 3, text: 'lays six Wither tiles', lay: 6 },
    ] },
};
FOES.greatauger.move = FOES.greatauger.moves[0];
// Chapter 2's boss, chapter 4's guards and watchmen, and Lord Breck. All drafts.
Object.assign(FOES, {
  warcaller: { id: 'warcaller', name: 'The Auger Warcaller', short: 'Warcaller', pic: 'art/pt-warcaller.webp', life: 340, attack: 10, armor: 1, colour: SHADE, boss: true,
    moves: [
      { id: 'divestorm', name: 'Dive Storm', every: 3, text: 'dives at the hero at the back', k: 2.2, back: true, heavy: true },
      { id: 'ashstorm', name: 'Ash Storm', every: 3, text: 'lays five Wither tiles', lay: 5 },
    ] },
  guard: { id: 'guard', name: 'Lord Breck\u2019s guard', short: 'Guard', pic: 'art/pt-guard.webp', life: 60, attack: 6, armor: 1, colour: LANTERN,
    move: { id: 'alarm', name: 'Sound the alarm', every: 9, text: 'sounds the alarm and ends the heist', alarm: true } },
  watchman: { id: 'watchman', name: 'Lord Breck\u2019s watchman', short: 'Watchman', pic: 'art/pt-watchman.webp', life: 60, attack: 7, armor: 1, colour: LANTERN,
    move: { id: 'cudgel', name: 'Cudgel', every: 3, text: 'clubs the front hero', k: 1.8 } },
  breck: { id: 'breck', name: 'Lord Breck', short: 'Lord Breck', pic: 'art/pt-breck.webp', life: 120, attack: 7, armor: 2, colour: LANTERN, boss: true,
    moves: [
      { id: 'pocket', name: 'Light Purse', every: 3, text: 'takes 15 of your Crowns and clubs the front hero', k: 1.4, steal: 15 },
      { id: 'slip', name: 'Slip Away', every: 6, text: 'slips toward the window; three times, and he is gone', escape: 3 },
    ] },
});
FOES.warcaller.move = FOES.warcaller.moves[0];
// Saltmere's dockhands are Processed folk too: a farmhand's habits, a sailor's face.
FOES.dockhand = { ...FOES.farmhand, id: 'dockhand', name: 'Processed dockhand', short: 'Dockhand', pic: 'art/pt-dockhand.webp', colour: TIDE };
FOES.breck.move = FOES.breck.moves[0];
// Chapter 5's boss: the one who leads the taken up the Holdfast's hill. Processed himself, so he can be freed.
FOES.captain = { id: 'captain', name: 'The captain of the taken', short: 'Captain', pic: 'art/pt-captain.webp', life: 195, attack: 8, armor: 1, colour: OAK, boss: true, processed: true,
  moves: [
    { id: 'muster', name: 'Muster', every: 5, text: 'calls another of the taken to the line', call: 'farmhand' },
    { id: 'cleave', name: 'Cleave', every: 3, text: 'cuts at the front hero', k: 1.8, heavy: true },
  ] };
FOES.captain.move = FOES.captain.moves[0];
// Chapter 6, Ashenmoor: the golems there drop stone down the mine shafts (and the board's columns). Drafts.
Object.assign(FOES, {
  rockgolem: { id: 'rockgolem', name: 'Ashenmoor golem', short: 'Golem', pic: 'art/pt-golem.webp', life: 95, attack: 7, armor: 3, colour: TIDE,
    moves: [
      { id: 'rockfall', name: 'Rockfall', every: 4, text: 'drops three stones down one column', stone: 3 },
      { id: 'fist', name: 'Stone Fist', every: 4, text: 'crushes the front hero', k: 2.6, heavy: true },
    ] },
  oldstone: { id: 'oldstone', name: 'The Old Stone of the Deep Seam', short: 'Old Stone', pic: 'art/pt-oldstone.webp', life: 280, attack: 9, armor: 3, colour: TIDE, boss: true,
    moves: [
      { id: 'rockfall', name: 'Rockfall', every: 3, text: 'drops four stones down one column', stone: 4 },
      { id: 'quake', name: 'Quake', every: 3, text: 'shakes the whole company', k: 1.15, all: true },
      { id: 'fist', name: 'Stone Fist', every: 3, text: 'crushes the front hero', k: 2.4, heavy: true },
    ] },
});
FOES.rockgolem.move = FOES.rockgolem.moves[0];
// Chapter 7's boss: an old Auger seer who leads the siege of Greyveil. A draft.
FOES.siegeseer = { id: 'siegeseer', name: 'The Auger Siege-Seer', short: 'Siege-Seer', pic: 'art/pt-siegeseer.webp', life: 280, attack: 10, armor: 1, colour: LANTERN, boss: true,
  moves: [
    { id: 'ashstorm', name: 'Ash Storm', every: 3, text: 'lays five Wither tiles', lay: 5 },
    { id: 'greytide', name: 'Grey Tide', every: 4, text: 'makes the Wither spread three times at once', spreadNow: 3 },
    { id: 'talon', name: 'Talon Sweep', every: 3, text: 'rakes the front hero', k: 2.6, heavy: true },
  ] };
FOES.siegeseer.move = FOES.siegeseer.moves[0];
// Chapter 8, the Narrows: Andanna's garrison [Novel, Bible]. The soldiers are Processed, so they can be freed;
// Andanna is Dreid's officer and is not. Everything they do on the board is a draft.
Object.assign(FOES, {
  hound: { id: 'hound', name: 'Wither hound', short: 'Hound', pic: 'art/pt-hound.webp', life: 48, attack: 7, armor: 0, colour: SHADE,
    move: { id: 'snap', name: 'Snap', every: 3, text: 'snaps at the hero at the back', k: 1.3, back: true } },
  ironclad: { id: 'ironclad', name: 'Garrison ironclad', short: 'Ironclad', pic: 'art/pt-ironclad.webp', life: 65, attack: 7, armor: 3, colour: OAK, processed: true,
    move: { id: 'bash', name: 'Shield Bash', every: 3, text: 'bashes the front hero', k: 1.8, heavy: true } },
  mender: { id: 'mender', name: 'Garrison mender', short: 'Mender', pic: 'art/pt-mender.webp', life: 50, attack: 4, armor: 0, colour: TIDE, processed: true,
    move: { id: 'mend', name: 'Mend', every: 3, text: 'mends every foe for 10 Life', heal: 10 } },
  andanna: { id: 'andanna', name: 'Andanna, officer of the Narrows', short: 'Andanna', pic: 'art/pt-andanna.webp', life: 175, attack: 9, armor: 2, colour: SHADE, boss: true,
    moves: [
      { id: 'garrison', name: 'Loose the Hounds', every: 3, text: 'looses a hound', call: 'hound' },
      { id: 'command', name: 'Command', every: 3, text: 'hurries the other foes', rally: true },
      { id: 'narrows', name: 'Blade of the Narrows', every: 3, text: 'cuts the front hero', k: 2.1, heavy: true },
    ] },
});
FOES.andanna.move = FOES.andanna.moves[0];
// Dreid's portrait is the golden-robed mage of the novel, Eric's pick (25 Dec).
// Chapter 9, the Wither front [Novel, Bible: Dreid and Vile; the plan: Dreid's cloak turns Blades, Tide cracks
// Vile's hydrium]. Vile is driven off, not killed (Eric, 25 Dec). How they fight is the plan's draft.
Object.assign(FOES, {
  dreid: { id: 'dreid', name: 'Dreid', short: 'Dreid', pic: 'art/pt-dreid.webp', life: 170, attack: 10, armor: 1, colour: LANTERN, boss: true, veil: true,
    moves: [
      { id: 'goldfire', name: 'Golden Fire', every: 3, text: 'burns every hero', k: 1.25, all: true },
      { id: 'bloom', name: 'Wither Bloom', every: 3, text: 'lays five Wither tiles', lay: 5 },
      { id: 'summon', name: 'Call the Taken', every: 3, text: 'calls one of the taken to the line', call: 'farmhand', callMax: 2 },
    ] },
  vile: { id: 'vile', name: 'Vile', short: 'Vile', pic: 'art/pt-vile.webp', life: 400, attack: 12, armor: 8, colour: TIDE, boss: true, hydrium: true, drivenOff: true,
    moves: [
      { id: 'column', name: 'Column Sword', every: 3, text: 'brings the great sword down on the front hero and a column of the board', k: 2.2, heavy: true, column: 6 },
      { id: 'tread', name: 'Tread', every: 3, text: 'shakes every hero off their feet', k: 0.95, all: true },
      { id: 'hydrium', name: 'Hydrium Plates', every: 3, text: 'mends two points of its armor', mendArmor: 2 },
    ] },
});
FOES.dreid.move = FOES.dreid.moves[0]; FOES.vile.move = FOES.vile.moves[0];
// Vile's armor of hydrium: every three Tide gems matched cracks a point of it. Dreid's cloak turns every
// Blade until six Lantern gems are matched, which tears it for two foe turns.
export const CRACK_PER = 3, TEAR_AT = 5, TORN_FOR = 3;
FOES.oldstone.move = FOES.oldstone.moves[0];

// Guests fight beside the company for a battle, acting on their own. Alance is a raven who grows to the size
// of a horse for one crushing blow [Bible]; at full size he cannot speak, so he says nothing here.
export const GUESTS = {
  alance: { id: 'alance', name: 'Alance', pic: 'art/pt-alance.webp', every: 5, harm: 24, move: 'Full Size', text: 'grows from raven to horse size and comes down on the front foe, whatever its Armor' },
  // Ouldeon in the finale: White Sun, the spell from the novel, frees every one of the taken [Novel]; with none
  // standing, its light mends the company (the plan's draft).
  // Galley Laas, first mate of the Wren [Bible]; she hooks a foe off its stride (the plan's draft). Stand-in
  // picture: her quill keepsake, until her portrait is painted.
  galley: { id: 'galley', name: 'Galley', pic: 'art/pt-galley.webp', every: 4, harm: 14, delay: 1, move: 'Boarding Hook', text: 'hooks the front foe for 14 and drags its move a turn later' },
  // Keeper Gerren, who poured The Fox his tea [Bible]: A Pot of Tea mends the company (the plan's draft).
  gerren: { id: 'gerren', name: 'Keeper Gerren', pic: 'art/pt-gerren.webp', every: 5, mend: 14, mendOnly: true, move: 'A Pot of Tea', text: 'pours for everyone: every hero is mended for 14' },
  // From the Tales [Tales; Eric 25 Dec: "yes include sorsha and others"]. Their moves are the plan's drafts.
  // Sorsha, the healer princess of House Sorren who plants an acorn in the Wither: Larchbloom mends every hero
  // and turns Wither tiles back to Oak.
  sorsha: { id: 'sorsha', name: 'Sorsha', pic: 'art/pt-sorsha.webp', every: 5, mend: 10, bloom: 3, prefer: 1, move: 'Larchbloom', text: 'mends every hero for 10 and plants three Wither tiles back into Oak gems' },
  // Maren, the herbalist who walks into the poisoned lands and reads symptoms, not stories: her cure turns
  // Wither tiles back into gems.
  maren: { id: 'maren', name: 'Maren', pic: 'art/pt-maren.webp', every: 4, bloom: 5, move: 'Read the Symptoms', text: 'cures five Wither tiles, turning them back into gems' },
  // Hadley, the stable hand, and Tempest, the warhorse that chose him: a charge through the line to the foe
  // at the back.
  hadley: { id: 'hadley', name: 'Hadley and Tempest', short: 'Tempest', pic: 'art/pt-hadley.webp', every: 5, harm: 20, back: true, move: 'Tempest\u2019s Charge', text: 'charges through the line and strikes the foe at the back for 20, whatever its Armor' },
  // Dael, the wandering bard who plays Lira's instrument, which carries memory: every hero gains mana.
  dael: { id: 'dael', name: 'Dael', pic: 'art/pt-dael.webp', every: 6, mana: 3, move: 'Lira\u2019s Instrument', text: 'plays, and every hero gains 3 mana' },
  ouldeon: { id: 'ouldeon', name: 'Ouldeon', pic: 'art/pt-ouldeon.webp', every: 7, frees: true, mend: 12, move: 'White Sun', text: 'frees every one of the taken who stands, or, with none, mends every hero for 12' },
};
export const FIGHTS = [
  { id: 'doves', name: 'The edge of Dove\u2019s Landing', foes: ['farmhand', 'farmhand'], intro: 'Two of the village\u2019s own, taken by the Wither, black-eyed and slow.' },
  { id: 'augers', name: 'Augers on the road', foes: ['skirmisher', 'seer'], intro: 'Bird-headed and quick. The seer\u2019s cry leaves grey ash wherever it lands.' },
  { id: 'three', name: 'Three at once', foes: ['skirmisher', 'farmhand', 'seer'], intro: 'They come together this time.' },
  { id: 'golem', name: 'The stone guard', foes: ['golem', 'seer'], intro: 'Nine feet of rock that walks, and an Auger behind it greying the ground.' },
];

// `fight` is an index into FIGHTS or a battle from the campaign. `stats(id)` gives a hero's stats with
// gear on (the campaign's heroStats); without it, heroes fight bare.
// `memory` is Simonus's Memory from the camp; `militia` how many freed folk came along (+1 Armor each).
// `grit` is how many times the company has lost this battle without winning it: each one takes 5% off the
// foes' Life, up to 15% (Eric, 25 Dec: a lost battle should still give a little progress).
export function newBattle({ seed = 1, fight = 0, party = PARTY, level = 'steady', stats = null, memory = MEMORY_MAX, militia = 0, grit = 0 } = {}) {
  const F = typeof fight === 'number' ? FIGHTS[fight] : fight;
  const hp = ({ gentle: 0.85, steady: 1, hard: 1.2 }[level] || 1) * (F.hp || 1) * (1 - 0.05 * Math.min(3, grit));
  const heroes = party.map((id) => {
    const H = HEROES[id], st = stats ? stats(id) : {};
    const life = st.life ?? H.life;
    // A level's Swift pick makes one ability cheaper (the camp's heroStats says which).
    // Each hero brings two abilities: the first two, or, once a third is learned, the two chosen at the camp.
    const kit = st.kit && st.kit.length === 2 ? H.abilities.filter((a) => st.kit.includes(a.id)) : H.abilities.filter((a) => !a.learn);
    const less = F.twist === 'swift' ? 2 : 0;
    const abilities = kit.map((a) => { const d = (st.costs && st.costs[a.id]) || 0; return d || less ? { ...a, cost: Math.max(4, a.cost + d - less) } : a; });
    return { ...H, abilities, life, max: life, attack: st.attack ?? H.attack, armor: (st.armor ?? H.armor) + militia, magic: st.magic ?? 0,
      mana: Math.min(MANA_MAX, st.mana || 0), ward: st.ward || 0, guard: 0, cover: 0 };
  });
  // A keepsake can put every foe's first move off a turn (the garrison's seal).
  const delay = Math.max(0, ...party.map((id) => (stats ? stats(id).delay || 0 : 0)));
  const foes = (F.foes || []).map((id, i) => {
    const d = FOES[id], life = Math.round(d.life * hp);
    // Moves start staggered so they don't all land on the same turn.
    // A heist's alarm comes later on Gentle and after each loss there, sooner on Hard (balance pass, 25 Dec).
    const late = d.move.alarm ? Math.max(0, ({ gentle: 4, steady: 2, hard: 0 }[level] ?? 2) + Math.min(3, grit) + (F.alarmLate || 0)) : 0;
    // A Trial's Restless foes twist: every move a turn sooner.
    const soon = F.twist === 'haste' ? 1 : 0;
    return { ...d, key: id + i, max: life, life, move: d.move, step: 0, left: Math.max(1, d.move.every + i + delay + late - soon), sped: false, slips: 0 };
  });
  const wither = { spread: F.spread ?? WITHER_PACE.spread, every: F.spreadEvery ?? WITHER_PACE.every, grow: F.grow || 0 };
  // A Trial's Thick grey twist: the Wither creeps every foe turn, and a tile more each time.
  if (F.twist === 'creep') { wither.every = 1; wither.spread = (wither.spread || 1) + 1; }
  const board = newBoard(seed), setup = rng(seed ^ 0x51ed);
  if (F.startWither) layWither(board, F.startWither, setup);
  if (F.heist) layLocks(board, F.heist.locks, setup);
  if (!hasMove(board.grid)) reshuffle(board);
  // A forgery has no foes: a list of gems to match before the moves run out.
  // A forgery gives more moves on Gentle and after each loss there, fewer on Hard (balance pass, 25 Dec).
  const goal = F.goal ? { need: { ...F.goal.need }, got: Object.fromEntries(Object.keys(F.goal.need).map((k) => [k, 0])), left: F.goal.moves + ({ gentle: 3, steady: 0, hard: -2 }[level] || 0) + Math.min(3, grit) } : null;
  if (goal && goal.need[WITHER] && F.startWither) goal.need[WITHER] = F.startWither;
  const heist = F.heist ? { locks: F.heist.locks, got: 0 } : null;
  bladeK = F.twist === 'double' ? 1.5 : 1;
  // The Crown charm: Crowns matched on the board count half again, for the whole company.
  const crownK = party.some((id) => stats && stats(id).crowns) ? 1.5 : 1;
  return { crownK, seed, level, fight, battle: F, type: F.type || 'fight', goal, heist, lostWhy: null, wither, foeTurns: 0, board, heroes, foes, target: 0, turn: 'hero', crowns: 0, over: null, turns: 0, ai: rng(seed ^ 0x9e3779b9), log: { casts: {}, harm: {} },
    memory, sung: 0, freed: 0, freedKeys: [], militia, tune: 0, called: 0,
    guest: F.guest && GUESTS[F.guest] ? { ...GUESTS[F.guest], left: GUESTS[F.guest].every } : null };
}

export const alive = (s) => s.life > 0;
export const front = (list) => list.find(alive) || null;
export function targetFoe(B) { const t = B.foes[B.target]; return t && alive(t) ? t : front(B.foes); }
// Who a foe's blow lands on: a hero holding the line takes it; heroes in cover are passed over.
export function struckHero(B, back = false) {
  const guard = B.heroes.find((h) => alive(h) && h.guard > 0);
  if (guard) return guard;
  const list = B.heroes.filter((h) => alive(h) && h.cover <= 0);
  const pool = list.length ? list : B.heroes.filter(alive);
  return back ? pool[pool.length - 1] : pool[0];
}
export const armorOf = (h) => h.armor + (h.guard > 0 ? 3 : 0);
export const choked = (B) => witherCount(B.board.grid) >= CHOKE;

let bladeK = 1; // a Trial's Sharp blades twist, set for the battle being played
export function strikeHarm(attack, s) {
  const base = attack * bladeK * (1 + 0.5 * (s.size - 3));
  return Math.round(s.longest >= 5 ? base * 2 : base);
}
export const grazeHarm = (attack) => Math.max(1, Math.round(attack * 0.25));

function hurt(B, who, n, why) {
  const before = who.life;
  who.life = Math.max(0, who.life - n);
  if (why) B.log.harm[why] = (B.log.harm[why] || 0) + (before - who.life);
  if (who.key && who.life <= 0 && before > 0 && who.processed && singer(B)) free(B, who);
  return before - who.life;
}
// With Simonus standing, one of the taken who is beaten is freed, not felled (the plan's draft).
export const singer = (B) => B.heroes.some((h) => h.id === 'simonus' && h.life > 0);
function free(B, f) { f.life = 0; if (!f.freed) { f.freed = true; B.freed++; B.freedKeys.push(f.key); } }
// How low one of the taken must be before the Song frees it.
export const freeAt = (f) => Math.floor(f.max * (f.boss ? 0.25 : 0.5));
const heal = (B, n) => B.heroes.filter(alive).map((h) => { const was = h.life; h.life = Math.min(h.max, h.life + n); return { hero: h.id, heal: h.life - was }; }).filter((x) => x.heal > 0);

// A blow on a hero. A carried keepsake can turn the first one aside.
function harmHero(B, h, n, heavy = false) {
  if (B.wardTurns > 0) return { hero: h.id, harm: 0, warded: true };
  if (h.ward > 0) { h.ward--; return { hero: h.id, harm: 0, warded: true }; }
  return { hero: h.id, harm: hurt(B, h, n), heavy };
}
// Abilities strike harder with Magic: a tenth more for each point.
export const magicK = (h) => 1 + 0.1 * (h.magic || 0);

// Apply one round's results for whoever's turn it is. Returns what happened, for the screen.
export function applyStep(B, st) {
  bladeK = B.battle && B.battle.twist === 'double' ? 1.5 : 1;
  const out = { mana: [], hits: [], coin: 0, sped: [] };
  if (B.turn === 'hero') {
    const half = choked(B);
    // Each gem's mana goes to the emptiest hero who uses that colour, so no one hero takes it all.
    for (const k of COLOURS) {
      let n = half ? Math.floor(st.counts[k] / 2) : st.counts[k];
      const got = {};
      while (n > 0) {
        const takers = B.heroes.filter((h) => alive(h) && h.colours.includes(k) && h.mana < MANA_MAX);
        if (!takers.length) break;
        const h = takers.reduce((a, b) => (b.mana < a.mana ? b : a));
        h.mana++; n--; got[h.id] = (got[h.id] || 0) + 1;
      }
      for (const [hero, add] of Object.entries(got)) out.mana.push({ hero, k, n: add });
    }
    for (const f of B.foes) {
      if (!alive(f)) continue;
      if (f.hydrium && st.counts[TIDE]) {
        f.crack = (f.crack || 0) + st.counts[TIDE];
        while (f.crack >= CRACK_PER && f.armor > 0) { f.armor--; f.crack -= CRACK_PER; out.cracked = { foe: f.key, armor: f.armor }; }
        if (f.armor <= 0) f.crack = 0;
      }
      if (f.veil && !f.torn && st.counts[LANTERN]) {
        f.tear = (f.tear || 0) + st.counts[LANTERN];
        if (f.tear >= TEAR_AT) { f.torn = TORN_FOR; f.tear = 0; out.torn = f.key; }
      }
    }
    const me = front(B.heroes), them = front(B.foes);
    if (me && them && them.veil && !them.torn && (st.strikes.length || st.grazes)) out.hits.push({ foe: them.key, harm: 0, veiled: true });
    else if (me && them) {
      // Through a torn cloak the Blades bite deeper: half as much again.
      const open = them.veil && them.torn ? 1.5 : 1;
      for (const s of st.strikes) out.hits.push({ foe: them.key, harm: hurt(B, them, Math.max(1, Math.round(strikeHarm(me.attack, s) * open) - them.armor), 'blade'), heavy: s.longest >= 5 || open > 1 });
      if (st.grazes) out.hits.push({ foe: them.key, harm: hurt(B, them, Math.max(1, st.grazes * grazeHarm(me.attack) - them.armor), 'blade'), graze: true });
    }
    out.coin = Math.round(st.counts[CROWN] * (B.crownK || 1));
    B.crowns += out.coin;
    out.half = half;
    if (B.goal) for (const k of Object.keys(B.goal.need)) B.goal.got[k] = Math.min(B.goal.need[k], B.goal.got[k] + st.counts[k]);
  } else {
    const me = front(B.foes);
    if (me) {
      for (const s of st.strikes) { const h = struckHero(B); if (h) out.hits.push(harmHero(B, h, Math.max(1, strikeHarm(me.attack, s) - armorOf(h)), s.longest >= 5)); }
      if (st.grazes) { const h = struckHero(B); if (h) out.hits.push({ ...harmHero(B, h, Math.max(1, st.grazes * grazeHarm(me.attack) - armorOf(h))), graze: true }); }
    }
    // A foe whose colour was matched brings its move nearer, once a turn.
    // (Locks the foes' matches clear still count: The Fox is quick.)
    // An alarm or an escape keeps its own time: matching that foe's colour doesn't hurry it.
    for (const f of B.foes) if (alive(f) && !f.sped && !f.move.alarm && !f.move.escape && st.counts[f.colour] >= 3) { f.sped = true; out.sped.push(f.key); }
  }
  if (B.heist) B.heist.got = Math.min(B.heist.locks, B.heist.got + (st.locks || 0));
  checkOver(B);
  return out;
}

export function checkOver(B) {
  if (B.over) return B.over;
  if (!B.heroes.some(alive)) { B.over = 'lost'; return B.over; }
  if (B.goal) { if (Object.keys(B.goal.need).every((k) => B.goal.got[k] >= B.goal.need[k])) B.over = 'won'; }
  else if (B.heist) { if (B.heist.got >= B.heist.locks) B.over = 'won'; }
  else if (!B.foes.some(alive)) B.over = 'won';
  return B.over;
}

// ---------- abilities ----------
// Eryss's Read the Stars: deal the other row to choose from (the screen shows both, then casts).
export function starsDeal(B) { B.starsAlt = dealRow(B.ai); return { now: nextRow(B.board), alt: B.starsAlt }; }
export const canCast = (B, h, a) => B.turn === 'hero' && !B.over && alive(h) && h.mana >= a.cost && (a.target !== 'foe' || B.foes.some(alive)) && (!a.memory || B.memory >= SONG_MEMORY);

// Cast a hero's ability. `arg` is a foe index or, for Forged Orders, the gem kind tapped.
// Returns what changed, for the screen, or null if it can't be cast. `settle` says the board needs to fall.
export function cast(B, heroId, abilityId, arg = null) {
  const h = B.heroes.find((x) => x.id === heroId);
  const a = h && h.abilities.find((x) => x.id === abilityId);
  if (!h || !a || !canCast(B, h, a)) return null;
  if (a.target === 'gem' && (arg === null || arg === WITHER || arg === BLADE)) return null;
  const foeArg = a.target === 'foe' ? (typeof arg === 'number' && B.foes[arg] && alive(B.foes[arg]) ? B.foes[arg] : targetFoe(B)) : null;
  h.mana -= a.cost;
  B.log.casts[a.id] = (B.log.casts[a.id] || 0) + 1;
  const fx = { hero: h.id, ability: a.id, quick: !!a.quick, hits: [], turned: [], removed: null, delayed: [], coin: 0, status: null, heals: [], freed: [] };
  const grid = B.board.grid;
  switch (a.id) {
    case 'emberstrike': {
      fx.hits.push({ foe: foeArg.key, harm: hurt(B, foeArg, Math.max(1, Math.round(h.attack * 2 * magicK(h)) - foeArg.armor), a.id), heavy: true });
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (grid[r][c].t === BLADE) { grid[r][c].t = EMBER; fx.turned.push({ r, c, id: grid[r][c].id, t: EMBER }); }
      fx.settle = true;
      break;
    }
    case 'holdline': h.guard = 3; fx.status = 'guard'; break;
    case 'longbow': fx.hits.push({ foe: foeArg.key, harm: hurt(B, foeArg, Math.round(h.attack * 2.5 * magicK(h)), a.id), heavy: true }); break;
    case 'cover': h.cover = 2; fx.status = 'cover'; break;
    case 'orders': {
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (grid[r][c].t === arg) { grid[r][c].t = BLADE; fx.turned.push({ r, c, id: grid[r][c].id, t: BLADE }); }
      fx.settle = true;
      break;
    }
    case 'fineprint': foeArg.left += 2; fx.delayed.push({ foe: foeArg.key, by: 2 }); break;
    case 'fingers': {
      foeArg.left += 1; fx.delayed.push({ foe: foeArg.key, by: 1 });
      fx.coin = 12; B.crowns += 12;
      fx.hits.push({ foe: foeArg.key, harm: hurt(B, foeArg, Math.max(1, Math.round(h.attack * magicK(h)) - foeArg.armor), a.id) });
      break;
    }
    case 'song': {
      B.memory = Math.max(0, B.memory - SONG_MEMORY); B.sung++;
      fx.heals = heal(B, Math.round(16 * magicK(h)));
      if (foeArg.processed && foeArg.life <= freeAt(foeArg)) { free(B, foeArg); fx.freed.push(foeArg.key); }
      break;
    }
    case 'tune': B.tune = 3; fx.status = 'tune'; break;
    case 'stars': {
      // `arg` is 'alt' to let the other row fall, anything else keeps the row as it was.
      if (arg === 'alt' && B.starsAlt) { B.board.queue.forEach((q, c) => { q[0] = B.starsAlt[c]; }); fx.status = 'stars'; }
      B.starsAlt = null;
      break;
    }
    case 'ward': B.wardTurns = 1; fx.status = 'ward'; break;
    case 'hammerfall': for (const f of B.foes.filter(alive)) fx.hits.push({ foe: f.key, harm: hurt(B, f, Math.max(1, Math.round(h.attack * 1.5 * magicK(h)) - f.armor), a.id), heavy: true }); break;
    case 'volley': for (let i = 0; i < 3; i++) { const live = B.foes.filter(alive); if (!live.length) break; const f = live[Math.floor(B.ai() * live.length)]; fx.hits.push({ foe: f.key, harm: hurt(B, f, Math.round(h.attack * magicK(h)), a.id) }); } break;
    case 'coin': {
      const cells = []; for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) { const g = grid[r][c]; if (g.t < BLADE && !g.lock) cells.push([r, c]); }
      for (let i = 0; i < 5 && cells.length; i++) { const [r, c] = cells.splice(Math.floor(B.ai() * cells.length), 1)[0]; grid[r][c].t = CROWN; fx.turned.push({ r, c, id: grid[r][c].id, t: CROWN }); }
      fx.settle = true;
      break;
    }
    case 'smoke': for (const f of B.foes.filter(alive)) { f.left += 1; fx.delayed.push({ foe: f.key, by: 1 }); } break;
    case 'verse': for (const o of B.heroes) if (o !== h && alive(o) && o.mana < MANA_MAX) { const n = Math.min(4, MANA_MAX - o.mana); o.mana += n; (fx.mana = fx.mana || []).push({ hero: o.id, n }); } break;
    case 'starfall': {
      fx.hits.push({ foe: foeArg.key, harm: hurt(B, foeArg, Math.round(h.attack * 2 * magicK(h)), a.id), heavy: true });
      if (foeArg.veil && alive(foeArg)) { foeArg.torn = TORN_FOR; foeArg.tear = 0; fx.torn = foeArg.key; }
      break;
    }
    case 'lock': {
      const cells = [];
      for (let r = 0; r < SIZE && cells.length < 6; r++) for (let c = 0; c < SIZE && cells.length < 6; c++) if (grid[r][c].t === WITHER) cells.push([r, c]);
      fx.removed = removeCells(B.board, cells);
      fx.settle = true;
      break;
    }
  }
  checkOver(B);
  return fx;
}

// What a foe's Blades would do now: three in a line, on the hero they would strike. Only the foe in front
// strikes with Blades, but every foe's card shows its number (Eric, 25 Dec: foes show their attack's harm).
export function foeBlade(B, f, n = 3) {
  bladeK = B.battle && B.battle.twist === 'double' ? 1.5 : 1;
  const h = struckHero(B);
  if (!h) return 0;
  return Math.max(1, strikeHarm(f.attack, { size: n, longest: n }) - armorOf(h));
}
// What an ability would do now, worked out from the hero's stats and the foe's Armor (Eric, 25 Dec: show the
// real amounts). `f` is the foe it would be aimed at; without one, the front foe.
export function abilityNow(B, h, a, f = null) {
  const foe = f || front(B.foes), mk = magicK(h);
  switch (a.id) {
    case 'emberstrike': return foe ? { harm: Math.max(1, Math.round(h.attack * 2 * mk) - foe.armor) } : {};
    case 'longbow': return { harm: Math.round(h.attack * 2.5 * mk) };
    case 'fingers': return foe ? { harm: Math.max(1, Math.round(h.attack * mk) - foe.armor), coin: 12, delay: 1 } : {};
    case 'fineprint': return { delay: 2 };
    case 'song': return { heal: Math.round(16 * mk), frees: !!(foe && foe.processed && foe.life <= freeAt(foe)) };
    case 'tune': return { heal: 5, turns: 3 };
    case 'holdline': return { armor: h.armor + 3, turns: 3 };
    case 'cover': return { turns: 2 };
    case 'hammerfall': return foe ? { harm: Math.max(1, Math.round(h.attack * 1.5 * mk) - foe.armor) } : {};
    case 'volley': return { harm: Math.round(h.attack * mk), arrows: 3 };
    case 'starfall': return { harm: Math.round(h.attack * 2 * mk) };
    case 'smoke': return { delay: 1 };
    case 'verse': return { mana: 4 };
    case 'lock': { let n = 0; for (const row of B.board.grid) for (const c of row) if (c.t === WITHER) n++; return { clears: Math.min(6, n) }; }
    default: return {};
  }
}

// What a foe's next move will do if it landed now, for the foe's card.
export function forecast(B, f) {
  const m = f.move;
  const then = f.moves ? ` Then: ${f.moves[(f.step + 1) % f.moves.length].name}.` : '';
  if (m.alarm) return { text: 'Sounds the alarm, and the heist is over.', harm: 0 };
  if (m.escape) return { text: `Slips toward the window (${f.slips} of ${m.escape})${f.slips >= m.escape - 1 ? ', and this time he gets away' : ''}.${then}`, harm: 0 };
  if (m.stone) return { text: `Drops ${['', 'one', 'two', 'three', 'four', 'five'][m.stone] || m.stone} stones down one column. Stone can\u2019t move: a match beside it cracks it, a second breaks it.${then}`, harm: 0 };
  if (m.all) { const hs = B.heroes.filter(alive); const ns = hs.map((h) => (B.wardTurns > 0 || h.ward > 0 ? 0 : Math.max(1, Math.round(f.attack * m.k) - armorOf(h)))); const each = hs.map((h, i) => `${h.short} ${ns[i]}`); return { text: `Strikes every hero: ${each.join(', ')}.${then}`, harm: Math.max(0, ...ns), all: true }; }
  if (m.heal) return { text: `Mends every foe for ${m.heal} Life.${then}`, harm: 0 };
  if (m.rally) return { text: `Brings every other foe\u2019s move a turn nearer.${then}`, harm: 0 };
  if (m.spreadNow) return { text: `The Wither spreads ${m.spreadNow} times at once.${then}`, harm: 0 };
  if (m.call) return { text: `Calls ${FOES[m.call].processed ? 'another of the taken' : 'another ' + FOES[m.call].short.toLowerCase()} to the line, while fewer than ${m.callMax === 2 ? "two" : "three"} stand.${then}`, harm: 0 };
  if (m.mendArmor) return { text: `Mends ${m.mendArmor} points of its armor, back up to ${FOES[f.id].armor} at most (now ${f.armor}).${then}`, harm: 0 };
  if (m.lay) return { text: `Lays ${['', 'one', 'two', 'three', 'four', 'five', 'six'][m.lay] || m.lay} Wither tiles on the board.${then}`, harm: 0 };
  const h = struckHero(B, !!m.back);
  if (!h) return { text: m.text + '.' + then, harm: 0 };
  const harm = Math.max(1, Math.round(f.attack * m.k) - armorOf(h));
  const who = m.back ? 'the hero at the back' : 'the front hero';
  if (m.steal) return { text: `Takes up to ${m.steal} of this battle\u2019s Crowns and strikes ${who}, now ${h.short}, for ${harm} harm.${then}`, harm, hero: h.id };
  const ward = B.wardTurns > 0 ? ' The Ward will turn it aside.' : h.ward > 0 ? ` ${h.short}\u2019s keepsake will turn it aside.` : '';
  return { text: `Strikes ${who}, now ${h.short}, for ${harm} harm${m.column ? `, and brings the Wither down a column of the board` : ''}.${ward}${then}`, harm: B.wardTurns > 0 || h.ward > 0 ? 0 : harm, hero: h.id };
}

// ---------- the foes' turn, after their swap ----------
// Each foe's move counts down; one whose colour was matched counts down twice. Then the Wither spreads.
export function foesAct(B) {
  const acts = [];
  for (const f of B.foes) {
    if (!alive(f) || B.over) { f.sped = false; continue; }
    if (f.torn > 0) f.torn--;
    f.left -= f.sped ? 2 : 1;
    f.sped = false;
    if (f.left > 0) continue;
    const m = f.move;
    const act = { foe: f.key, move: m.id, name: m.name, hits: [], laid: [] };
    // A move on every hero (Quake, Golden Fire, Tread) lands once on each, the front hero too, not twice
    // (it used to land twice on the front hero; their strength went up a little to make up the rest).
    if (m.k && !m.all) { const h = struckHero(B, !!m.back); if (h) act.hits.push(harmHero(B, h, Math.max(1, Math.round(f.attack * m.k) - armorOf(h)), m.heavy)); }
    if (m.lay) act.laid = layWither(B.board, m.lay, B.ai);
    if (m.stone) act.laid = layStone(B.board, m.stone, B.ai);
    if (m.spreadNow) act.laid = spreadWither(B.board, B.ai, m.spreadNow);
    if (m.column) act.laid = layColumn(B.board, m.column, B.ai);
    if (m.mendArmor) { const was = f.armor; f.armor = Math.min(FOES[f.id].armor, f.armor + m.mendArmor); act.armored = f.armor - was; }
    if (m.heal) { act.mended = []; for (const o of B.foes) if (alive(o) && o.life < o.max) { const was = o.life; o.life = Math.min(o.max, o.life + m.heal); act.mended.push({ foe: o.key, n: o.life - was }); } }
    if (m.rally) { act.rallied = []; for (const o of B.foes) if (o !== f && alive(o) && o.left > 1) { o.left--; act.rallied.push(o.key); } }
    if (m.all) for (const h of B.heroes.filter(alive)) act.hits.push(harmHero(B, h, Math.max(1, Math.round(f.attack * m.k) - armorOf(h))));
    if (m.steal) { act.stole = Math.min(B.crowns, m.steal); B.crowns -= act.stole; }
    if (m.alarm) { act.alarm = true; B.over = 'lost'; B.lostWhy = 'alarm'; }
    if (m.call && B.foes.filter(alive).length < (m.callMax || 3)) {
      // The newly called are weaker than the first wave, and slower to act.
      const d = FOES[m.call], life = Math.round(d.life * 0.75 * ({ gentle: 0.85, steady: 1, hard: 1.2 }[B.level] || 1) * (B.battle.hp || 1));
      B.called++;
      const nf = { ...d, key: m.call + 'c' + B.called, max: life, life, move: d.move, step: 0, left: d.move.every + 1, sped: false, slips: 0 };
      // The newcomer takes a fallen foe's place, so the line never grows past three cards.
      const gone = B.foes.findIndex((o) => o.life <= 0 && !o.freed);
      if (gone >= 0) B.foes[gone] = nf; else B.foes.push(nf);
      act.called = nf.key;
    }
    if (m.escape) { f.slips++; act.slip = f.slips; if (f.slips >= m.escape) { B.over = 'lost'; B.lostWhy = 'escaped'; } }
    // A foe with more than one move goes on to the next, and shows it.
    if (f.moves) { f.step = (f.step + 1) % f.moves.length; f.move = f.moves[f.step]; }
    f.left = Math.max(1, f.move.every - (B.battle.twist === 'haste' ? 1 : 0));
    acts.push(act);
    checkOver(B);
  }
  // The Wither creeps on a battle's own pace: so many tiles, every so many foe turns. Early battles
  // creep slowly, later ones faster (tuned with bot runs, 24 Dec, after Eric found it too strong).
  B.foeTurns = (B.foeTurns || 0) + 1;
  const w = B.wither;
  // A siege's Wither grows: one more tile every `grow` foe turns.
  const n = w.spread + (w.grow ? Math.floor(B.foeTurns / w.grow) : 0);
  const spread = B.over || !w.spread || B.foeTurns % w.every ? [] : spreadWither(B.board, B.ai, n);
  for (const h of B.heroes) { if (h.guard > 0) h.guard--; if (h.cover > 0) h.cover--; }
  if (B.wardTurns > 0) B.wardTurns--;
  // A guest acts once a round, on their own count.
  let guestAct = null;
  if (B.guest && !B.over) {
    B.guest.left--;
    let f = front(B.foes);
    if (B.guest.left <= 0 && f && B.guest.frees) {
      const taken = B.foes.filter((o) => alive(o) && o.processed);
      for (const o of taken) free(B, o);
      guestAct = { guest: B.guest.id, freed: taken.map((o) => o.key), healed: taken.length ? [] : heal(B, B.guest.mend) };
      B.guest.left = B.guest.every; checkOver(B);
    } else if (B.guest.left <= 0 && f && B.guest.mendOnly) {
      guestAct = { guest: B.guest.id, freed: [], healed: heal(B, B.guest.mend) }; B.guest.left = B.guest.every;
    } else if (B.guest.left <= 0 && f && B.guest.bloom) {
      guestAct = { guest: B.guest.id, freed: [], healed: B.guest.mend ? heal(B, B.guest.mend) : [], bloomed: bloomWither(B.board, B.guest.bloom, B.ai, B.guest.prefer ?? null) };
      B.guest.left = B.guest.every;
    } else if (B.guest.left <= 0 && f && B.guest.mana) {
      const gave = [];
      for (const h of B.heroes) if (alive(h) && h.mana < MANA_MAX) { const n = Math.min(B.guest.mana, MANA_MAX - h.mana); h.mana += n; gave.push({ hero: h.id, n }); }
      guestAct = { guest: B.guest.id, freed: [], healed: [], mana: gave };
      B.guest.left = B.guest.every;
    } else if (B.guest.left <= 0 && f) {
      const t = B.guest.back ? B.foes.filter(alive).pop() : f;
      guestAct = { guest: B.guest.id, foe: t.key, harm: hurt(B, t, B.guest.harm, 'guest') };
      f = t;
      if (B.guest.delay && alive(f)) f.left += B.guest.delay;
      B.guest.left = B.guest.every; checkOver(B);
    }
  }
  // Simonus's Campfire Tune: a little mending after each foe turn, three times.
  let healed = [];
  if (B.tune > 0 && !B.over) { B.tune--; healed = heal(B, Math.round(5 * magicK(B.heroes.find((x) => x.id === 'simonus') || {}))); }
  // The spread can leave no move: shake the board here, and say so, so the screen can show it.
  const shuffled = !B.over && !hasMove(B.board.grid);
  if (shuffled) reshuffle(B.board);
  return { acts, spread, shuffled, healed, guestAct };
}

// ---------- choosing a move ----------
// The computer looks only at what the player can also see: the board and the next row.
export function scoreMove(B, mv, who = B.turn) {
  const { nb, refill } = lookahead(B.board);
  swapCells(nb.grid, mv[0], mv[1]);
  const meA = who === 'hero' ? (front(B.heroes) || {}).attack || 1 : (front(B.foes) || {}).attack || 1;
  const them = who === 'hero' ? front(B.foes) : struckHero(B);
  const tArmor = them ? (who === 'hero' ? them.armor : armorOf(them)) : 0;
  let score = 0, extra = false, harm = 0, first = true;
  for (let guard = 0; guard < 30; guard++) {
    const st = step(nb, first ? mv : null, refill);
    if (!st) break;
    first = false;
    if (st.extra) extra = true;
    for (const s of st.strikes) harm += Math.max(1, strikeHarm(meA, s) - tArmor);
    if (st.grazes) harm += st.grazes * grazeHarm(meA);
    if (who === 'hero') {
      for (const k of COLOURS) {
        const room = B.heroes.filter((h) => alive(h) && h.colours.includes(k)).reduce((n, h) => n + MANA_MAX - h.mana, 0);
        score += Math.min(st.counts[k], room) * 0.7;
      }
      score += st.counts[WITHER] * 1.2 + st.counts[CROWN] * 0.3;
      if (B.goal) for (const k of Object.keys(B.goal.need)) score += Math.min(st.counts[k], Math.max(0, B.goal.need[k] - B.goal.got[k])) * 3;
      if (B.heist) score += (st.locks || 0) * 12;
      const fr = front(B.foes);
      if (fr && fr.veil && !fr.torn) score += st.counts[LANTERN] * 1.5;
      for (const f of B.foes) if (alive(f) && f.hydrium && f.armor > 0) score += st.counts[TIDE] * 1.2;
    } else {
      for (const f of B.foes) if (alive(f) && st.counts[f.colour] >= 3) score += 3;
    }
    score += st.sparks.length * 4;
  }
  if (who === 'hero' && them && them.veil && !them.torn) harm = 0; // the cloak turns Blades
  score += harm * 1.6 + (extra ? 9 : 0);
  if (them && harm >= them.life) score += 40;
  return { score, harm, extra };
}

const FOE_SKILL = { dreid: 0.85, vile: 0.85, hound: 0.7, ironclad: 0.75, mender: 0.6, andanna: 0.85, siegeseer: 0.8, rockgolem: 0.85, oldstone: 0.85, captain: 0.8, farmhand: 0.55, dockhand: 0.55, skirmisher: 0.75, seer: 0.7, golem: 0.85, guard: 0.6, watchman: 0.7, breck: 0.8, warcaller: 0.8, greatauger: 0.8 };
export function chooseMove(B, who = B.turn, skill = null) {
  const moves = allMoves(B.board.grid);
  if (!moves.length) return null;
  const foeSkill = Math.max(0.5, ...B.foes.filter(alive).map((f) => FOE_SKILL[f.id] || 0.7));
  const sk = skill ?? (who === 'foe' ? foeSkill * ({ gentle: 0.7, steady: 1, hard: 1.2 }[B.level] || 1) : 1);
  const scored = moves.map((mv) => ({ mv, ...scoreMove(B, mv, who) })).sort((a, b) => b.score - a.score);
  if (B.ai() < Math.min(0.97, sk)) return scored[0].mv;
  const pool = scored.slice(0, Math.max(2, Math.ceil(scored.length * (1 - Math.min(1, sk)))));
  return pool[Math.floor(B.ai() * pool.length)].mv;
}

// ---------- playing without a screen (bots and tests) ----------
export function settle(B, at = null) {
  let extra = false, first = true;
  for (let guard = 0; guard < 60; guard++) {
    const st = step(B.board, first ? at : null);
    if (!st) break;
    first = false;
    if (st.extra) extra = true;
    applyStep(B, st);
  }
  if (!hasMove(B.board.grid)) reshuffle(B.board);
  return extra;
}
export function playMove(B, mv) {
  if (B.over || !swapMatches(B.board.grid, mv[0], mv[1])) return false;
  swapCells(B.board.grid, mv[0], mv[1]);
  endMove(B, settle(B, mv));
  return true;
}
// After a move: an extra turn keeps the turn. After the foes' move, their moves count down.
export function endMove(B, extra) {
  B.turns++;
  if (B.goal) {
    // A forgery: every move but an extra turn uses one up; nobody else moves.
    if (!extra && !B.over) B.goal.left--;
    if (!B.over && B.goal.left <= 0) { B.over = 'lost'; B.lostWhy = 'moves'; }
    return null;
  }
  if (B.over) return null;
  if (B.turn === 'foe') {
    const r = foesAct(B);
    if (!extra && !B.over) B.turn = 'hero';
    return r;
  }
  if (!extra) B.turn = 'foe';
  return null;
}

// A simple hero bot: casts what it can (dearest first), else takes the best move.
export function botCast(B) {
  for (const h of B.heroes) {
    if (!alive(h)) continue;
    for (const a of [...h.abilities].sort((x, y) => y.cost - x.cost)) {
      if (!canCast(B, h, a)) continue;
      if (a.id === 'lock' && witherCount(B.board.grid) < 3) continue;
      if (a.id === 'holdline' && B.heroes.some((x) => x.guard > 0)) continue;
      if (a.id === 'cover' && h.cover > 0) continue;
      if (a.id === 'stars') continue; // the bot doesn't read the stars
      if (a.id === 'verse' && B.heroes.filter((x) => x !== h && alive(x) && x.mana < MANA_MAX - 6).length < 2) continue;
      if (a.id === 'smoke' && !B.foes.some((f) => alive(f) && f.left <= 1)) continue;
      if (a.id === 'ward' && (B.wardTurns > 0 || !B.foes.some((f) => alive(f) && f.left <= 1))) continue;
      if (a.id === 'tune' && (B.tune > 0 || B.heroes.filter(alive).every((x) => x.life > x.max * 0.7))) continue;
      // The bot sings only when it frees someone or the company is hurting, since the Song costs Memory.
      if (a.id === 'song') { const hurtNow = B.heroes.filter(alive).some((x) => x.life < x.max * 0.45); const t = B.foes.findIndex((f) => alive(f) && f.processed && f.life <= freeAt(f)); if (t < 0 && !hurtNow) continue; if (t >= 0) { const fx = cast(B, h.id, a.id, t); if (fx) { if (!fx.quick) endMove(B, false); return true; } } }
      if (a.quick && h.mana < MANA_MAX - 2) continue;
      let arg = null;
      if (a.target === 'foe') arg = B.foes.reduce((best, f, i) => (alive(f) && (best < 0 || f.life < B.foes[best].life) ? i : best), -1);
      if (a.target === 'gem') { const n = [0, 0, 0, 0, 0]; B.board.grid.flat().forEach((g) => { if (g.t < 5) n[g.t]++; }); arg = n.indexOf(Math.max(...n)); }
      const fx = cast(B, h.id, a.id, arg);
      if (!fx) continue;
      // Gems an ability turns that make a line of four or more earn an extra turn, as a move's would (Eric, 25 Dec).
      const extra = fx.settle ? settle(B) : false;
      if (!fx.quick) { endMove(B, extra); return true; }
    }
  }
  return false;
}
export function botBattle(seed, fight = 0, level = 'steady', heroSkill = 0.9, useAbilities = true) {
  const B = newBattle({ seed, fight, level });
  for (let n = 0; n < 500 && !B.over; n++) {
    if (B.turn === 'hero' && useAbilities && botCast(B)) continue;
    if (B.over) break;
    const mv = chooseMove(B, B.turn, B.turn === 'hero' ? heroSkill : null);
    if (!mv) { reshuffle(B.board); continue; }
    playMove(B, mv);
  }
  return B;
}
