import { describe, expect, it, vi } from 'vitest';
import { ANIMAL_REPLIES, REPLIES, REPLY_GIFS, REPLY_STICKERS } from './data/replies';
import { PEOPLE } from './data/people';
import { makeReply, planReply, replyTitle } from './replies';

/** Every Math.random() call returns `r`. */
const random = (r: number) => vi.spyOn(Math, 'random').mockReturnValue(r);

describe('planReply', () => {
  it('waits 0.7–1.4 s to type and 1.3–2.6 s more to answer', () => {
    random(0);
    expect(planReply('mom')).toEqual({
      who: null,
      reactAfter: 650,
      typingAfter: 700,
      replyAfter: 1300,
    });
    random(0.99);
    const late = planReply('mom');
    expect(late.reactAfter).toBeNull();
    expect(late.typingAfter).toBeCloseTo(1393);
    expect(late.replyAfter).toBeCloseTo(2587);
  });

  it('picks a group member to answer in a group', () => {
    random(0);
    expect(planReply('playgroup').who).toBe(PEOPLE.playgroup.group![0]);
  });
});

describe('makeReply', () => {
  it('echoes emoji when I send emoji only', () => {
    random(0.5);
    const m = makeReply('mom', null, { type: 'text', text: '👋' });
    expect(m).toMatchObject({ from: 'them', type: 'text' });
    expect(['😍', '🥰', '😂😂', '💕', '🤗', '👋👋']).toContain(m.type === 'text' && m.text);
  });

  it('sends a sticker, voice note or GIF some of the time', () => {
    random(0.1);
    expect(makeReply('mom', null, { type: 'photo' })).toMatchObject({
      type: 'sticker',
      emoji: REPLY_STICKERS[1],
    });
    random(0.2);
    expect(makeReply('mom', null, { type: 'voice' })).toMatchObject({ type: 'voice', dur: 4 });
    random(0.3);
    expect(makeReply('mom', null, null)).toMatchObject({
      type: 'gif',
      emoji: REPLY_GIFS[1]!.emoji,
      anim: REPLY_GIFS[1]!.anim,
    });
  });

  it('otherwise answers with text, in character for toy friends', () => {
    random(0.9);
    const mom = makeReply('mom', null, { type: 'text', text: 'hello' });
    expect(REPLIES).toContain(mom.type === 'text' && mom.text);
    const bear = makeReply('bear', null, { type: 'text', text: 'hello' });
    expect([...ANIMAL_REPLIES.bear!, ...REPLIES]).toContain(bear.type === 'text' && bear.text);
  });

  it('answers as the group member who is typing', () => {
    random(0.9);
    const m = makeReply('playgroup', 'puppy', { type: 'text', text: 'hi' });
    expect(m.who).toBe('puppy');
    expect([...ANIMAL_REPLIES.puppy!, ...REPLIES.slice(0, 5)]).toContain(
      m.type === 'text' && m.text,
    );
  });
});

describe('replyTitle', () => {
  it('names the chat and, in a group, who wrote', () => {
    expect(replyTitle('mom', null)).toBe('Mommy');
    expect(replyTitle('family', 'grandpa')).toBe('Family Chat · Grandpa');
  });
});
