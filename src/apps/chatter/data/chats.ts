import {
  dateLine as D,
  photoMsg,
  textMsg,
  voiceMsg,
  type NewMessage,
  type Thread,
  type Threads,
} from '../model';
import { stampHistory } from '../history';
import type { ThemeId } from './themes';
import { SCENES } from './media';
import type { PersonId } from './people';

/** The conversations Chatter starts with (before anything is sent). */

const T = textMsg;
const PH = (from: 'me' | 'them', i: number, who: PersonId | null = null) =>
  photoMsg(from, SCENES[i]!, who);

interface Head {
  theme: ThemeId;
  quick: string;
  time: string;
  ts: number;
  unread?: boolean;
  pinned?: boolean;
}

// Use one local reference time for this app load.
const SEED_NOW = Date.now();

function thread(h: Head, msgs: NewMessage[]): Thread {
  const stamped = stampHistory(
    msgs.map((m, i) => ({ ...m, id: i + 1 })),
    SEED_NOW,
  );
  const lastMine = stamped.findLast((m) => m.type !== 'date' && m.from === 'me')?.id ?? 0;
  return {
    theme: h.theme,
    quick: h.quick,
    time: h.time,
    ts: h.ts,
    unread: !!h.unread,
    pinned: !!h.pinned,
    archived: false,
    vanish: false,
    deliveredId: lastMine,
    seenId: lastMine,
    msgs: stamped,
  };
}

export function seedThreads(): Threads {
  return {
    mom: thread(
      { theme: 'lavender', quick: '💜', time: '8:02 AM', ts: 11, unread: true, pinned: true },
      [
        D('TUE AT 6:49 PM'),
        T('them', 'Did you have fun at the park today? 🛝'),
        { ...T('me', 'Yes!! We went down the big slide'), reacts: { mom: '💜' } },
        T('them', "That's my brave kiddo 🥰"),
        D('8:01 AM'),
        T('them', 'Good morning sunshine ☀️'),
        T('them', "Don't forget your snack for later 🍎"),
      ],
    ),
    dad: thread({ theme: 'classic', quick: '👍', time: 'Tue', ts: 10, pinned: true }, [
      D('TUE AT 5:12 PM'),
      T('me', 'Paper plates, cheese sticks, bananas 🍌'),
      T('them', 'Got it! Anything else? 🛒'),
      { ...T('me', 'Bubbles!!'), reacts: { dad: '❤️' } },
    ]),
    grandma: thread({ theme: 'sunset', quick: '❤️', time: '8:19 AM', ts: 9, unread: true }, [
      D('8:15 AM'),
      T('them', 'I baked cookies! 🍪'),
      T('them', 'Come over soon and we can decorate them together'),
    ]),
    playgroup: thread({ theme: 'berry', quick: '🥳', time: 'Tue', ts: 8 }, [
      D('TUE AT 3:30 PM'),
      T('them', '@Me Want to play tag tomorrow?', 'bunny'),
      T('them', 'Me me me!! 🙋', 'puppy'),
      T('them', "I'll bring the bubbles 🫧", 'kitty'),
    ]),
    family: thread({ theme: 'mint', quick: '👍', time: 'Sun', ts: 7 }, [
      D('SUN AT 11:02 AM'),
      PH('them', 0, 'grandpa'),
      T('them', 'Very cool dude 😎', 'grandpa'),
    ]),
    auntie: thread({ theme: 'classic', quick: '👍', time: 'Sun', ts: 6 }, [
      D('SUN AT 9:40 AM'),
      T('them', 'Look what I found at the beach! 🐚'),
      PH('them', 1),
    ]),
    grandpa: thread({ theme: 'classic', quick: '👍', time: 'Sat', ts: 5 }, [
      D('SAT AT 2:20 PM'),
      T('them', 'The tractor is all fixed! 🚜'),
      T('me', 'Can I drive it??'),
      T('them', "When you're a little bigger 😄"),
    ]),
    bunny: thread({ theme: 'classic', quick: '🥕', time: 'Fri', ts: 4 }, [
      D('FRI AT 4:00 PM'),
      T('them', 'Hop hop! 🐰'),
      T('them', 'Want to share my carrots? 🥕'),
    ]),
    bear: thread({ theme: 'classic', quick: '🍯', time: 'Thu', ts: 3 }, [
      D('THU AT 7:10 PM'),
      T('them', 'Bear hug!! 🤗🐻'),
    ]),
    puppy: thread({ theme: 'classic', quick: '🦴', time: 'Wed', ts: 2 }, [
      D('WED AT 10:30 AM'),
      T('them', 'Woof! 🐶'),
      voiceMsg('them', 4),
    ]),
    kitty: thread({ theme: 'classic', quick: '🐟', time: 'Mon', ts: 1 }, [
      D('MON AT 8:45 PM'),
      T('them', 'Purrrr 😺 time for a nap'),
      T('them', '😴'),
    ]),
  };
}
