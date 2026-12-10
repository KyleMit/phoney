import type { Channel, MemberId } from '../types';
import { MEMBERS } from './members';

export const DEFAULT_CHANNEL_LOOK = { e: '✨', bg: '#f4f4f4' };

const CHANNEL_LOOKS = {
  general: { e: '👋', bg: '#fff1c2' },
  random: { e: '🎲', bg: '#e9e3ff' },
  announcements: { e: '📣', bg: '#ffe3d3' },
  'art-club': { e: '🎨', bg: '#ffe0f0' },
  'outside-time': { e: '🌳', bg: '#dcf5d4' },
  snacks: { e: '🍎', bg: '#ffe9c7' },
  'show-and-tell': { e: '🔭', bg: '#dfe9ff' },
};

const CHANNEL_MEMBERS: Record<keyof typeof CHANNEL_LOOKS, readonly MemberId[]> = {
  general: ['bear', 'bunny', 'fox', 'panda', 'owl', 'frog', 'me'],
  random: ['frog', 'owl', 'fox', 'bunny', 'me'],
  announcements: ['owl', 'bear', 'bunny', 'fox', 'frog', 'panda', 'me'],
  'art-club': ['bunny', 'fox', 'me'],
  'outside-time': ['bear', 'fox', 'frog', 'me'],
  snacks: ['panda', 'bear', 'bunny', 'me'],
  'show-and-tell': ['owl', 'frog', 'panda', 'me'],
};

function newDm(dm: Exclude<MemberId, 'me'>): Channel {
  const { e, bg } = MEMBERS[dm];
  return { id: `dm-${dm}`, dm, e, bg, memberIds: [dm, 'me'], msgs: [] };
}

/**
 * The channels and DMs every phone starts with (prototype `CH0`), in sidebar
 * order: #channels first, then DMs. Message ids must stay unique and stable
 * (reactions the user adds are saved by id), so give new messages new ids.
 */
export const SEED_CHANNELS: readonly Channel[] = [
  {
    id: 'general',
    ...CHANNEL_LOOKS.general,
    memberIds: CHANNEL_MEMBERS.general,
    msgs: [
      { id: 'general:0', div: 'Today' },
      { id: 'general:1', who: 'bunny', text: 'Good morning everyone! ☀️', time: '8:02 AM' },
      {
        id: 'general:2',
        who: 'fox',
        text: 'Who brought the bubbles? 🫧',
        time: '8:15 AM',
        reacts: { '🙋': 3 },
      },
      { id: 'general:3', who: 'panda', text: 'Me!! They are in the red bin', time: '8:16 AM' },
    ],
  },
  {
    id: 'random',
    ...CHANNEL_LOOKS.random,
    memberIds: CHANNEL_MEMBERS.random,
    msgs: [
      { id: 'random:0', div: 'Yesterday' },
      {
        id: 'random:1',
        who: 'frog',
        text: 'Did you know frogs can jump 20 times their own length? 🐸',
        time: '4:40 PM',
      },
      { id: 'random:2', who: 'owl', text: 'Whoooa 🤯', time: '4:42 PM', reacts: { '😮': 4 } },
    ],
  },
  {
    id: 'announcements',
    ...CHANNEL_LOOKS.announcements,
    memberIds: CHANNEL_MEMBERS.announcements,
    readOnly: true,
    msgs: [
      { id: 'announcements:0', div: 'Monday' },
      {
        id: 'announcements:1',
        who: 'owl',
        text: '📣 Toy cleanup party is Friday at 3! Everyone gets a sticker.',
        time: '9:00 AM',
        card: {
          title: 'Toy Cleanup Party · Fri 3:00 PM',
          src: 'Playroom Calendar',
          e: '🧸',
          bg: 'linear-gradient(160deg,#fde68a,#fca5a5)',
        },
        reacts: { '❤️': 7 },
      },
      { id: 'announcements:2', div: 'Nov 23rd' },
      {
        id: 'announcements:3',
        who: 'bear',
        text: 'set the channel topic: Be kind, share toys, and have fun 🌈',
        time: '1:51 PM',
        reacts: { '❤️': 1 },
      },
    ],
  },
  {
    id: 'art-club',
    ...CHANNEL_LOOKS['art-club'],
    memberIds: CHANNEL_MEMBERS['art-club'],
    unread: 2,
    msgs: [
      { id: 'art-club:0', div: 'Today' },
      {
        id: 'art-club:1',
        who: 'bunny',
        text: 'Look at my rainbow painting!',
        time: '9:30 AM',
        card: {
          title: 'rainbow.png',
          src: 'Uploaded image',
          e: '🌈',
          bg: 'linear-gradient(160deg,#e0f2fe,#fbcfe8)',
        },
        reacts: { '😍': 5 },
      },
      { id: 'art-club:2', who: 'fox', text: 'So many colors!! 🎨', time: '9:34 AM' },
    ],
  },
  {
    id: 'outside-time',
    ...CHANNEL_LOOKS['outside-time'],
    memberIds: CHANNEL_MEMBERS['outside-time'],
    msgs: [
      { id: 'outside-time:0', div: 'Today' },
      { id: 'outside-time:1', who: 'bear', text: 'Puddle jumping at 10? ☔', time: '7:55 AM' },
      {
        id: 'outside-time:2',
        who: 'fox',
        text: 'Bring your boots! 🥾',
        time: '7:58 AM',
        reacts: { '👍': 2 },
      },
    ],
  },
  {
    id: 'snacks',
    ...CHANNEL_LOOKS.snacks,
    memberIds: CHANNEL_MEMBERS.snacks,
    unread: 1,
    msgs: [
      { id: 'snacks:0', div: 'Today' },
      {
        id: 'snacks:1',
        who: 'panda',
        text: 'Today’s snack: apple slices and cheese 🍎🧀',
        time: '10:05 AM',
        reacts: { '😋': 6 },
      },
    ],
  },
  {
    id: 'show-and-tell',
    ...CHANNEL_LOOKS['show-and-tell'],
    memberIds: CHANNEL_MEMBERS['show-and-tell'],
    msgs: [
      { id: 'show-and-tell:0', div: 'Friday' },
      { id: 'show-and-tell:1', who: 'owl', text: 'I brought my telescope 🔭', time: '2:10 PM' },
      { id: 'show-and-tell:2', who: 'frog', text: 'Can we look at the moon?? 🌙', time: '2:12 PM' },
    ],
  },
  {
    ...newDm('bear'),
    msgs: [
      { id: 'dm-bear:0', div: 'Today' },
      {
        id: 'dm-bear:1',
        who: 'bear',
        text: 'Want to build a block tower later? 🧱',
        time: '9:12 AM',
      },
    ],
  },
  {
    ...newDm('bunny'),
    unread: 1,
    msgs: [
      { id: 'dm-bunny:0', div: 'Today' },
      { id: 'dm-bunny:1', who: 'bunny', text: 'I saved you a carrot 🥕', time: '10:20 AM' },
    ],
  },
  {
    ...newDm('owl'),
    msgs: [
      { id: 'dm-owl:0', div: 'Yesterday' },
      { id: 'dm-owl:1', who: 'owl', text: 'Hoo hoo! Good night 🌙', time: '7:30 PM' },
    ],
  },
  newDm('fox'),
  newDm('frog'),
  newDm('panda'),
];

/** Starred until the user changes it (prototype `STARRED`). */
export const DEFAULT_STARRED: readonly string[] = ['general', 'random'];

/** The Recent sheet and the empty Search screen. */
export const RECENT_IDS: readonly string[] = ['general', 'art-club', 'snacks'];

/** A channel the user creates starts with this message from them. */
export const CREATED_TEXT = 'created this channel 🎉';
