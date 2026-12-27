// The campaign: chapters of battles on a map, the camp between them, and each hero's gear.
// Pure rules and data, so tests and bots can use them without a screen. Every name, beat and number
// here is a draft for Eric, except what the plan tags as canon.
import { HEROES, FOES, MEMORY_MAX, SONG_MEMORY } from './battle.js';
import { rng } from './board.js';
import * as VT from './vault.js';

// ---------- gear ----------
// Three slots per hero: a weapon Erwin forges at the camp, a charm found on the road, and a keepsake
// given by the story. Weapons add Attack; charms and keepsakes each bend one rule a little.
export const WEAPONS = {
  erwin: ['Erwin\u2019s sword', 'Tempered sword', 'Folded-steel sword', 'Deep-seam steel sword'],
  gideon: ['Oaken longbow', 'Iron-tipped arrows', 'Forged broadheads', 'Deep-seam broadheads'],
  pike: ['Pike\u2019s knife', 'Honed knife', 'Balanced knife', 'Deep-seam knife'],
  fox: ['The Fox\u2019s dagger', 'Honed dagger', 'Night-black dagger', 'Deep-seam dagger'],
  simonus: ['Simonus\u2019s walking staff', 'Iron-shod staff', 'Ash-wood quarterstaff', 'Steel-capped quarterstaff'],
  eryss: ['The warden\u2019s staff', 'Brass-bound staff', 'Star-iron staff', 'Deep-seam staff'],
};
export const WEAPON_ATTACK = [0, 2, 4, 6]; // Attack added at each tier
export const FORGE_COST = [null, { crowns: 40, iron: 2 }, { crowns: 90, iron: 4 }, { crowns: 150, iron: 6 }]; // to reach tier 1, 2, 3
// Armor befitting each hero (Eric, 24 Dec: a weapon slot and an armor slot for each). Erwin makes it all:
// mail for himself, iron-studded leather for Gideon, a coat lined with plates for Pike, light dark
// leathers for The Fox, who must stay quick. Armor adds Armor and Life.
export const ARMORS = {
  erwin: ['Smith\u2019s leather apron', 'Riveted mail shirt', 'Folded-steel mail', 'Deep-seam steel mail'],
  gideon: ['Forestman\u2019s leathers', 'Studded leathers', 'Oak-dyed brigandine', 'Steel-studded brigandine'],
  pike: ['Pike\u2019s long coat', 'Plate-lined coat', 'Steel-ribbed greatcoat', 'Deep-seam greatcoat'],
  fox: ['Thief\u2019s night leathers', 'Quilted dark leathers', 'Shadow-stitched leathers', 'Mail-backed night leathers'],
  simonus: ['Traveler\u2019s cloak', 'Lined wool cloak', 'Mail-lined cloak', 'Steel-ringed cloak'],
  eryss: ['The warden\u2019s robe', 'Lined robe', 'Mail-lined robe', 'Ward-steel robe'],
};
export const ARMOR_BONUS = [{ armor: 0, life: 0 }, { armor: 1, life: 8 }, { armor: 2, life: 16 }, { armor: 3, life: 24 }];
export const ARMOR_COST = [null, { crowns: 35, iron: 2 }, { crowns: 80, iron: 4 }, { crowns: 130, iron: 6 }];
export const SLOTS = ['weapon', 'armor'];
// Two steps from the start; Ashenmoor's mines (chapter 6) bring the deep-seam steel for a third.
export const MAX_TIER = 3;
export const tierCap = (camp) => (camp && CHAPTERS[5] && chapterOpen(camp, CHAPTERS[5]) ? 3 : 2);

export const CHARMS = {
  oak: { id: 'oak', name: 'Oak charm', text: '12 more Life.', life: 12 },
  // Won from a first Today's Trial (the plan's draft).
  ember: { id: 'ember', name: 'Ember charm', text: '1 more Attack.', attack: 1 },
  // From The Fox's vault (the plan's draft).
  crown: { id: 'crown', name: 'Crown charm', text: 'Crowns matched on the board count half again, for the whole company.', crowns: 1 },
  blade: { id: 'blade', name: 'Blade charm', text: '1 more Attack and 1 more Armor.', attack: 1, armor: 1 },
  tide: { id: 'tide', name: 'Tide charm', text: 'Starts each battle with 4 mana.', mana: 4 },
  lantern: { id: 'lantern', name: 'Lantern charm', text: '2 more Magic: abilities strike 20% harder.', magic: 2 },
  shade: { id: 'shade', name: 'Shade charm', text: '1 more Armor.', armor: 1 },
};
export const KEEPSAKES = {
  dove: { id: 'dove', name: 'Carved dove', text: 'The first foe blow each battle on whoever carries it is turned aside.', ward: 1 },
  arrowhead: { id: 'arrowhead', name: 'Forestman\u2019s arrowhead', text: 'Starts each battle with 6 mana.', mana: 6 },
  quill: { id: 'quill', name: 'Galley\u2019s quill', text: '2 more Magic: abilities strike 20% harder.', magic: 2 },
  ledger: { id: 'ledger', name: 'Breck\u2019s ledger', text: 'The first two foe blows each battle are turned aside.', ward: 2 },
  teatin: { id: 'teatin', name: 'Gerren\u2019s tea tin', text: '14 more Life.', life: 14 },
  lamp: { id: 'lamp', name: 'A miner\u2019s lamp', text: 'Starts each battle with 5 mana.', mana: 5 },
  seal: { id: 'seal', name: 'The garrison\u2019s seal', text: 'Every foe\u2019s first move comes a turn later.', delay: 1 },
  wardchip: { id: 'wardchip', name: 'A chip of the Ward-Stone', text: 'The first foe blow each battle is turned aside, and 6 more Life.', ward: 1, life: 6 },
};
// Freed folk at the camp: each one goes with the company for one battle, and adds 1 Armor to every hero.
export const MILITIA_MAX = 12, MILITIA_PER_BATTLE = 1;
// Ouldeon's word to the listener as Simonus's Memory runs down. Nobody in the story says it.
export const MEMORY_ASIDES = [
  { at: 75, text: 'A word between us, before the next fire. Each time Simonus sings that song, someone remembers, and something in him goes quiet. He does not notice. You will.' },
  { at: 50, text: 'Half of what Simonus carried with him is gone now, given away one song at a time. He is cheerful about it, the way people are about debts they do not know they owe.' },
  { at: 25, text: 'There is not much left for the song to take. I tell you this because Simonus cannot, and would not if he could.' },
  { at: 0, text: 'The song has nothing left to take. Simonus still plays for the company by the fire, gladly. That one song is simply gone.' },
];

// ---------- chapter 1 ----------
// Map positions are percentages of the map picture. `party` is who fights; `joins` is who joins after
// the first win. Rewards come on the first win only, except Iron and the board's Crowns.
export const CHAPTERS = [
  {
    id: 'c1', name: 'Dove\u2019s Landing', map: 'art/map-c1.webp',
    intro: [
      'Good evening. Sit closer to the fire; this one begins small, as the best of them do.',
      'Dove\u2019s Landing was a village of millers and one blacksmith, Erwin Teluron, who mended everything the village broke. Then the Wither came over the eastern hills, and the people it touched came back black-eyed and strange, and did not know their neighbors.',
      'A blacksmith and a forestman against all that. Not much of a company. Not yet.',
    ],
    outro: [
      'The Great Auger fell in the square where the doves used to gather, and for one night Dove\u2019s Landing slept.',
      'A blacksmith, a forestman, a forger and a thief. Ask anyone in Wellon and they will tell you that is not a company at all. They would be wrong.',
      'The Wither is still out there, of course. It always is. But that is another evening\u2019s tale.',
    ],
    battles: [
      { id: 'c1b1', name: 'The edge of the village', foes: ['farmhand', 'farmhand'], party: ['erwin', 'gideon'], at: [22, 84], iron: 2,
        intro: 'Two of the village\u2019s own, taken by the Wither, black-eyed and slow. Erwin knew them both.',
        after: 'Gideon lowered his bow. \u201cThey were farmers,\u201d he said. Erwin said nothing, which was its own answer.' },
      { id: 'c1b2', name: 'The mill road', foes: ['farmhand', 'skirmisher'], party: ['erwin', 'gideon'], at: [24, 62], iron: 2, hp: 0.85, charm: 'oak', joins: 'pike',
        intro: 'Something with a bird\u2019s head rides with the farmhands now. Augers. They are quick, and they go for whoever stands at the back.',
        after: 'A man in a long coat stepped off the mill bridge, holding a sheaf of papers. \u201cPike Daggert,\u201d he said. \u201cI make documents. Some of them are even real.\u201d' },
      { id: 'c1b3', name: 'Ash on the road', foes: ['skirmisher', 'seer'], party: ['erwin', 'gideon', 'pike'], at: [66, 62], iron: 2, hp: 1.15, charm: 'tide', joins: 'fox',
        intro: 'An Auger seer. Its cry leaves gray ash wherever it lands, and the ash spreads. Clear it with matches beside it before it chokes the board.',
        after: 'Someone had been watching from the rooftops the whole time. He dropped down masked, bowed too low, and said he was simply passing through. He was not.' },
      { id: 'c1b4', name: 'Three at once', foes: ['skirmisher', 'farmhand', 'seer'], party: ['erwin', 'gideon', 'pike', 'fox'], at: [71, 48], iron: 2, hp: 1.2, charm: 'lantern',
        intro: 'They come together this time: one to strike, one to grab, one to gray the ground.',
        after: 'Four, now. I have always held that four is the smallest number that can be called a company.' },
      { id: 'c1b5', name: 'The granary', foes: ['farmhand', 'farmhand', 'farmhand'], party: ['erwin', 'gideon', 'pike', 'fox'], at: [88, 38], iron: 3, charm: 'shade',
        intro: 'The village granary, and too many of the village in it. Three of them, and they all reach for whoever stands in front.',
        after: 'Under the last sack of grain lay a single gray feather the size of a man\u2019s arm. Something much larger was coming.' },
      { id: 'c1b6', name: 'The Great Auger', foes: ['greatauger', 'seer'], party: ['erwin', 'gideon', 'pike', 'fox'], at: [50, 25], iron: 4, keepsake: 'dove', boss: true, spreadEvery: 1,
        won: 'The Great Auger crashes down across the square, and does not rise.',
        intro: 'It stands twice the height of the others and its shadow crosses the whole square. The light shines upon us today. Watch which move it shows: it changes.',
        after: '' },
    ],
  },
  {
    id: 'c2', name: 'The burned forest', map: 'art/map-c2.webp', camp: [22, 49],
    intro: [
      'Good evening. Tonight the company goes east, into the forest the forestmen kept for longer than anyone can remember.',
      'Dreid\u2019s army came through it, and Blades bite deeper while it hangs torn.once. What it did not fell, it burned, and what it did not burn, the Wither is taking now.',
      'Gideon walked ahead the whole way and said almost nothing. The others let him.',
    ],
    outro: [
      'The Warcaller fell among the black stumps, and the Augers scattered back toward the hills.',
      'Gideon stayed behind a while among the ashes. When he caught up, he did not say what he had been doing, and nobody asked.',
      'West of the forest lies the sea, and a forger with a ship he would very much like to see again. That is another evening\u2019s tale.',
    ],
    battles: [
      { id: 'c2b1', name: 'Ash under the pines', foes: ['farmhand', 'skirmisher', 'seer'], at: [18, 82], iron: 3, hp: 1.75,
        intro: 'The first trees are black to the root. Something moves between them, and something else is crying out over the ash.',
        after: 'Gideon knelt and pressed his palm to the ground. \u201cStill warm,\u201d he said. \u201cThey were here this morning.\u201d' },
      { id: 'c2b2', name: 'The hunters', foes: ['skirmisher', 'skirmisher'], at: [40, 70], iron: 3, hp: 2.0,
        intro: 'Two Augers who hunt together, and they both go for whoever stands at the back. Mind your line.',
        after: 'Among the hunters\u2019 things lay an arrowhead of the old forest make. Gideon turned it over in his fingers, then gave it to the company.' , keepsake: 'arrowhead' },
      { id: 'c2b3', name: 'A forest gone gray', foes: ['seer', 'farmhand'], at: [60, 82], iron: 3, startWither: 20, spreadEvery: 1, hp: 1.9,
        intro: 'Here the Wither has had its way for weeks. The board starts gray and it creeps every turn. Clear it, or choke on it.',
        after: 'Where the gray crumbled, green showed underneath. Not much. Enough.' },
      { id: 'c2b4', name: 'The woodcutters', foes: ['farmhand', 'farmhand', 'farmhand', 'seer'], at: [82, 47], iron: 3, hp: 1.0,
        intro: 'Men with axes, black-eyed, still cutting trees that are already dead.',
        after: 'The axes went quiet one by one. Somewhere ahead, something with a voice like a cracked horn called the Augers home.' },
      { id: 'c2b5', name: 'The Warcaller', foes: ['warcaller', 'seer'], at: [50, 22], iron: 5, boss: true, spreadEvery: 1,
        won: 'The Warcaller\u2019s last cry breaks off, and the forest is quiet.',
        intro: 'The largest Auger any of them had seen, and the loudest. Its cry calls the others and grays the ground. The light shines upon us today.',
        after: '' },
    ],
  },
  {
    id: 'c3', name: 'Saltmere and the Wren', map: 'art/map-c3.webp', camp: [14, 41],
    intro: [
      'Good evening. Smell that? Salt, tar and fish. Saltmere, and a dock with a forger\u2019s ship tied to it.',
      'Pike had been looking forward to this for days. The Wren was his, and he had not seen her since the Wither came west.',
      'Of course, nothing in Saltmere is ever as simple as a man walking down to his own ship.',
    ],
    outro: [
      'The customs house was quiet at last, and the Wren rode easy at her moorings.',
      'Pike walked her deck twice, end to end, touching the rail as he went. Galley pretended not to notice.',
      'Inland lies Aldenmere, with its rooftops and its lords. One of those lords has been waiting for the company. That is another evening\u2019s tale.',
    ],
    battles: [
      { id: 'c3b1', name: 'The harbor master\u2019s ledger', type: 'forgery', at: [24, 86], iron: 3,
        goal: { need: { 2: 18, 0: 12 }, moves: 18 },
        intro: 'No foes here: a ledger to put right before morning. Match the Tide and Ember the forgery needs before the moves run out. Pike\u2019s Forged Orders turns a color into Blades, which won\u2019t help this time.',
        after: '\u201cA fine hand,\u201d said the harbor master, reading it. \u201cMine, I believe.\u201d Pike bowed.' },
      { id: 'c3b2', name: 'Dockside', foes: ['skirmisher', 'dockhand', 'dockhand'], at: [36, 71], iron: 3, hp: 1.45,
        intro: 'The Wither reached the docks before the company did. Dockhands with black eyes, and an Auger on the warehouse roof.',
        after: 'A woman with tar on her hands and a crowbar over her shoulder came down the gangway of the Wren. \u201cGalley,\u201d Pike said, and smiled for the first time in days.' },
      { id: 'c3b3', name: 'Papers for the Wren', type: 'forgery', at: [62, 84], iron: 3, startWither: 8,
        goal: { need: { 2: 15, 3: 12, 7: 8 }, moves: 18 },
        intro: 'Sailing papers, and the old ones are blotted gray. Match Tide and Lantern, and clear every gray blot, before the moves run out.',
        after: 'Galley read the new papers over Pike\u2019s shoulder, then tucked her own quill into his coat. \u201cYou\u2019ll want this more than me,\u201d she said.', keepsake: 'quill' },
      { id: 'c3b4', name: 'The harbor at night', foes: ['golem', 'seer'], at: [86, 71], iron: 4, hp: 1.3, guest: 'galley',
        intro: 'Something nine feet tall walked out of the water and onto the quay, with an Auger riding its shoulder. Galley has come ashore from the Wren with a boarding hook.',
        after: 'The golem went back into the sea in pieces.' },
      { id: 'c3b5', name: 'The customs house', foes: ['golem', 'skirmisher', 'seer'], at: [50, 22], iron: 5, boss: true, hp: 1.2,
        won: 'Stone, feathers and ash lie across the customs house floor, and the Wren\u2019s papers are stamped.',
        intro: 'The last guard on the Wren\u2019s papers, and the worst. Stone, wings and ash, all at once. The light shines upon us today.',
        after: '' },
    ],
  },
  {
    id: 'c4', name: 'Aldenmere', map: 'art/map-c4.webp', camp: [17, 46],
    intro: [
      'Good evening. Aldenmere by night: tiled roofs, narrow streets and lamps that never quite reach the corners.',
      'The Fox knew every roof of it. He did not say how, and the company had learned by now not to ask him things he had already decided not to answer.',
      'Lord Breck kept a counting house here, and a great many guards, and a ledger with the company\u2019s names in it.',
    ],
    outro: [
      'Lord Breck was caught at last, halfway out of a window, with his ledger under one arm and somebody else\u2019s silver under the other.',
      'The Fox returned the silver. Most of it.',
      'Four chapters, four companions, and the Wither still spreading from the east. But that is another evening\u2019s tale, and the fire is getting low.',
    ],
    battles: [
      { id: 'c4b1', name: 'The first rooftop', type: 'heist', foes: ['guard', 'guard'], at: [22, 79], iron: 3, heist: { locks: 3 },
        intro: 'A heist, not a fight. Gems with a lock on them are strongbox locks: clear three of them before a guard sounds the alarm. Fine Print and Light Fingers put the alarm off.',
        after: 'The Fox counted the take twice and seemed, for once, entirely satisfied.' },
      { id: 'c4b2', name: 'Night watch', foes: ['watchman', 'watchman', 'skirmisher'], at: [40, 64], iron: 3, hp: 1.4,
        intro: 'Breck\u2019s watchmen, and an Auger who has learned that watchmen are easy to follow.',
        after: 'One watchman, before he fell, said Lord Breck paid by the head. He did not say whose heads.' },
      { id: 'c4b3', name: 'The counting house', type: 'heist', foes: ['guard', 'guard', 'guard'], at: [57, 58], iron: 4, heist: { locks: 4 },
        intro: 'Four locks between the company and Lord Breck\u2019s ledger, and three guards between the company and the locks.',
        after: 'The ledger was not there. A note was, in a neat hand: \u201cToo slow.\u201d' },
      { id: 'c4b4', name: 'The Fox\u2019s rooftops', foes: ['skirmisher', 'skirmisher', 'seer'], at: [86, 47], iron: 4, hp: 1.45,
        intro: 'Up on the roofs, where The Fox is at home and the Augers are too.',
        after: 'From the highest roof they could see a lit window in Breck\u2019s house, and a figure at it, counting.' },
      { id: 'c4b5', name: 'Lord Breck', foes: ['breck', 'watchman'], at: [45, 22], iron: 6, boss: true, keepsake: 'ledger',
        won: 'Lord Breck is caught halfway out of the window, ledger and all.',
        intro: 'Lord Breck does not fight; he steals, and he runs. Watch his moves: if he slips away three times, he is gone. The light shines upon us today.',
        after: '' },
    ],
  },
  {
    id: 'c5', name: 'The Holdfast', map: 'art/map-c1.webp', camp: [9, 45], tint: 'hill',
    intro: [
      'Good evening. Tonight we climb. The Holdfast sits on its hill above the valley, where the Keepers keep their books and their bees and, when they are asked nicely, their counsel.',
      'The Wither had reached the foot of that hill. The people it had taken came up the road in their dozens, black-eyed and patient, and the Keepers barred their gate.',
      'Somewhere inside, a bard was playing. Hold on to that; it matters.',
    ],
    outro: [
      'When it was over, the Holdfast\u2019s gate stood open again, and the people who had come up the road went back down it, one at a time, remembering.',
      'Simonus played them down the hill. Olenchial, his scribe, wrote down every name they gave, so that none of them would be lost twice.',
      'Five chapters. The Wither is pushed back from one small hill, which is not much, and is everything. But that is another evening\u2019s tale.',
    ],
    battles: [
      { id: 'c5b1', name: 'The hill road', foes: ['farmhand', 'farmhand', 'seer'], at: [22, 84], iron: 4, hp: 1.9, joins: 'simonus',
        intro: 'The taken are on the hill road, and the Keepers\u2019 gate is shut. Get the company up to it.',
        after: 'At the gate a bard in a travel-stained cloak was waiting for them, lute in hand. \u201cYou don\u2019t have to strike them down,\u201d said Simonus. \u201cLet me show you.\u201d' },
      { id: 'c5b2', name: 'The tenant fields', foes: ['farmhand', 'farmhand', 'farmhand'], at: [24, 62], iron: 4, hp: 2.0, guest: 'gerren',
        intro: 'Farmers who worked the Keepers\u2019 fields, every one of them taken. With Simonus in the line, one of the taken who is beaten is freed, not felled, and the freed come to the camp as militia. Keeper Gerren has brought a pot of tea.',
        after: 'Three farmers sat in the grass, blinking at the sky like people woken from a long sleep. They asked for something to do. Erwin found them pitchforks.' },
      { id: 'c5b3', name: 'The bell tower', foes: ['skirmisher', 'farmhand', 'seer'], at: [66, 62], iron: 5, hp: 1.9, startWither: 16,
        intro: 'Augers have taken the bell tower, and they are graying the ground around it.',
        after: 'Olenchial, Simonus\u2019s scribe, rang the bell when it was over, badly and for a long time, and nobody minded.' },
      { id: 'c5b4', name: 'The Keepers\u2019 gate', foes: ['golem', 'farmhand', 'dockhand'], at: [88, 38], iron: 5, hp: 1.35, keepsake: 'teatin',
        intro: 'Stone at the gate, and the taken pressing up behind it.',
        after: 'Keeper Gerren poured tea for everyone, and gave Erwin the tin with a nod that meant keep it.' },
      { id: 'c5b5', name: 'The captain of the taken', foes: ['captain', 'farmhand'], at: [50, 25], iron: 7, boss: true, hp: 1.15,
        won: 'The captain kneels in the gate, and the taken behind him stand still.',
        intro: 'The one who leads them up the hill. Every few turns he calls another of the taken to the line. The light shines upon us today.',
        after: '' },
    ],
  },
  {
    id: 'c6', name: 'Ashenmoor', map: 'art/map-c6.webp', camp: [24, 44],
    intro: [
      'Good evening. Ashenmoor is mining country: black hills, deep seams, and villages that smell of coal smoke and hot iron.',
      'Galley grew up there, in the shadow of the pit-heads, and she said very little on the road north, which was not like her.',
      'The miners had stopped coming up. Something in the deep seams had woken, and it was made of stone.',
    ],
    outro: [
      'The Old Stone came apart in the deepest gallery of the mine, and the noise of it went on for a long time after.',
      'The miners came up into the light, blinking, and Galley went from face to face until she had counted everyone she knew.',
      'Erwin went down into the seam the next morning and came back with steel that rang when he struck it. But that is another evening\u2019s tale.',
    ],
    battles: [
      { id: 'c6b1', name: 'The pit road', foes: ['rockgolem', 'skirmisher', 'seer'], at: [26, 80], iron: 5, hp: 1.5, guest: 'dael',
        intro: 'Golems on the pit road. When one drops stone down a column, those stones won\u2019t move: match beside a stone twice to break it, or catch it in a Spark. Dael, a wandering bard, is on the same road, following a song he heard once. When he plays Lira\u2019s instrument, every hero gains mana.',
        after: 'The golem\u2019s pieces were the same black rock as the hills. Galley turned one over in her hands and said, \u201cThat came from the deep seam.\u201d' },
      { id: 'c6b2', name: 'The slag heaps', foes: ['skirmisher', 'skirmisher', 'seer'], at: [41, 66], iron: 5, hp: 1.7, startWither: 12, theme: 'alance',
        intro: 'Augers nest in the slag heaps, where the ground is already gray.',
        after: 'A dark red raven came down out of the smoke and landed on Erwin\u2019s anvil. \u201cAlance,\u201d he said, by way of introduction, and nobody argued.' },
      { id: 'c6b3', name: 'The winding house', foes: ['rockgolem', 'rockgolem', 'skirmisher'], at: [72, 79], iron: 6, hp: 1.5, guest: 'alance',
        intro: 'Two golems guard the winding house. Alance flies with the company today: every few turns he grows to the size of a horse and comes down on the foe in front.',
        after: 'With the winding house taken, the lift could go down again, and Alance rode it down on Erwin\u2019s shoulder.' },
      { id: 'c6b4', name: 'The lamp room', foes: ['farmhand', 'farmhand', 'rockgolem'], at: [78, 46], iron: 6, hp: 1.9, guest: 'alance', keepsake: 'lamp',
        intro: 'Miners, taken by the Wither down in the dark, and a golem driving them. With Simonus in the line, the miners can be freed.',
        after: 'The freed miners gave the company a lamp from the lamp room, the one that had never once gone out.' },
      { id: 'c6b5', name: 'The Old Stone', foes: ['oldstone', 'rockgolem'], at: [53, 23], iron: 8, boss: true, hp: 1.85, guest: 'alance',
        won: 'The Old Stone breaks apart in the deepest gallery, and the mine falls quiet.',
        intro: 'At the bottom of the deep seam waits the oldest golem of all. It drops stone, it shakes the whole company, and it strikes hard. The light shines upon us today.',
        after: '' },
    ],
  },
  {
    id: 'c7', name: 'Greyveil Castle', map: 'art/map-c7.webp', camp: [16, 40],
    intro: [
      'Good evening. Greyveil stands alone on its rock, one tall tower and a courtyard, and in the courtyard the Ward-Stone, which has kept the Wither out of that valley for longer than anyone has kept count.',
      'Its warden was Eryss, the twelfth to hold the post, who read the stars from the top of the tower and was, by all accounts, rarely wrong about them.',
      'The Augers had come in their hundreds, and the gray was climbing the rock.',
    ],
    outro: [
      'The Siege-Seer fell on the causeway, and the gray on the rock stopped climbing, and then, slowly, it began to go back down.',
      'Eryss stood a long while at the Ward-Stone with her hand on it. Then she picked up her star charts and came with the company, as if that had always been the plan.',
      'Seven chapters. The road runs east from here, to the Narrows. But that is another evening\u2019s tale.',
    ],
    battles: [
      { id: 'c7b1', name: 'The causeway', type: 'siege', foes: ['skirmisher', 'seer', 'farmhand'], at: [28, 82], iron: 6, hp: 1.25, startWither: 14, grow: 5, joins: 'eryss',
        intro: 'A siege board: the Wither starts heavy here, and it spreads faster the longer the battle runs. Clear the gray and finish quickly.',
        after: 'The gate opened before they knocked. A young woman with ink on her fingers and a star chart under her arm looked them over. \u201cYou\u2019re late,\u201d said Eryss. \u201cThe stars said yesterday.\u201d' },
      { id: 'c7b2', name: 'The outer bailey', type: 'siege', foes: ['skirmisher', 'skirmisher', 'seer'], at: [43, 64], iron: 6, hp: 1.25, startWither: 16, grow: 5, guest: 'maren',
        intro: 'Augers over the bailey walls, and the gray coming with them. Eryss can read which row falls next, and her Ward turns aside every blow for one foe turn. Maren, a traveling herbalist, has come to study the gray; every few turns she cures five Wither tiles.',
        after: 'Eryss marked the Augers\u2019 flight on her chart, and frowned, and marked it again.' },
      { id: 'c7b3', name: 'The tower stair', foes: ['rockgolem', 'seer', 'skirmisher'], at: [64, 66], iron: 7, hp: 1.25,
        intro: 'A golem on the tower stair, carried up by the Augers somehow. Nobody wanted to think about how.',
        after: 'From the top of the tower they could see the whole siege: the Augers\u2019 camp on the far shore, and an old seer at the middle of it.' },
      { id: 'c7b4', name: 'The Ward-Stone', type: 'siege', foes: ['seer', 'seer', 'skirmisher'], at: [80, 47], iron: 7, hp: 1.25, startWither: 18, grow: 4, keepsake: 'wardchip',
        intro: 'The Augers have reached the courtyard and are graying the ground around the Ward-Stone itself.',
        after: 'A chip had broken from the Ward-Stone in the fighting. Eryss pressed it into Erwin\u2019s hand. \u201cIt still remembers what it\u2019s for,\u201d she said.' },
      { id: 'c7b5', name: 'The Siege-Seer', type: 'siege', foes: ['siegeseer', 'skirmisher'], at: [62, 22], iron: 9, boss: true, hp: 1.45, startWither: 12, grow: 4,
        won: 'The Siege-Seer falls on the causeway, and the gray on the rock begins to go back down.',
        intro: 'The old seer who leads the siege. Ash, a gray tide, and talons. The light shines upon us today.',
        after: '' },
    ],
  },
  {
    id: 'c8', name: 'The Narrows', map: 'art/map-c8.webp', camp: [21, 54],
    intro: [
      'Good evening. East of Greyveil the land pinches into the Narrows: a pass between cliffs, one road through it, and Blades bite deeper while it hangs torn. and a garrison holding the road.',
      'The garrison answered to Andanna, and Andanna answered to Dreid. The soldiers on its walls had been ordinary men and women once. Now their eyes were black, and they did whatever they were told.',
      'Nothing goes east without passing the Narrows. Not the company, and not the end of this tale.',
    ],
    outro: [
      'Andanna went back through the gate and east toward Dreid, and the garrison of the Narrows stood in the road without orders, and then, one by one, sat down.',
      'Simonus played for them until the stars came out. Eryss counted those stars, and did not like what they said about the road ahead.',
      'Eight chapters, and the way east is open. What waits at the end of it is the last tale of all, and we shall need a fresh fire for that one.',
    ],
    battles: [
      { id: 'c8b1', name: 'The Narrows road', foes: ['hound', 'hound', 'skirmisher'], at: [30, 86], iron: 7, hp: 1.4, guest: 'hadley',
        intro: 'Wither hounds run the road ahead of the garrison. They go for the back of the line, and they come in packs. Hadley, a stable hand, rides along on Tempest, the warhorse that chose him; Tempest charges the foe at the back.',
        after: 'The hounds had come from the garrison\u2019s kennels. Gideon followed their tracks back toward the walls and came back very quiet.' },
      { id: 'c8b2', name: 'The watch towers', foes: ['ironclad', 'ironclad', 'seer'], at: [44, 70], iron: 7, hp: 1.3,
        intro: 'Ironclads on the towers: heavy Armor that turns most Blades. Longbow Shot and the Song go straight through it, and Blades bite deeper while it hangs torn.',
        after: 'Under the helmets they were farm folk from the valley. Simonus sang, and two of them remembered where they had left their plows.' },
      { id: 'c8b3', name: 'New orders', type: 'forgery', goal: { need: { 2: 16, 4: 12, 6: 8 }, moves: 18 }, at: [62, 60], iron: 8,
        intro: 'Pike reckons the garrison can be talked out of the barracks with the right piece of paper. A forgery: match the gems the orders need before the ink runs out.',
        after: 'Half the barracks marched off to guard a bridge that did not exist. Pike considered it some of his finest work.' },
      { id: 'c8b4', name: 'The gatehouse', foes: ['ironclad', 'mender', 'ironclad'], at: [86, 47], iron: 8, hp: 1.0, keepsake: 'seal',
        intro: 'The gatehouse, with a mender behind its ironclads, putting them back together as fast as the company knocks them down.',
        after: 'On the gatehouse table lay the garrison\u2019s seal. The Fox pocketed it before anyone could tell him not to.' },
      { id: 'c8b5', name: 'Andanna', foes: ['andanna'], at: [50, 23], iron: 10, boss: true, hp: 1.3,
        won: 'Andanna falls back through the eastern gate, and the garrison is left without orders.',
        intro: 'Andanna, Dreid\u2019s officer, holds the last gate, with the garrison\u2019s hounds to hand. The light shines upon us today.',
        after: '' },
    ],
  },
  {
    id: 'c9', name: 'The Wither front', map: 'art/map-c9.webp', camp: [23, 51],
    intro: [
      'Good evening. Past the Narrows, the land stops being land. This is the Wither front: gray ground as far as the eye goes, and somewhere in the middle of it, Dreid.',
      'Everything the company has fought, the Augers, the taken, the golems, Andanna, all of it came out of this gray. Tonight they walk into it.',
      'And behind Dreid, they say, walks Vile, tall as a hill, in armor no blade has ever marked.',
    ],
    outro: [
      'Vile went back into the gray the way a storm goes back over the hills: not beaten, but turned. Dreid went too, and the Wither went thinner behind them, like a fog when the sun finds it.',
      'Erwin sat down on a rock and laughed until Gideon asked him what was funny, and he could not say. Pike counted the Crowns. The Fox counted the stars, with Eryss. Simonus played, and remembered nothing, and did not seem to mind.',
      'That is the tale of the Company of the Oak, as far as it goes. Vile is out there still, and so is Dreid. But the fire is warm, and the Oak stands. Goodnight.',
    ],
    battles: [
      { id: 'c9b1', name: 'The gray line', type: 'siege', foes: ['hound', 'skirmisher', 'seer'], at: [30, 77], iron: 10, hp: 1.2, startWither: 14, grow: 5,
        intro: 'The edge of the Wither front. The board starts gray and grows grayer.',
        after: 'Behind the line the gray was quieter, and worse for it. Nothing moved out there but the company.' },
      { id: 'c9b2', name: 'The taken column', foes: ['ironclad', 'farmhand', 'ironclad'], at: [46, 64], iron: 10, hp: 1.1,
        intro: 'A column of the taken, marching toward the Narrows. With Simonus standing, every one of them beaten is freed.',
        after: 'They had been marching for days and did not know where to. Simonus told them: home.' },
      { id: 'c9b3', name: 'The seers\u2019 ring', type: 'siege', foes: ['seer', 'skirmisher', 'mender'], at: [64, 76], iron: 10, hp: 0.75, startWither: 16, grow: 5, guest: 'sorsha',
        intro: 'Seers keeping the gray thick around Dreid\u2019s camp, with a mender behind them. Sorsha of House Sorren walks with you, a healer in emerald-edged plate with seeds where a sword would hang. Her Larchbloom mends the company and plants the gray back into Oak.',
        after: 'Through the thinning gray the company could see a light ahead: gold, and cold.' },
      { id: 'c9b4', name: 'Dreid', foes: ['dreid'], at: [79, 46], iron: 12, boss: true, hp: 1.3, guest: 'ouldeon',
        won: 'Dreid\u2019s cloak hangs in rags, and Dreid falls back into the gray toward something very large.',
        intro: 'Dreid, in a cloak of gold that turns every Blade. Match five Lantern gems to tear it for three foe turns. Abilities strike through it, and Blades bite deeper while it hangs torn. Ouldeon has left his chair for this one.',
        after: 'The ground began to shake, slowly, the way it does when something is walking that should not be able to.' },
      { id: 'c9b5', name: 'Vile', foes: ['vile'], at: [50, 26], iron: 15, boss: true, hp: 1.55, guest: 'alance',
        won: 'Vile is driven off, back into the gray, and Dreid with it. The Wither front breaks.',
        intro: 'Vile, in hydrium armor eight points thick. Every three Tide gems matched crack a point of it. Alance has come to help. Vile cannot be killed tonight, only driven off. The light shines upon us today.',
        after: '' },
    ],
  },
];
export const CAMP_AT = [9, 45]; // the camp's place on the chapter 1 map
CHAPTERS[0].camp = CAMP_AT;
export const chapterOf = (b) => CHAPTERS.find((c) => c.battles.includes(b));
export const battleById = (id) => CHAPTERS.flatMap((c) => c.battles).find((b) => b.id === id) || null;

// ---------- the campaign's saved state ----------
export function blankCamp() {
  return {
    won: {}, // battle id -> times won
    iron: 2, // a new company starts with enough Iron for one piece at Erwin's forge (Eric, 25 Dec)
    joined: ['erwin', 'gideon'],
    order: ['erwin', 'gideon', 'pike', 'fox', 'simonus', 'eryss'], // front to back, among those who have joined
    grit: {}, // battle id -> losses before its first win (each makes its foes 5% weaker, up to 3)
    memory: MEMORY_MAX, // Simonus's Memory: the Song takes some each time, and it doesn't come back
    militia: 0, // freed folk at the camp, each good for one battle
    freed: 0, // everyone freed so far
    gear: Object.fromEntries(Object.keys(WEAPONS).map((id) => [id, { weapon: 0, armor: 0, charm: null, keepsake: null }])),
    charms: [], // charms found, worn or not
    keepsakes: [],
    seen: [], // story pages already read: 'c1:intro', 'c1b2:after', ...
    xp: {}, // hero id -> experience
    picks: {}, // hero id -> { 5: 'swift' | 'ready', 10: ... }: the choice made at levels 5 and 10
    bounties: {}, // chapter id -> bounties won there
    playtest: false, // Settings' Playtest switch: everything open
    road: { at: 1, best: 0 }, // the Long Road: the mile the company is on, and the farthest it has come
    kit: {}, // hero id -> the two abilities brought into battle, once a third is learned
    trials: { last: '', won: 0, streak: 0 }, // Today's Trial: the last day won, how many in all, days in a row
    keys: 0, // The Fox's vault keys found (three open it)
    deeds: {}, // deed id -> done (the camp's book of deeds)
    foxKeys: false, // The Fox's three keys given
    met: {}, // foe id -> 1, once the company has faced it (Ouldeon's bestiary)
    beaten: {}, // foe id -> how many the company has beaten or freed
    vaults: 0, // vaults opened
  };
}

const ids = new Set(Object.keys(HEROES));
// Checks a saved camp and fills gaps. Never throws; anything strange falls back to the blank value.
// Saves have to survive updates both ways (Eric, 25 Dec: a returning player lost map progress). So a
// battle, charm or keepsake this version doesn't know, written by a newer one, is kept as it is, and
// so is any part of the camp this version has no use for: a newer version reading it back finds it intact.
const BATTLE_ID = /^c\d{1,2}b\d{1,2}$/;
const ITEM_ID = /^[a-z][a-z0-9]{2,23}$/;
export function checkCamp(c) {
  const out = blankCamp();
  if (!c || typeof c !== 'object') return out;
  const n = (x, hi) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= hi ? Math.floor(x) : null);
  for (const [k, v] of Object.entries(c)) if (!(k in out) && /^[a-z][a-zA-Z0-9]{0,23}$/.test(k)) { try { out[k] = JSON.parse(JSON.stringify(v)); } catch { /* not plain data: drop it */ } }
  if (c.won && typeof c.won === 'object') for (const [k, v] of Object.entries(c.won)) if ((battleById(k) || BATTLE_ID.test(k)) && n(v, 1e6) !== null) out.won[k] = n(v, 1e6);
  if (n(c.iron, 1e6) !== null) out.iron = n(c.iron, 1e6);
  if (c.grit && typeof c.grit === 'object') for (const [k, v] of Object.entries(c.grit)) if ((battleById(k) || BATTLE_ID.test(k)) && n(v, 3) !== null && n(v, 3) > 0) out.grit[k] = n(v, 3);
  if (n(c.memory, MEMORY_MAX) !== null) out.memory = n(c.memory, MEMORY_MAX);
  if (n(c.militia, MILITIA_MAX) !== null) out.militia = n(c.militia, MILITIA_MAX);
  if (n(c.freed, 1e6) !== null) out.freed = n(c.freed, 1e6);
  if (Array.isArray(c.joined)) { const j = c.joined.filter((x) => ids.has(x)); if (j.includes('erwin')) out.joined = [...new Set(j)]; }
  if (Array.isArray(c.order)) { const o = [...new Set(c.order.filter((x) => ids.has(x)))]; for (const x of out.order) if (!o.includes(x)) o.push(x); out.order = o; }
  if (Array.isArray(c.charms)) out.charms = [...new Set(c.charms.filter((x) => typeof x === 'string' && (CHARMS[x] || ITEM_ID.test(x))))];
  if (Array.isArray(c.keepsakes)) out.keepsakes = [...new Set(c.keepsakes.filter((x) => typeof x === 'string' && (KEEPSAKES[x] || ITEM_ID.test(x))))];
  if (c.xp && typeof c.xp === 'object') for (const [k, v] of Object.entries(c.xp)) if (/^[a-z]{2,20}$/.test(k) && n(v, 1e7) !== null) out.xp[k] = n(v, 1e7);
  if (c.picks && typeof c.picks === 'object') for (const [k, v] of Object.entries(c.picks)) {
    if (!/^[a-z]{2,20}$/.test(k) || !v || typeof v !== 'object') continue;
    const p = {}; for (const L of PICK_AT) if (['swift', 'ready'].includes(v[L])) p[L] = v[L];
    if (Object.keys(p).length) out.picks[k] = p;
  }
  if (c.bounties && typeof c.bounties === 'object') for (const [k, v] of Object.entries(c.bounties)) if (/^c\d{1,2}$/.test(k) && n(v, 1e6) !== null) out.bounties[k] = n(v, 1e6);
  if (typeof c.playtest === 'boolean') out.playtest = c.playtest;
  if (typeof c.foxKeys === 'boolean') out.foxKeys = c.foxKeys;
  if (n(c.keys, KEYS_MAX) !== null) out.keys = n(c.keys, KEYS_MAX);
  for (const key of ['met', 'beaten']) if (c[key] && typeof c[key] === 'object') for (const [k, v] of Object.entries(c[key])) if (/^[a-z]{2,20}$/.test(k) && n(v, 1e7) !== null) out[key][k] = n(v, 1e7);
  if (c.deeds && typeof c.deeds === 'object') for (const k of Object.keys(c.deeds)) if (/^[a-z0-9]{2,20}$/.test(k) && c.deeds[k]) out.deeds[k] = 1;
  if (n(c.vaults, 1e6) !== null) out.vaults = n(c.vaults, 1e6);
  if (c.kit && typeof c.kit === 'object') for (const [k, v] of Object.entries(c.kit)) if (/^[a-z]{2,20}$/.test(k) && Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'string' && /^[a-z]{2,20}$/.test(x))) out.kit[k] = [...v];
  if (c.trials && typeof c.trials === 'object') { if (typeof c.trials.last === 'string' && /^(\d{4}-\d{2}-\d{2})?$/.test(c.trials.last)) out.trials.last = c.trials.last; if (n(c.trials.won, 1e6) !== null) out.trials.won = n(c.trials.won, 1e6); if (n(c.trials.streak, 1e6) !== null) out.trials.streak = n(c.trials.streak, 1e6); }
  if (c.road && typeof c.road === 'object') { if (n(c.road.at, 1e4) >= 1) out.road.at = n(c.road.at, 1e4); if (n(c.road.best, 1e4) !== null) out.road.best = n(c.road.best, 1e4); }
  if (Array.isArray(c.seen)) out.seen = [...new Set(c.seen.filter((x) => typeof x === 'string' && x.length < 40))].slice(-600);
  if (c.gear && typeof c.gear === 'object') for (const id of Object.keys(out.gear)) {
    const g = c.gear[id]; if (!g || typeof g !== 'object') continue;
    if (n(g.weapon, MAX_TIER) !== null) out.gear[id].weapon = n(g.weapon, MAX_TIER);
    if (n(g.armor, MAX_TIER) !== null) out.gear[id].armor = n(g.armor, MAX_TIER);
    if (out.charms.includes(g.charm) && CHARMS[g.charm]) out.gear[id].charm = g.charm;
    if (out.keepsakes.includes(g.keepsake) && KEEPSAKES[g.keepsake]) out.gear[id].keepsake = g.keepsake;
  }
  // A charm or keepsake is worn by one hero at most.
  const worn = new Set();
  for (const id of Object.keys(out.gear)) for (const slot of ['charm', 'keepsake']) {
    const x = out.gear[id][slot]; if (!x) continue;
    if (worn.has(slot + x)) out.gear[id][slot] = null; else worn.add(slot + x);
  }
  return out;
}

// ---------- what the camp works out ----------
// A hero's stats with their gear on: Life, Armor, Attack and Magic, plus the small rule changes.
export function heroStats(id, camp) {
  const base = gearStats(id, camp), L = levelStats(id, camp);
  return { ...base, life: base.life + L.life, attack: base.attack + L.attack, magic: base.magic + L.magic, mana: base.mana + L.mana, costs: L.costs, level: L.level, kit: kitOf(camp, id) };
}
function gearStats(id, camp) {
  const H = HEROES[id], g = (camp && camp.gear[id]) || { weapon: 0, armor: 0, charm: null, keepsake: null };
  const ch = g.charm ? CHARMS[g.charm] : {}, ks = g.keepsake ? KEEPSAKES[g.keepsake] : {}, ar = ARMOR_BONUS[g.armor || 0];
  // A keepsake's mana or Magic adds to a charm's.
  return {
    life: H.life + (ch.life || 0) + (ks.life || 0) + ar.life,
    armor: H.armor + (ch.armor || 0) + ar.armor,
    crowns: ch.crowns || 0,
    attack: H.attack + WEAPON_ATTACK[g.weapon || 0] + (ch.attack || 0),
    magic: (H.magic || 0) + (ch.magic || 0) + (ks.magic || 0),
    mana: (ch.mana || 0) + (ks.mana || 0),
    ward: ks.ward || 0,
    delay: ks.delay || 0,
  };
}

// Where each of a hero's numbers comes from, for the camp's tooltips and the ability maths (Eric, 27 Dec).
export function statParts(id, camp) {
  const H = HEROES[id], g = (camp && camp.gear[id]) || { weapon: 0, armor: 0, charm: null, keepsake: null };
  const ch = g.charm ? CHARMS[g.charm] : null, ks = g.keepsake ? KEEPSAKES[g.keepsake] : null, ar = ARMOR_BONUS[g.armor || 0], L = levelStats(id, camp);
  const lv = `Level ${L.level}`, arn = ARMORS[id][g.armor || 0], wpn = WEAPONS[id][g.weapon || 0];
  const parts = {
    life: [[H.short, H.life], [lv, L.life], [arn, ar.life], [ch && ch.name, ch && ch.life], [ks && ks.name, ks && ks.life]],
    armor: [[H.short, H.armor], [arn, ar.armor], [ch && ch.name, ch && ch.armor]],
    attack: [[H.short, H.attack], [wpn, WEAPON_ATTACK[g.weapon || 0]], [lv, L.attack], [ch && ch.name, ch && ch.attack]],
    magic: [[H.short, H.magic || 0], [lv, L.magic], [ch && ch.name, ch && ch.magic], [ks && ks.name, ks && ks.magic]],
  };
  for (const k of Object.keys(parts)) { const p = parts[k].filter(([n, v], i) => i === 0 || (n && v)).map(([n, v]) => [n, v || 0]); parts[k] = p.length > 1 && !p[0][1] ? p.slice(1).concat([]) : p; }
  return parts;
}

// A chapter opens once the one before it is done; inside it, battles open one after another.
export const chapterDone = (camp, ch = CHAPTERS[0]) => ch.battles.every((b) => camp.won[b.id]);
// The Playtest switch in Settings opens every chapter and battle (the plan, as in Defend the Realm).
export const chapterOpen = (camp, ch) => { const i = CHAPTERS.indexOf(ch); return i <= 0 || !!camp.playtest || chapterDone(camp, CHAPTERS[i - 1]); };
export const isOpen = (camp, b) => {
  const ch = chapterOf(b);
  if (!chapterOpen(camp, ch)) return false;
  const i = ch.battles.indexOf(b);
  return i === 0 || !!camp.playtest || !!camp.won[ch.battles[i - 1].id];
};
export const nextBattle = (camp, ch = null) => (ch ? ch.battles : CHAPTERS.flatMap((c) => c.battles)).find((b) => !camp.won[b.id] && isOpen(camp, b)) || null;
// The chapter to show: the one with the next battle, or the last one.
export const currentChapter = (camp) => { const b = nextBattle(camp); return b ? chapterOf(b) : CHAPTERS[CHAPTERS.length - 1]; };

// Who fights: the battle's party on its first try; once won, anyone who has joined, in the camp's order.
// Everyone who could fight this battle, front to back: the first four fight, the rest rest.
export function lineFor(camp, b) {
  const pool = camp.won[b.id] || !b.party ? camp.joined : b.party.filter((id) => camp.joined.includes(id) || id === 'erwin');
  const base = pool.length ? pool : ['erwin'];
  return camp.order.filter((id) => base.includes(id));
}
export const partyFor = (camp, b) => lineFor(camp, b).slice(0, 4);

// What a won battle gives. Returns the list of rewards, for the screen; changes `camp`.
export const bossPurse = (i) => 50 + 20 * i;
// The Fox's vault keys (Eric, 26 Dec: "a special kind of level for gaining loot led by the fox, maybe it requires
// a key drop"): once The Fox has joined, a won battle sometimes drops a key, and a boss always does the first time.
// Three open the vault. The plan's draft.
export const KEYS_FOR_VAULT = 3, KEYS_MAX = 9, KEY_CHANCE = 0.25;
// When The Fox joins he brings three keys, so the vault can be tried at once (Eric, 27 Dec). Once a save,
// old saves included: a save where The Fox joined before this gets them the next time it loads.
// Early vaults pay less: about half after chapter 1, the whole count from chapter 7 on (Eric, 27 Dec: 223 Crowns
// early on was too much).
export const vaultScale = (camp) => Math.min(1, 0.45 + 0.08 * CHAPTERS.filter((ch) => (ch.battles || []).some((b) => b.boss && camp.won[b.id])).length);
export function foxGift(camp) {
  if (camp.foxKeys || !camp.joined.includes('fox')) return 0;
  camp.foxKeys = true;
  const n = Math.min(KEYS_FOR_VAULT, KEYS_MAX - camp.keys);
  camp.keys += n;
  return n;
}
const VAULT_CHARMS = ['crown', 'blade'];
export function dropKey(camp, b, first, rand = Math.random) {
  if (!camp.joined.includes('fox') || b.vault || camp.keys >= KEYS_MAX) return null;
  if ((b.boss && first) || rand() < KEY_CHANCE) { camp.keys++; return { kind: 'key', n: 1 }; }
  return null;
}
export const vaultOpen = (camp) => camp.joined.includes('fox') && (camp.keys > 0 || camp.vaults > 0 || !!camp.playtest);
export function vaultFor(camp) {
  // The vault is its own treasure game now (Eric, 26 Dec): no foes, a set number of turns, merges and a tally.
  return { id: 'vault', vault: camp.vaults + 1, name: 'The vault heist', ready: camp.keys >= KEYS_FOR_VAULT || !!camp.playtest, turns: VT.startTurns(heroLevel(camp, 'fox'), camp.vaults) };
}
// The vault's end: keys spent, the tally's Crowns, a charm from the first two vaults, and rarely another key.
// Opening it spends the keys at once, so a vault can't be peeked at and left to try again.
export function spendVaultKeys(camp) {
  if (camp.keys < KEYS_FOR_VAULT && !camp.playtest) return false;
  camp.keys = Math.max(0, camp.keys - KEYS_FOR_VAULT); camp.vaults++;
  return true;
}
export function awardVault(camp, result, rand = Math.random) {
  const got = [{ kind: 'crowns', n: result.crowns }];
  const charm = VAULT_CHARMS.find((x) => !camp.charms.includes(x));
  if (charm) { camp.charms.push(charm); got.push({ kind: 'charm', id: charm }); }
  // Keys found in chests and hoards on the board, then the small chance of one more at the count.
  let k = Math.min(result.found || 0, KEYS_MAX - camp.keys);
  if (camp.keys + k < KEYS_MAX && rand() < result.keyChance) k++;
  if (k > 0) { camp.keys += k; got.push({ kind: 'key', n: k }); }
  return got;
}
export function award(camp, b) {
  // A bounty or a mile of the Long Road pays Iron and Crowns, and moves its own count on.
  // Today's Trial pays once a day; days in a row pay a little more, and the first one ever brings the Ember charm.
  if (b.trial) {
    const t = camp.trials;
    if (t.last === b.trial) return [{ kind: 'crowns', n: 10 }];
    t.streak = t.last === dayBefore(b.trial) ? t.streak + 1 : 1; t.won++; t.last = b.trial;
    camp.iron += b.iron;
    const got = [{ kind: 'iron', n: b.iron }, { kind: 'crowns', n: b.purse + 10 * Math.min(4, t.streak - 1) }];
    if (!camp.charms.includes('ember')) { camp.charms.push('ember'); got.push({ kind: 'charm', id: 'ember' }); }
    return got;
  }
  if (b.bounty || b.road) {
    if (b.bounty) camp.bounties[b.bounty] = (camp.bounties[b.bounty] || 0) + 1;
    if (b.road) { camp.road.best = Math.max(camp.road.best, b.road); camp.road.at = b.road + 1; }
    camp.iron += b.iron;
    return [{ kind: 'iron', n: b.iron }, { kind: 'crowns', n: b.purse }];
  }
  const first = !camp.won[b.id];
  delete camp.grit[b.id];
  camp.won[b.id] = (camp.won[b.id] || 0) + 1;
  const got = [];
  const iron = first ? b.iron : 1;
  camp.iron += iron; got.push({ kind: 'iron', n: iron });
  // A chapter's boss pays a good purse of Crowns (Eric, 26 Dec), more in later chapters; less to beat it again.
  if (b.boss) { const i = Math.max(0, CHAPTERS.indexOf(chapterOf(b))); got.push({ kind: 'crowns', n: first ? bossPurse(i) : 15 + 5 * i }); }
  if (first && b.charm && !camp.charms.includes(b.charm)) { camp.charms.push(b.charm); got.push({ kind: 'charm', id: b.charm }); }
  if (first && b.keepsake && !camp.keepsakes.includes(b.keepsake)) { camp.keepsakes.push(b.keepsake); got.push({ kind: 'keepsake', id: b.keepsake }); }
  if (first && b.joins && !camp.joined.includes(b.joins)) {
    camp.joined.push(b.joins); got.push({ kind: 'hero', id: b.joins });
    { const k = foxGift(camp); if (k) got.push({ kind: 'key', n: k }); }
    // A newcomer takes the back of the fighting line (fourth), so they fight next; whoever was fourth rests.
    const o = camp.order; o.splice(o.indexOf(b.joins), 1); o.splice(Math.min(3, o.length), 0, b.joins);
  }
  return got;
}

// After any battle, won or lost: what the Song cost Simonus, and the freed coming to the camp.
// Returns the Memory asides that this battle passed, for Ouldeon to tell.
export function afterBattle(camp, { sung = 0, freed = 0 } = {}) {
  camp.memory = Math.max(0, camp.memory - sung * SONG_MEMORY);
  camp.freed += freed;
  camp.militia = Math.min(MILITIA_MAX, camp.militia + freed);
  // Every mark passed and not yet told (a lost battle's wait for the next win).
  return MEMORY_ASIDES.filter((a) => camp.memory <= a.at && !camp.seen.includes('mem:' + a.at));
}
// A lost battle: the company learns these foes a little (5% off their Life next time, up to 15%), and keeps
// half the Crowns it picked up. Returns what was kept, for the screen.
export const GRIT_MAX = 3;
export function lose(camp, b, crowns = 0) {
  // The Long Road ends where the company falls; the next walk starts again at the first mile.
  if (b.road) { camp.road.at = 1; return { crowns: Math.floor(crowns / 2), grit: 0, learned: false, roadEnd: b.road }; }
  if (b.bounty || b.trial || b.vault) return { crowns: Math.floor(crowns / 2), grit: 0, learned: false };
  const was = camp.grit[b.id] || 0;
  if (!camp.won[b.id] && was < GRIT_MAX) camp.grit[b.id] = was + 1;
  return { crowns: Math.floor(crowns / 2), grit: camp.grit[b.id] || 0, learned: (camp.grit[b.id] || 0) > was };
}
// Militia going with the company into one battle.
export function takeMilitia(camp, n) {
  const k = Math.max(0, Math.min(n, MILITIA_PER_BATTLE, camp.militia));
  camp.militia -= k;
  return k;
}

// Erwin's forge: a better weapon or better armor, one step at a time.
export function forgeCost(camp, id, slot = 'weapon') {
  const t = camp.gear[id][slot] || 0;
  return t >= tierCap(camp) ? null : (slot === 'armor' ? ARMOR_COST : FORGE_COST)[t + 1];
}
export function canForge(camp, crowns, id, slot = 'weapon') {
  const c = forgeCost(camp, id, slot);
  return !!c && camp.joined.includes(id) && crowns >= c.crowns && camp.iron >= c.iron;
}
// Returns the Crowns spent, or 0 if it can't be forged. The caller takes the Crowns from the purse.
export function forge(camp, crowns, id, slot = 'weapon') {
  if (!SLOTS.includes(slot) || !canForge(camp, crowns, id, slot)) return 0;
  const c = forgeCost(camp, id, slot);
  camp.iron -= c.iron;
  camp.gear[id][slot] = (camp.gear[id][slot] || 0) + 1;
  return c.crowns;
}

// Put a charm or keepsake on a hero, taking it off whoever had it. `x` null takes it off.
export function wear(camp, id, slot, x) {
  if (!['charm', 'keepsake'].includes(slot) || !camp.gear[id]) return false;
  const owned = slot === 'charm' ? camp.charms : camp.keepsakes;
  if (x !== null && !owned.includes(x)) return false;
  if (x !== null) for (const g of Object.values(camp.gear)) if (g[slot] === x) g[slot] = null;
  camp.gear[id][slot] = x;
  return true;
}

// Move a hero one place toward the front (-1) or the back (+1) of the line.
export function move(camp, id, d) {
  const o = camp.order, i = o.indexOf(id), j = i + d;
  if (i < 0 || j < 0 || j >= o.length) return false;
  [o[i], o[j]] = [o[j], o[i]];
  return true;
}

// ---------- replay (the plan's "bounty boards" and "Long Road"; every name and number is a draft) ----------
// Foes a bounty or the road can bring: anyone who fights in the open, not a boss, an alarm or a runaway.
const fieldFoe = (id) => FOES[id] && !FOES[id].boss && !(FOES[id].move && (FOES[id].move.alarm || FOES[id].move.escape));
const hashId = (s) => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
const pick = (list, r) => list[Math.floor(r() * list.length)];
const BOUNTY_WHO = ['Keeper Gerren', 'a farmer at the camp', 'the freed', 'a carter on the road', 'Ouldeon'];
const BOUNTY_WHAT = ['a nest of them by the road', 'stragglers left behind', 'a party that turned back for the camp', 'the ones still on the hill', 'a band seen at dusk'];
// Every place keeps a bounty board once its chapter is done: two optional fights with this chapter's foes,
// a little harder each time one is won. They pay Iron and Crowns and change nothing in the tale.
export const BOUNTY_IRON = 2;
export function bountiesFor(camp, ch) {
  if (!chapterDone(camp, ch)) return [];
  const fights = ch.battles.filter((b) => !b.boss && (b.foes || []).length && !b.type);
  const pool = [...new Set(ch.battles.flatMap((b) => b.foes || []))].filter(fieldFoe);
  if (!pool.length) return [];
  const hp = fights.length ? fights.reduce((a, b) => a + (b.hp || 1), 0) / fights.length : 1;
  const won = camp.bounties[ch.id] || 0, i = CHAPTERS.indexOf(ch);
  const list = [0, 1].map((j) => {
    const n = won + j, r = rng(hashId(ch.id) + n * 7919);
    const foes = Array.from({ length: 3 }, () => pick(pool, r));
    return {
      id: `${ch.id}x${j}`, bounty: ch.id, n, name: `Bounty: ${[...new Set(foes.map((id) => FOES[id].short))].join(', ')}`, foes,
      hp: +(hp * 1.5 * (1 + 0.08 * Math.min(n, 6))).toFixed(2), iron: BOUNTY_IRON + Math.floor(i / 3), purse: 20 + 6 * i + 4 * Math.min(n, 6),
      intro: `Posted by ${pick(BOUNTY_WHO, r)}: ${pick(BOUNTY_WHAT, r)}. Win it for Iron and Crowns; the tale waits for no one here.`,
    };
  });
  const job = jobFor(camp, ch, won);
  return job ? [...list, job] : list;
}
// A job: a heist for The Fox or a forgery for Pike, to play again once the chapters that teach them are done
// (Eric, 26 Dec, asked how to get back to the heists). From chapter 3 on, every finished chapter posts one,
// heists and forgeries in turn; each won makes the next a little harder. The plan's draft.
const JOB_HEISTS = ['A merchant\u2019s strongbox', 'The tax collector\u2019s chest', 'A lord\u2019s cellar', 'The magistrate\u2019s safe'];
const JOB_FORGERIES = ['Travel papers', 'A toll pass', 'A pardon, signed and sealed', 'A ship\u2019s manifest'];
export function jobFor(camp, ch, won = camp.bounties[ch.id] || 0) {
  const i = CHAPTERS.indexOf(ch);
  if (i < 2 || !chapterDone(camp, ch) || !camp.joined.includes(i % 2 ? 'fox' : 'pike')) return null;
  const n = won, r = rng(hashId(ch.id + 'job') + n * 7919), k = Math.min(Math.floor(n / 2), 4);
  const base = { id: `${ch.id}x2`, bounty: ch.id, n, iron: BOUNTY_IRON + Math.floor(i / 3), purse: 30 + 8 * i + 5 * k };
  if (i % 2) {
    const guards = 2 + (k >= 2 ? 1 : 0);
    return { ...base, type: 'heist', job: 'heist', name: `Job: ${pick(JOB_HEISTS, r)}`, foes: Array.from({ length: guards }, () => 'guard'), heist: { locks: 3 + Math.floor(k / 2) }, hp: +(1 + 0.1 * i + 0.06 * k).toFixed(2),
      intro: `A job for The Fox: pick ${3 + Math.floor(k / 2)} strongbox locks before a guard sounds the alarm. Fine Print and Light Fingers put the alarm off.` };
  }
  const cols = [0, 1, 2, 3, 4].sort(() => r() - 0.5).slice(0, 2 + (k >= 3 ? 1 : 0));
  const need = Object.fromEntries(cols.map((c, j) => [c, 12 + 2 * k - 3 * j + Math.floor(i / 2)]));
  return { ...base, type: 'forgery', job: 'forgery', name: `Job: ${pick(JOB_FORGERIES, r)}`, goal: { need, moves: 18 },
    intro: 'A job for Pike: match the gems the forgery needs before the moves run out. No foes, and every move counts.' };
}
// ---------- Today's Trial ----------
// One battle a day, the same for everyone on that day, with a twist on the rules (the plan's draft, Eric 25 Dec:
// "other ideas you have to make it more fun"). It opens after chapter 2.
export const TWISTS = {
  double: { name: 'Sharp blades', text: 'Blades strike half again as hard, for both sides.' },
  creep: { name: 'Thick gray', text: 'The Wither creeps every foe turn, a tile more each time.' },
  swift: { name: 'Quick hands', text: 'Every ability costs 2 less mana.' },
  haste: { name: 'Restless foes', text: 'Every foe moves a turn sooner.' },
};
export const trialOpen = (camp) => chapterDone(camp, CHAPTERS[1]) || !!camp.playtest;
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dayBefore(key) { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1)); }
export function trialFor(camp, key = dayKey()) {
  const r = rng(hashId('trial' + key));
  const done = CHAPTERS.filter((ch) => chapterDone(camp, ch));
  const from = done.length ? done : CHAPTERS.slice(0, 2);
  const ch = pick(from, r), i = CHAPTERS.indexOf(ch);
  const pool = [...new Set(ch.battles.flatMap((b) => b.foes || []))].filter(fieldFoe);
  const fights = ch.battles.filter((b) => !b.boss && (b.foes || []).length && !b.type);
  const hp = fights.length ? fights.reduce((a, b) => a + (b.hp || 1), 0) / fights.length : 1;
  const twist = pick(Object.keys(TWISTS), r);
  const foes = Array.from({ length: 3 }, () => pick(pool.length ? pool : ['farmhand'], r));
  return {
    id: 'trial', trial: key, twist, foes, name: `Today\u2019s Trial: ${TWISTS[twist].name}`, hp: +(hp * 1.35).toFixed(2), iron: 3, purse: 40 + 8 * i,
    startWither: twist === 'creep' ? 6 : 0, done: camp.trials.last === key,
    intro: `${TWISTS[twist].text} One battle a day, the same for everyone today. Win it for Iron and Crowns, more for days in a row.`,
  };
}
// The Long Road opens once Vile is driven off: one battle after another, the Wither heavier at every mile,
// with a boss every fifth mile. A fall ends the walk; the farthest mile is kept.
export const roadOpen = (camp) => !!camp.won.c9b5 || !!camp.playtest;
const ROAD_BOSSES = ['greatauger', 'warcaller', 'oldstone', 'siegeseer', 'andanna', 'dreid'];
export function roadBattle(camp) {
  const k = camp.road.at || 1, r = rng(0x5eed + k * 104729);
  const pool = [...new Set(CHAPTERS.flatMap((ch) => ch.battles.flatMap((b) => b.foes || [])))].filter(fieldFoe);
  const boss = k % 5 === 0;
  const foes = boss ? [ROAD_BOSSES[(k / 5 - 1) % ROAD_BOSSES.length], pick(pool, r)] : Array.from({ length: 2 + (r() < 0.6 ? 1 : 0) }, () => pick(pool, r));
  return {
    id: `road${k}`, road: k, name: `Long Road, mile ${k}`, type: 'siege', foes, boss,
    startWither: Math.min(22, 4 + Math.round(1.5 * k)), grow: Math.max(3, 8 - Math.floor(k / 3)), hp: +((0.6 + 0.05 * k + 0.025 * Math.max(0, k - 12)) * (boss ? 0.6 : 1)).toFixed(2),
    iron: 1 + Math.floor(k / 3), purse: 10 + 5 * k,
    intro: k === 1 ? 'The Long Road: one battle after another, the Wither heavier at every mile, a boss every fifth. A fall ends the walk, and the farthest mile is kept.'
      : boss ? `Mile ${k}. Something big is waiting on the road.` : `Mile ${k}. The gray is thicker here.`,
  };
}

// ---------- levels (the plan: battles give experience; each level adds stats; levels 5 and 10 open a choice) ----------
// Every number and name here is a draft. A level adds Life in step with the hero's own (Erwin gains most);
// every fourth level adds a point of Attack, every fifth a point of Magic. At level 5 the hero's first
// ability, and at 10 the second, takes one of two forms: Swift (costs 2 less mana) or Ready (the hero starts
// each battle with half that ability's mana).
export const XP_AT = [0, 0, 40, 100, 180, 280, 400, 540, 700, 880, 1080, 1300]; // the experience each level needs
export const LEVEL_MAX = XP_AT.length - 1;
export const PICK_AT = [5, 10];
// A third ability comes at this level (Eric, 25 Dec: "yes learn a third ability later"); the camp chooses which
// two each hero brings into battle.
export const LEARN_AT = 4;
export function kitOf(camp, id) {
  const all = HEROES[id].abilities, base = all.filter((a) => !a.learn).map((a) => a.id);
  if (heroLevel(camp, id) < LEARN_AT) return base;
  const k = camp && camp.kit && camp.kit[id];
  return Array.isArray(k) && k.length === 2 && k.every((x) => all.some((a) => a.id === x)) && k[0] !== k[1] ? [...k] : base;
}
// Bring an ability, leaving out whichever of the two was brought longest ago... simply: swap it for `out`.
export function setKit(camp, id, ids) {
  const all = HEROES[id].abilities;
  if (heroLevel(camp, id) < LEARN_AT || ids.length !== 2 || ids[0] === ids[1] || !ids.every((x) => all.some((a) => a.id === x))) return false;
  camp.kit[id] = all.map((a) => a.id).filter((x) => ids.includes(x));
  return true;
}
// A hero who has learned a third ability but whose kit has never been chosen: the camp points it out.
export const kitWaits = (camp, id) => heroLevel(camp, id) >= LEARN_AT && !(camp.kit && camp.kit[id]);
export const levelOf = (xp = 0) => { let L = 1; while (L < LEVEL_MAX && xp >= XP_AT[L + 1]) L++; return L; };
export const heroLevel = (camp, id) => levelOf((camp && camp.xp && camp.xp[id]) || 0);
export function levelStats(id, camp) {
  const H = HEROES[id], L = heroLevel(camp, id), up = L - 1;
  const out = { level: L, life: Math.round(H.life / 40) * up, attack: Math.floor(up / 4), magic: Math.floor(L / 5), mana: 0, costs: {} };
  const picks = (camp && camp.picks && camp.picks[id]) || {};
  PICK_AT.forEach((at, k) => {
    const a = H.abilities.filter((x) => !x.learn)[k]; if (!a || L < at || !picks[at]) return;
    if (picks[at] === 'swift') out.costs[a.id] = -2;
    else out.mana += Math.ceil(a.cost / 2);
  });
  return out;
}
// The choice waiting at level 5 or 10 for a hero, if any: { at, ability }.
export function pendingPick(camp, id) {
  const L = heroLevel(camp, id), picks = (camp.picks && camp.picks[id]) || {};
  for (const [k, at] of PICK_AT.entries()) if (L >= at && !picks[at]) return { at, ability: HEROES[id].abilities.filter((x) => !x.learn)[k] };
  return null;
}
export function choosePick(camp, id, at, form) {
  if (!PICK_AT.includes(at) || !['swift', 'ready'].includes(form) || heroLevel(camp, id) < at) return false;
  camp.picks[id] = { ...(camp.picks[id] || {}), [at]: form };
  return true;
}
// Experience after a battle: the four who fought take it all, those resting a third, a lost battle a third
// of that. Returns who went up a level, for the screen.
export function gainXp(camp, party, b, won) {
  const ch = chapterOf(b), i = ch ? CHAPTERS.indexOf(ch) : b.road ? Math.min(8, 4 + Math.floor(b.road / 3)) : b.bounty ? CHAPTERS.findIndex((c) => c.id === b.bounty) : b.trial ? 4 : 0;
  const base = Math.round((8 + 2 * Math.max(0, i)) * (b.boss ? 1.5 : 1) * (won ? 1 : 1 / 3));
  const ups = [];
  for (const id of camp.joined) {
    const before = heroLevel(camp, id);
    camp.xp[id] = (camp.xp[id] || 0) + (party.includes(id) ? base : Math.round(base / 3));
    const after = heroLevel(camp, id);
    const third = HEROES[id].abilities.find((a) => a.learn);
    if (after > before) ups.push({ hero: id, from: before, level: after, pick: PICK_AT.some((at) => before < at && after >= at), learned: third && before < LEARN_AT && after >= LEARN_AT ? third.id : null });
  }
  return ups;
}

// ---------- the book of deeds ----------
// Goals that pay a small reward once each (the plan's draft, as the next milestone after Eric's "proceed", 26 Dec).
// A few pay a vault key; none can be done twice, so they can't be farmed. `ev` is what just happened: a battle's
// end ({ won, b, chain, fives, standing, of, alarmLeft, movesLeft }) or a vault's ({ vault: tally, best }).
const bossesBeaten = (camp) => CHAPTERS.filter((ch) => ch.battles.some((b) => b.boss && camp.won[b.id])).length;
const sideWins = (camp) => Object.values(camp.bounties).reduce((a, n) => a + n, 0);
export const DEEDS = [
  { id: 'firstwin', name: 'First blood', text: 'Win a battle.', pay: { crowns: 20 }, done: (c) => Object.keys(c.won).length > 0 },
  { id: 'chain4', name: 'Rockfall', text: 'Make a chain of four in one move.', pay: { crowns: 30 }, done: (c, e) => (e.chain || 0) >= 4 },
  { id: 'five', name: 'Five in a line', text: 'Match five gems in a line.', pay: { crowns: 30 }, done: (c, e) => (e.fives || 0) > 0 },
  { id: 'standing', name: 'Nobody left behind', text: 'Win a battle against three foes with every hero standing.', pay: { crowns: 40 }, done: (c, e) => e.won && e.of >= 4 && e.standing === e.of && e.foes >= 3 },
  { id: 'clean', name: 'A clean job', text: 'Win a heist with the alarm still three turns away.', pay: { crowns: 40 }, done: (c, e) => e.won && e.b && e.b.type === 'heist' && (e.alarmLeft || 0) >= 3 },
  { id: 'spare', name: 'Ink to spare', text: 'Finish a forgery with five moves left.', pay: { crowns: 40 }, done: (c, e) => e.won && e.b && e.b.type === 'forgery' && (e.movesLeft || 0) >= 5 },
  { id: 'bosses3', name: 'Giant-killers', text: 'Beat three chapter bosses.', pay: { iron: 3 }, done: (c) => bossesBeaten(c) >= 3, count: (c) => [bossesBeaten(c), 3] },
  { id: 'freed10', name: 'Remembered', text: 'Free ten of the taken.', pay: { crowns: 50 }, done: (c) => c.freed >= 10, count: (c) => [c.freed, 10] },
  { id: 'all6', name: 'The whole company', text: 'Have all six heroes in the company.', pay: { crowns: 50 }, done: (c) => c.joined.length >= 6, count: (c) => [c.joined.length, 6] },
  { id: 'learned', name: 'A new trick', text: 'A hero learns a third ability.', pay: { crowns: 30 }, done: (c) => c.joined.some((id) => heroLevel(c, id) >= LEARN_AT) },
  { id: 'forged', name: 'The finest work', text: 'Forge a weapon or armor as far as it goes.', pay: { crowns: 50 }, done: (c) => Object.values(c.gear).some((g) => g.weapon >= MAX_TIER || g.armor >= MAX_TIER) },
  { id: 'level10', name: 'Seasoned', text: 'A hero reaches level 10.', pay: { iron: 4 }, done: (c) => c.joined.some((id) => heroLevel(c, id) >= 10) },
  { id: 'side5', name: 'Loose ends', text: 'Win five bounties or jobs.', pay: { iron: 3 }, done: (c) => sideWins(c) >= 5, count: (c) => [sideWins(c), 5] },
  { id: 'trial3', name: 'Three days running', text: 'Win Today\u2019s Trial three days in a row.', pay: { key: 1 }, done: (c) => c.trials.streak >= 3, count: (c) => [Math.min(3, c.trials.streak), 3] },
  { id: 'road10', name: 'The long way round', text: 'Reach mile 10 of the Long Road.', pay: { key: 1 }, done: (c) => c.road.best >= 10, count: (c) => [Math.min(10, c.road.best), 10] },
  { id: 'met12', name: 'Know your foe', text: 'Face twelve kinds of foe.', pay: { crowns: 40 }, done: (c) => Object.keys(c.met).length >= 12, count: (c) => [Object.keys(c.met).length, 12] },
  { id: 'hoard', name: 'The vault\u2019s hoard', text: 'Make a hoard in the vault.', pay: { crowns: 80 }, done: (c, e) => e.best >= 7 },
  { id: 'vault200', name: 'Counting house', text: 'Count 200 Crowns from one vault.', pay: { crowns: 50 }, done: (c, e) => !!e.vault && e.vault.crowns >= 200 },
  { id: 'vile', name: 'Driven off', text: 'Drive Vile from the Wither front.', pay: { crowns: 150, key: 1 }, done: (c) => !!c.won.c9b5 },
];
// Marks every deed that is now done, pays it, and returns what it paid, for the screen. Crowns are the caller's
// to add (they live outside the camp); Iron and keys go straight into the camp.
export function checkDeeds(camp, ev = {}) {
  const out = [];
  for (const d of DEEDS) {
    if (camp.deeds[d.id]) continue;
    let ok = false; try { ok = !!d.done(camp, ev); } catch { ok = false; }
    if (!ok) continue;
    camp.deeds[d.id] = 1;
    if (d.pay.iron) camp.iron += d.pay.iron;
    if (d.pay.key) camp.keys = Math.min(KEYS_MAX, camp.keys + d.pay.key);
    out.push({ kind: 'deed', id: d.id, crowns: d.pay.crowns || 0 });
  }
  return out;
}
export const payText = (p) => [p.crowns ? `${p.crowns} Crowns` : '', p.iron ? `${p.iron} Iron` : '', p.key ? `a vault key` : ''].filter(Boolean).join(' and ');

// ---------- Ouldeon's bestiary ----------
// Every kind of foe the company has faced, with what Ouldeon knows of it (the plan's draft, the milestone after
// Eric's "proceed", 27 Dec). Dreid, Vile and Andanna are written without pronouns.
export const LORE = {
  farmhand: 'They were somebody\u2019s neighbors once. The Wither took the color from their eyes, not who they were. Beat them with Simonus standing, and they remember.',
  dockhand: 'Taken on the docks of Saltmere, still in their tar-stained canvas. The sea air did not save them, but the Song can.',
  skirmisher: 'Augers dive at whatever is nearest. Bird-headed, quick, and never alone for long.',
  seer: 'A seer\u2019s cry leaves gray ash wherever it lands. Deal with the seer first, and the board stays yours.',
  golem: 'Rock that walks. It is slow, it is patient, and it hits like a falling wall.',
  rockgolem: 'The golems of Ashenmoor are cut from the deep seam, and they drop stone wherever they please.',
  guard: 'Lord Breck pays his guards to watch, not to fight. When one counts down to the alarm, it means it.',
  watchman: 'Paid by the head, they said. Whose heads, the watchmen never did say.',
  hound: 'Wither hounds run ahead of the garrison, and they go for the back of the line.',
  ironclad: 'Under the helmets, farm folk from the valley. The armor turns most Blades; aim through it, or around it.',
  mender: 'A mender keeps the others standing. Break the mender, and the line breaks after.',
  greatauger: 'The largest Auger anyone had seen, and the loudest. Its cry calls the others to it.',
  warcaller: 'Where the Warcaller flies, the other Augers dive. Silence it, and they scatter.',
  breck: 'Lord Breck counts everything twice and trusts nothing once. Catch him before he reaches the window.',
  captain: 'Once the taken had a captain, they marched. Free the captain, and the march falls apart.',
  oldstone: 'Older than the mines, older than the villages above them. When it shakes, the whole company feels it.',
  siegeseer: 'The old seer who led the siege of Greyveil: ash, a gray tide, and talons.',
  andanna: 'The officer of the Narrows. Hounds at the heel, a command for every turn, and a blade that knows the work.',
  dreid: 'Golden robes, cold gold light, and a cloak no Blade can cut until a Lantern tears it.',
  vile: 'Five hundred feet of hydrium. Vile cannot be beaten here, only driven off, and only once the Tide has cracked the plates.',
};
export function meetFoe(camp, id) { if (FOES[id] || /^[a-z]{2,20}$/.test(id)) camp.met[id] = 1; }
// After a battle: everyone faced is met, and everyone beaten or freed is counted.
export function noteFoes(camp, foes) {
  for (const f of foes) { meetFoe(camp, f.id); if (f.life <= 0) camp.beaten[f.id] = (camp.beaten[f.id] || 0) + 1; }
}
