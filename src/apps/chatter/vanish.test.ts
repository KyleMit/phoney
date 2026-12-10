import { expect, it } from 'vitest';
import { seedThreads } from './data/chats';
import { lastChatMsg, textMsg } from './model';
import { purgeSeenVanish, threadsReducer } from './threads';

it('keeps unseen messages and preserves id allocation when the latest seen message vanishes', () => {
  const chat = 'dad';
  const base = seedThreads();
  const enable = threadsReducer(base, { type: 'set', chat, patch: { vanish: true } });
  const sent = threadsReducer(enable, {
    type: 'add',
    chat,
    at: new Date(),
    viewing: true,
    msg: textMsg('me', 'Vanish this'),
    allowVanish: true,
  });
  const id = lastChatMsg(sent.dad)!.id;
  expect(lastChatMsg(sent.dad)).toMatchObject({ vanishing: true });
  expect(threadsReducer(sent, { type: 'leave', chat })).toBe(sent);
  const seen = threadsReducer(sent, { type: 'set', chat, patch: { seenId: id } });
  const left = threadsReducer(seen, { type: 'leave', chat });
  expect(purgeSeenVanish(seen)).toEqual(left);
  expect(left.dad.lastId).toBe(id);
  expect(left.dad.msgs.some((m) => m.id === id)).toBe(false);
  expect(left.mom).toBe(base.mom);

  const offline = threadsReducer(left, {
    type: 'add',
    chat,
    at: new Date(),
    viewing: false,
    msg: textMsg('them', 'Wait until I open it'),
    allowVanish: true,
  });
  expect(lastChatMsg(offline.dad)).toMatchObject({ vanishing: true, id: id + 1 });
  expect(threadsReducer(offline, { type: 'leave', chat })).toBe(offline);
  const opened = threadsReducer(offline, { type: 'read', chat });
  expect(threadsReducer(opened, { type: 'leave', chat })).toBe(opened);
  const viewed = threadsReducer(opened, { type: 'readVanish', chat, id: id + 1 });
  expect(
    threadsReducer(viewed, { type: 'leave', chat }).dad.msgs.some((m) => m.id === id + 1),
  ).toBe(false);
});
