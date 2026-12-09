/** Launcher search: a word -> one big emoji "result", plus related words. */

export type PicCategory = 'animals' | 'food' | 'vehicles' | 'nature' | 'things' | 'people';

export interface Pic {
  word: string;
  emoji: string;
  cat: PicCategory;
}

const SOURCE: Record<PicCategory, string> = {
  animals:
    'dog 🐶|puppy 🐶|cat 🐱|kitty 🐱|bunny 🐰|rabbit 🐰|bear 🐻|panda 🐼|lion 🦁|tiger 🐯|cow 🐮|pig 🐷|frog 🐸|monkey 🐵|chicken 🐔|penguin 🐧|bird 🐦|duck 🦆|owl 🦉|unicorn 🦄|bee 🐝|butterfly 🦋|ladybug 🐞|turtle 🐢|snake 🐍|dinosaur 🦖|octopus 🐙|crab 🦀|fish 🐠|dolphin 🐬|whale 🐳|shark 🦈|zebra 🦓|giraffe 🦒|elephant 🐘|horse 🐴|sheep 🐑|goat 🐐|fox 🦊|mouse 🐭|koala 🐨|snail 🐌|bug 🐛',
  food: 'apple 🍎|banana 🍌|grapes 🍇|strawberry 🍓|watermelon 🍉|orange 🍊|lemon 🍋|cherry 🍒|peach 🍑|pear 🍐|pineapple 🍍|carrot 🥕|corn 🌽|broccoli 🥦|bread 🍞|cheese 🧀|egg 🥚|pancake 🥞|pizza 🍕|burger 🍔|fries 🍟|hot dog 🌭|taco 🌮|noodles 🍜|rice 🍚|cookie 🍪|cake 🎂|cupcake 🧁|donut 🍩|ice cream 🍦|candy 🍬|lollipop 🍭|chocolate 🍫|milk 🥛|juice 🧃|popcorn 🍿',
  vehicles:
    'car 🚗|bus 🚌|truck 🚚|fire truck 🚒|police car 🚓|ambulance 🚑|tractor 🚜|train 🚂|airplane ✈️|plane ✈️|rocket 🚀|helicopter 🚁|boat ⛵|ship 🚢|bike 🚲|scooter 🛴|taxi 🚕|race car 🏎️|motorcycle 🏍️|garbage truck 🚛',
  nature:
    'sun ☀️|moon 🌙|star ⭐|rainbow 🌈|cloud ☁️|rain 🌧️|snow ❄️|snowman ⛄|tree 🌳|flower 🌸|sunflower 🌻|rose 🌹|leaf 🍁|cactus 🌵|mushroom 🍄|volcano 🌋|ocean 🌊|water 💧|fire 🔥|mountain ⛰️|beach 🏖️|earth 🌍|lightning ⚡',
  things:
    'ball ⚽|balloon 🎈|present 🎁|gift 🎁|party 🎉|drum 🥁|guitar 🎸|piano 🎹|book 📖|crayon 🖍️|teddy bear 🧸|kite 🪁|robot 🤖|crown 👑|hat 🎩|shoe 👟|sock 🧦|glasses 👓|umbrella ☂️|phone 📱|clock ⏰|house 🏠|castle 🏰|bed 🛏️|bath 🛁|heart ❤️|music 🎵|tent ⛺',
  people:
    'baby 👶|mommy 👩|daddy 👨|grandma 👵|grandpa 👴|princess 👸|king 🤴|firefighter 🧑‍🚒|astronaut 👩‍🚀|chef 🧑‍🍳|superhero 🦸|fairy 🧚|mermaid 🧜|santa 🎅|ghost 👻|alien 👽|clown 🤡|wave 👋|hug 🤗|happy 😀|sad 😢|silly 🤪|sleepy 😴',
};

export const CATEGORY_BG: Record<PicCategory, string> = {
  animals: '#fff1d6',
  food: '#ffe4e4',
  vehicles: '#e3efff',
  nature: '#e4f6ea',
  things: '#f1e8ff',
  people: '#ffeef6',
};

export const PICS: readonly Pic[] = (Object.keys(SOURCE) as PicCategory[]).flatMap((cat) =>
  SOURCE[cat].split('|').map((s) => {
    const i = s.lastIndexOf(' ');
    return { word: s.slice(0, i), emoji: s.slice(i + 1), cat };
  }),
);

export const TRY_WORDS: readonly string[] = [
  'puppy',
  'fire truck',
  'dinosaur',
  'rainbow',
  'banana',
  'kitty',
  'rocket',
  'cake',
];

export function picFor(word: string): Pic {
  return PICS.find((p) => p.word === word) ?? PICS[0]!;
}

/**
 * Best picture for whatever was typed. Never comes back empty for non-blank
 * input: unknown words get a deterministic picture with the same first letter.
 */
export function findPic(query: string): Pic | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const last = q.split(/\s+/).pop()!;
  const hit =
    PICS.find((p) => p.word === q) ??
    PICS.find((p) => p.word.startsWith(q)) ??
    longestContained(q) ??
    PICS.find((p) => p.word === last) ??
    PICS.find((p) => last.length > 1 && p.word.startsWith(last));
  if (hit) return hit;
  const pool = PICS.filter((p) => p.word[0] === q[0]);
  const src = pool.length ? pool : PICS;
  return src[(q.length * 7) % src.length]!;
}

/** The longest picture word inside the query ("big fire truck" → fire truck, not truck). */
function longestContained(q: string): Pic | undefined {
  let best: Pic | undefined;
  for (const p of PICS)
    if (q.includes(p.word) && p.word.length > (best?.word.length ?? 0)) best = p;
  return best;
}

/** Up to 8 other pictures from the same category (distinct emoji). */
export function relatedPics(hit: Pic): Pic[] {
  const seen = new Set([hit.emoji]);
  const out: Pic[] = [];
  for (const p of PICS) {
    if (p.cat !== hit.cat || seen.has(p.emoji)) continue;
    seen.add(p.emoji);
    out.push(p);
    if (out.length === 8) break;
  }
  return out;
}
