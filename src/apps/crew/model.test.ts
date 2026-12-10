import { describe, expect, it } from 'vitest';
import { ATTACHMENTS } from './data/attachments';
import { DEFAULT_STARRED, SEED_CHANNELS } from './data/channels';
import {
  MAX_SENT,
  addReaction,
  appendSent,
  buildDirectory,
  bumpUnread,
  channelEntries,
  channelMeta,
  channelSlug,
  channelTitle,
  composeTargets,
  dmRows,
  fmtTime,
  hasMine,
  homeSections,
  lastMessage,
  markRead,
  newMessage,
  pictureMessages,
  reactionChips,
  seedUnread,
  toggleId,
  toggleMine,
  typedChannelName,
} from './model';
import type { Message, SectionsOpen } from './types';

const ALL_OPEN: SectionsOpen = { starred: true, channels: true, dms: true };
const dir = buildDirectory(SEED_CHANNELS, []);
const msg = (id: string, text = 'hi'): Message => ({ id, who: 'me', text, time: '9:00 AM' });

describe('fmtTime', () => {
  it.each([
    [0, 5, '12:05 AM'],
    [9, 30, '9:30 AM'],
    [12, 0, '12:00 PM'],
    [23, 59, '11:59 PM'],
  ])('%i:%i -> %s', (h, m, want) => {
    expect(fmtTime(new Date(2026, 11, 9, h, m))).toBe(want);
  });
});

describe('newMessage', () => {
  it('stamps the time and never repeats an id', () => {
    const at = new Date(2026, 11, 9, 14, 7);
    const a = newMessage('me', 'hi', at);
    const b = newMessage('bear', 'yo', at);
    expect(a).toMatchObject({ who: 'me', text: 'hi', time: '2:07 PM', at: at.getTime() });
    expect(a.id).not.toBe(b.id);
  });
});

describe('buildDirectory', () => {
  it('lists #channels then the user’s, and DMs apart', () => {
    const d = buildDirectory(SEED_CHANNELS, [{ id: 'blocks', created: '1:00 PM' }]);
    expect(d.channels).toEqual([
      'general',
      'random',
      'announcements',
      'art-club',
      'outside-time',
      'snacks',
      'show-and-tell',
      'blocks',
    ]);
    expect(d.dms).toEqual(['dm-bear', 'dm-bunny', 'dm-owl', 'dm-fox', 'dm-frog', 'dm-panda']);
    expect(d.byId.blocks).toMatchObject({ memberIds: ['me'] });
    expect(channelEntries(d.byId.blocks!, undefined)).toEqual([
      { id: 'blocks:0', div: 'Today' },
      { id: 'blocks:1', who: 'me', text: 'created this channel 🎉', time: '1:00 PM' },
    ]);
  });

  it('ignores an added channel that shadows a seed one', () => {
    const d = buildDirectory(SEED_CHANNELS, [{ id: 'general', created: '1:00 PM' }]);
    expect(d.channels.filter((id) => id === 'general')).toHaveLength(1);
    expect(d.byId.general!.memberIds).toHaveLength(7);
  });
});

describe('names', () => {
  it('titles channels with # and DMs by member', () => {
    expect(channelTitle(dir.byId.general!)).toBe('#general');
    expect(channelTitle(dir.byId['dm-bear']!)).toBe('Bear');
    expect(channelMeta(dir.byId.announcements!)).toBe('7 members');
    expect(channelMeta(dir.byId['dm-owl']!)).toBe('Active now');
  });

  it('turns typing into a channel name', () => {
    expect(typedChannelName('Toy  Box')).toBe('toy-box');
    expect(channelSlug('Toy Box!')).toBe('toy-box');
    expect(channelSlug(' -My Fort- ')).toBe('my-fort');
    expect(channelSlug('🧸!!')).toBe('');
  });
});

describe('homeSections', () => {
  it('matches the prototype by default', () => {
    const [starred, channels, dms] = homeSections(dir, DEFAULT_STARRED, ALL_OPEN, {});
    expect(starred!.items.map((i) => i.id)).toEqual(['general', 'random']);
    expect(starred!.canAdd).toBe(false);
    expect(channels!.items.map((i) => i.id)).toEqual([
      'announcements',
      'art-club',
      'outside-time',
      'snacks',
      'show-and-tell',
    ]);
    expect(channels!.canAdd).toBe(true);
    expect(dms!.items.map((i) => i.name)).toEqual([
      'Bear',
      'Bunny',
      'Owl',
      'Fox',
      'Froggy',
      'Panda',
    ]);
    expect(channels!.items[0]).toMatchObject({ e: '📣', bg: '#ffe3d3' });
    expect(dms!.items[0]!.e).toBe('🐻');
  });

  it('moves starred channels and DMs into Starred, in starring order', () => {
    const [starred, channels, dms] = homeSections(
      dir,
      ['snacks', 'dm-owl', 'gone'],
      { ...ALL_OPEN, dms: false },
      { snacks: 2 },
    );
    expect(starred!.items.map((i) => [i.id, i.unread])).toEqual([
      ['snacks', 2],
      ['dm-owl', 0],
    ]);
    expect(channels!.items.map((i) => i.id)).toContain('general');
    expect(channels!.items.map((i) => i.id)).not.toContain('snacks');
    expect(dms!.items.map((i) => i.id)).toEqual([
      'dm-bear',
      'dm-bunny',
      'dm-fox',
      'dm-frog',
      'dm-panda',
    ]);
    expect(dms!.open).toBe(false);
  });

  it('omits empty Starred and leaves only unread rows visible when collapsed', () => {
    const sections = homeSections(
      dir,
      ['gone'],
      { starred: false, channels: false, dms: false },
      { 'art-club': 2, 'dm-bunny': 1, snacks: 1 },
    );
    expect(sections.map((s) => s.key)).toEqual(['channels', 'dms']);
    expect(
      sections.map((s) => s.items.filter((item) => item.visible).map((item) => item.id)),
    ).toEqual([['art-club', 'snacks'], ['dm-bunny']]);
  });
});

describe('composeTargets', () => {
  it('lists starred first and skips read-only channels', () => {
    const d = buildDirectory(SEED_CHANNELS, [{ id: 'blocks', created: '1:00 PM' }]);
    const ids = composeTargets(d, ['announcements', 'random']);
    expect(ids[0]).toBe('random');
    expect(ids).not.toContain('announcements');
    expect(ids).toContain('blocks');
    expect(ids.at(-1)).toBe('dm-panda');
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('sent log', () => {
  it('appends per channel and keeps the newest MAX_SENT', () => {
    let s = appendSent({}, 'general', msg('a'));
    s = appendSent(s, 'random', msg('b'));
    expect(s.general!.map((m) => m.id)).toEqual(['a']);
    for (let i = 0; i < MAX_SENT + 5; i++) s = appendSent(s, 'general', msg(`x${i}`));
    expect(s.general).toHaveLength(MAX_SENT);
    expect(s.general!.at(-1)!.id).toBe(`x${MAX_SENT + 4}`);
    expect(s.random).toHaveLength(1);
  });

  it('adds a reaction to a sent message only', () => {
    const s = appendSent({}, 'general', msg('a'));
    const r = addReaction(s, 'general', 'a', '🎉');
    expect(r.general![0]!.reacts).toEqual({ '🎉': 1 });
    expect(addReaction(s, 'general', 'zzz', '🎉')).toBe(s);
    expect(addReaction(s, 'random', 'a', '🎉')).toBe(s);
  });

  it('separates seed and sent messages and changes dividers at local midnight', () => {
    const ch = dir.byId.random!;
    const now = new Date(2026, 11, 10, 9);
    const first = newMessage('me', 'before', new Date(2026, 11, 9, 23, 59));
    const second = newMessage('me', 'after', new Date(2026, 11, 10, 0, 1));
    const third = newMessage('fox', 'hi', now);
    expect(channelEntries(ch, [first, second, third], now)).toEqual([
      ...ch.msgs,
      { id: 'random:d:20261209', div: 'Yesterday' },
      first,
      { id: 'random:d:20261210', div: 'Today' },
      second,
      third,
    ]);
    expect(channelEntries(ch, [msg('legacy')], now).at(-2)).toEqual({
      id: 'random:d:20261210',
      div: 'Today',
    });
  });

  it('supports a user channel whose name is an inherited object key', () => {
    const d = buildDirectory(SEED_CHANNELS, [{ id: 'constructor', created: '1:00 PM' }]);
    expect(d.byId.constructor).toMatchObject({ id: 'constructor' });
    expect(appendSent({}, 'constructor', msg('a'))['constructor']).toEqual([msg('a')]);
    expect(bumpUnread({}, 'constructor')['constructor']).toBe(1);
  });

  it('lists newest sent pictures before seed pictures regardless of directory order', () => {
    const [photo, drawing] = ATTACHMENTS;
    const a = { ...msg('photo'), at: 3, card: photo!.cards[0] };
    const b = { ...msg('drawing'), at: 8, card: drawing!.cards[0] };
    expect(
      pictureMessages(dir, { general: [a], snacks: [msg('text'), b] }).map(
        ({ channel, message }) => [channel.id, message.id],
      ),
    ).toEqual([
      ['snacks', 'drawing'],
      ['general', 'photo'],
      ['announcements', 'announcements:1'],
      ['art-club', 'art-club:1'],
    ]);
  });

  it('finds the last message after the seed', () => {
    const ch = dir.byId['dm-bear']!;
    expect(lastMessage(ch, undefined)?.text).toBe('Want to build a block tower later? 🧱');
    expect(lastMessage(ch, [msg('a', 'yes!')])?.text).toBe('yes!');
    expect(channelEntries(ch, [])).toBe(ch.msgs);
  });
});

describe('reactions', () => {
  it('adds the user’s reaction to the count, in the order added', () => {
    expect(reactionChips({ '🙋': 3 }, undefined)).toEqual([{ e: '🙋', n: 3, mine: false }]);
    expect(reactionChips({ '🙋': 3 }, ['👍', '🙋'])).toEqual([
      { e: '🙋', n: 4, mine: true },
      { e: '👍', n: 1, mine: true },
    ]);
    expect(reactionChips(undefined, undefined)).toEqual([]);
  });

  it('toggles a reaction on and off', () => {
    let m = toggleMine({}, 'general:1', '❤️');
    expect(hasMine(m, 'general:1', '❤️')).toBe(true);
    m = toggleMine(m, 'general:1', '👍');
    expect(m['general:1']).toEqual(['❤️', '👍']);
    m = toggleMine(m, 'general:1', '❤️');
    expect(m['general:1']).toEqual(['👍']);
    m = toggleMine(m, 'general:1', '👍');
    expect(m).toEqual({});
  });

  it('toggles ids in a list', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
  });
});

describe('unread', () => {
  it('starts from the seed, clears on open and counts replies', () => {
    const u = seedUnread(SEED_CHANNELS);
    expect(u).toEqual({ 'art-club': 2, snacks: 1, 'dm-bunny': 1 });
    const read = markRead(u, 'snacks');
    expect(read).toEqual({ 'art-club': 2, 'dm-bunny': 1 });
    expect(markRead(read, 'snacks')).toBe(read);
    expect(bumpUnread(bumpUnread(read, 'random'), 'random').random).toBe(2);
  });

  it('builds the DMs tab from the last message', () => {
    const now = new Date(2026, 11, 10, 14);
    const sent = { 'dm-owl': [newMessage('me', 'Night night', new Date(2026, 11, 10, 13))] };
    const rows = dmRows(dir, sent, { 'dm-bunny': 2 }, now);
    expect(rows.map((r) => [r.member.name, r.sub, r.time, r.unread])).toEqual([
      ['Owl', 'You: Night night', '1:00 PM', 0],
      ['Bunny', 'I saved you a carrot 🥕', '10:20 AM', 2],
      ['Bear', 'Want to build a block tower later? 🧱', '9:12 AM', 0],
      ['Fox', '👋 Say hi', '', 0],
      ['Froggy', '👋 Say hi', '', 0],
      ['Panda', '👋 Say hi', '', 0],
    ]);
    expect(dmRows(dir, {}, {}, now).find((r) => r.id === 'dm-owl')?.time).toBe('Yesterday');
    const morning = new Date(2026, 11, 10, 8);
    expect(
      dmRows(
        dir,
        { 'dm-owl': [newMessage('me', 'Good morning', morning)] },
        {},
        new Date(2026, 11, 10, 8, 1),
      )
        .slice(0, 3)
        .map((row) => row.id),
    ).toEqual(['dm-owl', 'dm-bunny', 'dm-bear']);
  });
});
