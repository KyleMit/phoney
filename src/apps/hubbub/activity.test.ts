import { describe, expect, it } from 'vitest';
import { DEFAULT_ACTIVITY, activityReducer, toggleVote, voteOf, type Activity } from './activity';

const run = (...actions: Parameters<typeof activityReducer>[1][]): Activity =>
  actions.reduce(activityReducer, DEFAULT_ACTIVITY);

describe('toggleVote', () => {
  it('sets, switches and clears a vote', () => {
    expect(toggleVote(0, 1)).toBe(1);
    expect(toggleVote(1, 1)).toBe(0);
    expect(toggleVote(1, -1)).toBe(-1);
    expect(toggleVote(-1, -1)).toBe(0);
    expect(toggleVote(-1, 1)).toBe(1);
  });
});

describe('activityReducer', () => {
  it('votes on posts and comments separately, keeping the maps sparse', () => {
    const a = run({ type: 'vote', id: 1, dir: 1 }, { type: 'cvote', id: 101, dir: -1 });
    expect(voteOf(a.votes, 1)).toBe(1);
    expect(voteOf(a.votes, 101)).toBe(0);
    expect(voteOf(a.cvotes, 101)).toBe(-1);
    const b = activityReducer(a, { type: 'vote', id: 1, dir: 1 });
    expect(b.votes).toEqual({});
    expect(b.cvotes).toBe(a.cvotes);
  });

  it('awards once', () => {
    const a = run({ type: 'award', id: 2 });
    expect(a.awards).toEqual({ 2: true });
    expect(activityReducer(a, { type: 'award', id: 2 })).toBe(a);
    const c = run({ type: 'caward', id: 201 });
    expect(c.cawards).toEqual({ 201: true });
    expect(activityReducer(c, { type: 'caward', id: 201 })).toBe(c);
  });

  it('saves, unsaves and hides posts', () => {
    const a = run({ type: 'save', id: 4, on: true }, { type: 'hide', id: 5 });
    expect(a.saved).toEqual({ 4: true });
    expect(a.hidden).toEqual({ 5: true });
    expect(activityReducer(a, { type: 'save', id: 4, on: false }).saved).toEqual({});
    expect(activityReducer(a, { type: 'save', id: 4, on: true })).toEqual(a);
  });

  it('joins and leaves communities on top of the default ones', () => {
    expect(DEFAULT_ACTIVITY.joined.puppies).toBe(true);
    expect(DEFAULT_ACTIVITY.joined.snow).toBeUndefined();
    const a = run(
      { type: 'join', comm: 'snow', on: true },
      { type: 'join', comm: 'puppies', on: false },
    );
    expect(a.joined.snow).toBe(true);
    expect(a.joined.puppies).toBe(false);
    expect(a.joined.trucks).toBe(true);
  });

  it('marks inbox items read once', () => {
    const a = run({ type: 'read', id: 'i1' });
    expect(a.read).toEqual({ i1: true });
    expect(activityReducer(a, { type: 'read', id: 'i1' })).toBe(a);
  });

  it('never mutates the state it was given', () => {
    const before = structuredClone(DEFAULT_ACTIVITY);
    run({ type: 'vote', id: 1, dir: 1 }, { type: 'join', comm: 'snow', on: true });
    expect(DEFAULT_ACTIVITY).toEqual(before);
  });
});
