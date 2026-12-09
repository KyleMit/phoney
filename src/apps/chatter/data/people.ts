/** Everyone in Chatter: family, toy friends and two group chats. */

export const PERSON_IDS = [
  'me',
  'mom',
  'dad',
  'grandma',
  'grandpa',
  'auntie',
  'bear',
  'bunny',
  'puppy',
  'kitty',
  'family',
  'playgroup',
] as const;

export type PersonId = (typeof PERSON_IDS)[number];
/** Every person except "me" has a chat thread. */
export type ChatId = Exclude<PersonId, 'me'>;

export interface Person {
  name: string;
  bg: string;
  /** Avatars show an emoji, or else an initial. */
  emoji?: string;
  initial?: string;
  online?: boolean;
  /** "Last active" badge on the chat row ("1h"). */
  ago?: string;
  /** Members of a group chat. */
  group?: readonly PersonId[];
}

export const PEOPLE: Record<PersonId, Person> = {
  me: { name: 'Me', emoji: '😊', bg: '#cfe2ff' },
  mom: { name: 'Mommy', initial: 'M', bg: '#ff7aa2', online: true },
  dad: { name: 'Daddy', initial: 'D', bg: '#4f8ef7', online: true },
  grandma: { name: 'Grandma', initial: 'G', bg: '#a78bfa', ago: '1h' },
  grandpa: { name: 'Grandpa', initial: 'G', bg: '#34b27b' },
  auntie: { name: 'Auntie', initial: 'A', bg: '#ffa53d', online: true },
  bear: { name: 'Bear', emoji: '🐻', bg: '#ffe2b8' },
  bunny: { name: 'Bunny', emoji: '🐰', bg: '#ffe0ec', online: true },
  puppy: { name: 'Puppy', emoji: '🐶', bg: '#fff1c2' },
  kitty: { name: 'Kitty', emoji: '🐱', bg: '#dff0ff', ago: '12m' },
  family: {
    name: 'Family Chat',
    emoji: '🏡',
    bg: '#dff3e4',
    group: ['grandma', 'grandpa', 'auntie', 'mom', 'dad'],
  },
  playgroup: {
    name: 'Playgroup',
    emoji: '🥨',
    bg: '#fde6f1',
    group: ['bunny', 'puppy', 'kitty', 'bear'],
  },
};

export const CHAT_IDS = PERSON_IDS.filter((id): id is ChatId => id !== 'me');

export const isPersonId = (x: unknown): x is PersonId =>
  typeof x === 'string' && (PERSON_IDS as readonly string[]).includes(x);

export const isChatId = (x: unknown): x is ChatId => isPersonId(x) && x !== 'me';
