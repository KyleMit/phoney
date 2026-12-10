import { afterEach, describe, expect, it, vi } from 'vitest';
import { SEED_CHANNELS } from './data/channels';
import { REPLIERS } from './data/members';
import { AUTO_REACTS, REPLIES } from './data/replies';
import { buildDirectory } from './model';
import { planReply, replyNotice } from './replies';

const dir = buildDirectory(SEED_CHANNELS, []);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('planReply', () => {
  it('has the DM’s member answer a DM', () => {
    expect(planReply(dir.byId['dm-bunny']!)).toMatchObject({ who: 'bunny', reactWho: 'bunny' });
  });

  it('has one of the crew answer a channel, never “me”', () => {
    for (let i = 0; i < 40; i++) {
      const p = planReply(dir.byId.general!);
      expect(REPLIERS).toContain(p.who);
      expect(p.who).not.toBe('me');
      expect(REPLIERS).toContain(p.reactWho);
      expect(REPLIES).toContain(p.text);
      expect(AUTO_REACTS).toContain(p.react);
    }
  });

  it('uses only friends who appear in smaller channels', () => {
    for (let i = 0; i < 40; i++) {
      const p = planReply(dir.byId['art-club']!);
      expect(['bunny', 'fox']).toContain(p.who);
      expect(['bunny', 'fox']).toContain(p.reactWho);
    }
  });

  it('picks from the lists', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(planReply(dir.byId.random!)).toEqual({
      who: 'frog',
      reactWho: 'frog',
      text: REPLIES[0],
      react: AUTO_REACTS[0],
    });
  });
});

describe('replyNotice', () => {
  it('titles a channel reply with the channel', () => {
    expect(replyNotice(dir.byId['art-club']!, 'fox', 'Yay!! 🎉')).toEqual({
      title: '#art-club',
      text: 'Fox: Yay!! 🎉',
    });
  });

  it('titles a DM reply with the member', () => {
    expect(replyNotice(dir.byId['dm-owl']!, 'owl', 'Haha 😂')).toEqual({
      title: 'Owl',
      text: 'Owl: Haha 😂',
    });
  });
});
