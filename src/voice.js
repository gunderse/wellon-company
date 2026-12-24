// Spoken lines. Ouldeon tells the tale in his own voice; the heroes say a short line when they act.
// The sound files come from Eric's voice-gen on his Mac (wellon-art-kit voice/coo/script.json, made by
// tools/coo-voice-script.mjs from this file and the campaign). A line with no file yet stays silent.
// Every line is a draft for Eric.
import { CHAPTERS, MEMORY_ASIDES } from './campaign.js';

// The heroes' barks: what each says when using an ability, winning, and falling.
export const BARKS = {
  erwin: {
    emberstrike: 'Stand still. This will only hurt once.',
    holdline: 'Behind me. All of you.',
    won: 'That\u2019s mended, then.',
    down: 'Keep\u2026 the fire lit.',
  },
  gideon: {
    longbow: 'One arrow. That\u2019s all it needs.',
    cover: 'You won\u2019t see me now.',
    won: 'The road\u2019s clear. For now.',
    down: 'The forest\u2026 will remember.',
  },
  pike: {
    orders: 'Signed, sealed, and entirely fake.',
    fineprint: 'Read the small print. Nobody does.',
    won: 'I\u2019ll draw up the receipt.',
    down: 'This was not in the contract.',
  },
  fox: {
    fingers: 'Oh, was that yours?',
    lock: 'Locks are only suggestions.',
    won: 'A pleasure doing business.',
    down: 'Not my best night.',
  },
  simonus: {
    song: 'Listen. You know this one.',
    tune: 'Sit a moment. Rest your feet.',
    won: 'Another verse for the road.',
    down: 'Play on without me.',
  },
};
export const VOICE_OF = { erwin: 'Erwin', gideon: 'Gideon', pike: 'Pike', fox: 'Fox', simonus: 'Simonus' };

// Every line, with its key (the file name) and who says it.
export function allLines() {
  const out = [];
  for (const ch of CHAPTERS) {
    ch.intro.forEach((t, i) => out.push({ key: `${ch.id}-intro-${i + 1}`, voice: 'Ouldeon', text: t }));
    ch.outro.forEach((t, i) => out.push({ key: `${ch.id}-outro-${i + 1}`, voice: 'Ouldeon', text: t }));
    for (const b of ch.battles) {
      out.push({ key: `${b.id}-intro`, voice: 'Ouldeon', text: b.intro });
      if (b.after) out.push({ key: `${b.id}-after`, voice: 'Ouldeon', text: b.after });
    }
  }
  for (const a of MEMORY_ASIDES) out.push({ key: `mem-${a.at}`, voice: 'Ouldeon', text: a.text });
  for (const [hero, lines] of Object.entries(BARKS)) for (const [what, t] of Object.entries(lines)) out.push({ key: `${hero}-${what}`, voice: VOICE_OF[hero], text: t });
  return out;
}
