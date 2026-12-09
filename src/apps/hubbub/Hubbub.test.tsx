import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardOptions } from '@/shell/phone/types';
import { fakePhone, renderApp } from '@/test/renderApp';
import { makePost } from './feed';
import Hubbub from './index';

const click = (text: string) => fireEvent.click(screen.getByText(text));
const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const card = (id: number) => within(screen.getByTestId(`hb-post-${id}`));
const stored = (key: string) => JSON.parse(localStorage.getItem(`phoney:hubbub.${key}`)!).d;

/** The options of the last openKeyboard call. */
function keyboard(phone: ReturnType<typeof fakePhone>['phone']): KeyboardOptions {
  return phone.openKeyboard.mock.calls.at(-1)![0];
}

/** Types into the open keyboard field and presses its enter key. */
function typeAndEnter(phone: ReturnType<typeof fakePhone>['phone'], text: string) {
  act(() => keyboard(phone).onChange!(text));
  let result: string | void = undefined;
  act(() => {
    result = keyboard(phone).onSubmit!(text);
  });
  return result;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Hubbub', () => {
  it('votes and awards on the feed, and remembers it', () => {
    const { phone } = renderApp(Hubbub);
    fireEvent.click(card(1).getByLabelText('Upvote'));
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(phone.vibrate).toHaveBeenLastCalledWith(12);
    expect(screen.getByTestId('hb-vote-1')).toHaveTextContent('215');
    expect(screen.getByTestId('hb-vote-1')).toHaveClass('voteUp');

    fireEvent.click(card(1).getByLabelText('Downvote'));
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(screen.getByTestId('hb-vote-1')).toHaveTextContent('213');
    expect(screen.getByTestId('hb-vote-2')).toHaveTextContent('1.2k');
    expect(stored('activity').votes).toEqual({ 1: -1 });

    fireEvent.click(card(2).getByLabelText('Award'));
    expect(phone.toast).toHaveBeenLastCalledWith('You gave an award! 🏅');
    expect(card(2).getByText('🏅 Awarded')).toBeInTheDocument();
    fireEvent.click(card(2).getByLabelText('Award'));
    expect(phone.toast).toHaveBeenLastCalledWith('Already awarded 🏅');
    expect(stored('activity').awards).toEqual({ 2: true });
  });

  it('opens a post with its comments; Back returns to the feed', () => {
    const { phone, pressBack } = renderApp(Hubbub);
    expect(phone.setTone).toHaveBeenLastCalledWith('hubbub', 'dark');
    click('He finally learned to sit!! 🐶');
    const detail = within(screen.getByTestId('hb-detail'));
    expect(detail.getByText('Can we see more pictures?')).toBeInTheDocument();
    expect(screen.getByTestId('hb-comment-102')).toHaveClass('reply');
    expect(phone.setTone).toHaveBeenLastCalledWith('hubbub', 'light');

    fireEvent.click(within(screen.getByTestId('hb-comment-101')).getByLabelText('Upvote'));
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(screen.getByTestId('hb-comment-101')).toHaveTextContent('31');
    fireEvent.click(within(screen.getByTestId('hb-comment-101')).getByLabelText('Award comment'));
    expect(phone.toast).toHaveBeenLastCalledWith('Award given! 🏅');
    expect(stored('activity').cawards).toEqual({ 101: true });

    expect(pressBack('hubbub')).toBe(true);
    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(screen.getByTestId('hb-feed')).toBeInTheDocument();
    expect(phone.setTone).toHaveBeenLastCalledWith('hubbub', 'dark');
    expect(pressBack('hubbub')).toBe(false);
  });

  it('posts a comment and someone replies a little later', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { phone } = renderApp(Hubbub);
    click('Saw the moon this morning 🌙');
    fireEvent.click(screen.getByTestId('hb-composer'));
    expect(keyboard(phone)).toMatchObject({ enter: 'send', value: '' });

    expect(typeAndEnter(phone, 'Pretty moon')).toBe('');
    expect(phone.setKbValue).toHaveBeenCalledWith('');
    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(phone.toast).toHaveBeenLastCalledWith('Comment posted 💬');
    expect(screen.getByText('Pretty moon')).toBeInTheDocument();
    expect(screen.getByTestId('hb-composer')).toHaveTextContent('Join the conversation');
    expect(screen.getByTestId('hb-vote-4').nextSibling).toHaveTextContent('5');

    act(() => vi.advanceTimersByTime(2800));
    expect(phone.sound).toHaveBeenLastCalledWith('recv');
    expect(phone.notify).not.toHaveBeenCalled();
    const reply = screen.getByText('So true! 😂').closest('[data-testid^="hb-comment-"]');
    expect(reply).toHaveClass('reply');
    expect(reply).toHaveTextContent('u/sunnyday');
    expect(stored('comments')).toHaveLength(2);
  });

  it('replies to a comment with an @mention', () => {
    const { phone } = renderApp(Hubbub);
    click('Saw the moon this morning 🌙');
    fireEvent.click(within(screen.getByTestId('hb-comment-401')).getByText('Reply'));
    expect(keyboard(phone)).toMatchObject({ enter: 'send', value: '@rocketman ' });
    act(() => keyboard(phone).onChange!('@rocketman me too'));
    click('Post');
    expect(phone.openKeyboard).toHaveBeenCalledTimes(1); // Post doesn't reopen the keyboard
    const mine = screen.getByText('@rocketman me too').closest('[data-testid^="hb-comment-"]');
    expect(mine).toHaveClass('reply');
    expect(stored('comments')[0]).toMatchObject({ postId: 4, parent: 401, mine: true });
  });

  it('a reply that lands while away is a notification that opens the post', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { phone, pressBack, sendIntent } = renderApp(Hubbub);
    click('Saw the moon this morning 🌙');
    fireEvent.click(screen.getByTestId('hb-composer'));
    typeAndEnter(phone, 'Hi moon');
    pressBack('hubbub');
    act(() => vi.advanceTimersByTime(2800));
    expect(phone.notify).toHaveBeenCalledWith({
      app: 'hubbub',
      title: 'u/sunnyday replied to you',
      text: 'So true! 😂',
      intent: { post: 4 },
    });

    sendIntent({ post: 4, seq: 1 });
    expect(within(screen.getByTestId('hb-detail')).getByText('So true! 😂')).toBeInTheDocument();
  });

  it('notifies when Hubbub is in the background, and drops pending replies on unmount', () => {
    vi.useFakeTimers();
    const { phone, unmount } = renderApp(Hubbub);
    click('Saw the moon this morning 🌙');
    fireEvent.click(screen.getByTestId('hb-composer'));
    typeAndEnter(phone, 'One');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(2800));
    expect(phone.notify).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('hb-composer'));
    typeAndEnter(phone, 'Two');
    unmount();
    act(() => vi.advanceTimersByTime(5000));
    expect(phone.notify).toHaveBeenCalledTimes(1);
  });

  it('creates a post that collects upvotes', () => {
    vi.useFakeTimers();
    const { phone } = renderApp(Hubbub);
    click('Create');
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(50));
    expect(keyboard(phone)).toMatchObject({ enter: 'next', max: 90, value: '' });

    click('Post');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(phone.toast).toHaveBeenLastCalledWith('Add a title first ✏️');

    typeAndEnter(phone, 'My tower');
    expect(keyboard(phone)).toMatchObject({ max: 300, value: '' });
    act(() => keyboard(phone).onChange!('So tall'));
    expect(screen.getByTestId('hb-create-body')).toHaveTextContent('So tall');
    fireEvent.click(screen.getByTestId('hb-create-comm'));
    expect(screen.getByTestId('hb-create-comm')).toHaveTextContent('h/bigtrucks');
    click('Add picture');
    expect(screen.getByText('Change picture')).toBeInTheDocument();
    expect(screen.getByText('🐶')).toBeInTheDocument();

    click('Post');
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(phone.toast).toHaveBeenLastCalledWith('Posted to h/bigtrucks! 🎉');
    const [post] = stored('posts');
    expect(post).toMatchObject({ c: 'trucks', title: 'My tower', body: 'So tall', e: '🐶' });
    const first = screen.getByTestId('hb-feed').querySelector('[data-testid^="hb-post-"]');
    expect(first).toHaveTextContent('My tower');
    expect(first).toHaveTextContent('h/bigtrucks');

    act(() => vi.advanceTimersByTime(1800 * 20));
    const votes = stored('posts')[0].votes;
    expect(votes).toBeGreaterThanOrEqual(14);
    expect(votes).toBeLessThanOrEqual(40);
    expect(screen.getByTestId(`hb-vote-${post.id}`)).toHaveTextContent(String(votes));
  });

  it('Back from Create closes its keyboard and posts nothing', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Hubbub);
    click('Create');
    act(() => vi.advanceTimersByTime(50));
    act(() => keyboard(phone).onChange!('Nope'));
    expect(pressBack('hubbub')).toBe(true);
    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(screen.getByTestId('hb-feed')).toBeInTheDocument();
    expect(localStorage.getItem('phoney:hubbub.posts')).toBeNull();
  });

  it('searches, and Back from a result returns to the results', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Hubbub);
    click('Search Hubbub');
    act(() => vi.advanceTimersByTime(40));
    expect(keyboard(phone)).toMatchObject({ enter: 'search', max: 30, value: '' });
    expect(screen.getByText('Trending today')).toBeInTheDocument();

    act(() => keyboard(phone).onChange!('zzz'));
    expect(screen.getByText('No results for "zzz" 🔍')).toBeInTheDocument();
    act(() => keyboard(phone).onChange!('dino'));
    expect(screen.getAllByText('h/dinosaurs')).toHaveLength(2); // the community, and a post's
    click('T-Rex vs Triceratops. Who wins?');
    expect(screen.getByTestId('hb-detail')).toBeInTheDocument();

    expect(pressBack('hubbub')).toBe(true);
    expect(screen.getByTestId('hb-search')).toHaveTextContent('dino');
    expect(screen.getByText('T-Rex vs Triceratops. Who wins?')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(100));
    expect(phone.openKeyboard).toHaveBeenCalledTimes(1); // no keyboard when coming back

    fireEvent.click(screen.getAllByText('h/dinosaurs')[0]!);
    expect(screen.getByText('910k members · 2.3k online')).toBeInTheDocument();
    expect(pressBack('hubbub')).toBe(true);
    expect(screen.getByText('For You')).toBeInTheDocument();
  });

  it('a trending topic searches its word', () => {
    vi.useFakeTimers();
    const { phone } = renderApp(Hubbub);
    click('Search Hubbub');
    click('🦕 dinosaur facts');
    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(screen.getByTestId('hb-search')).toHaveTextContent('dinosaur');
    expect(screen.getByText('T-Rex vs Triceratops. Who wins?')).toBeInTheDocument();
  });

  it('joins a community from the drawer; Following shows it', () => {
    const { phone, pressBack } = renderApp(Hubbub);
    click('Following');
    expect(screen.queryByText('First snowman of the year ☃️')).toBeNull();
    expect(screen.queryByText('Shop Now')).toBeNull();

    tap('Communities');
    expect(phone.sound).toHaveBeenLastCalledWith('swipe');
    expect(pressBack('hubbub')).toBe(true);
    expect(screen.queryByTestId('hb-drawer')).toBeNull();
    tap('Communities');
    click('h/snowdays');
    expect(phone.setTone).toHaveBeenLastCalledWith('hubbub', 'light');
    click('Join');
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(phone.toast).toHaveBeenLastCalledWith('Joined h/snowdays 🎉');
    expect(screen.getByText('Joined')).toBeInTheDocument();
    expect(stored('activity').joined).toMatchObject({ snow: true, puppies: true });

    expect(pressBack('hubbub')).toBe(true);
    expect(screen.getByText('First snowman of the year ☃️')).toBeInTheDocument();
    expect(pressBack('hubbub')).toBe(true); // Following -> For You
    expect(screen.getByText('Shop Now')).toBeInTheDocument();
  });

  it('the ⋮ sheet saves, hides and reports; the share sheet shares', () => {
    const { phone, pressBack } = renderApp(Hubbub);
    fireEvent.click(card(1).getByLabelText('More options'));
    expect(screen.getByTestId('hb-sheet')).toHaveTextContent('Report');
    expect(pressBack('hubbub')).toBe(true);
    expect(screen.queryByTestId('hb-sheet')).toBeNull();

    fireEvent.click(card(1).getByLabelText('More options'));
    click('Save');
    expect(phone.toast).toHaveBeenLastCalledWith('Saved ⭐');
    fireEvent.click(card(1).getByLabelText('More options'));
    click('Unsave');
    expect(phone.toast).toHaveBeenLastCalledWith('Removed from saved');
    fireEvent.click(card(1).getByLabelText('More options'));
    click('Report');
    expect(phone.toast).toHaveBeenLastCalledWith('Thanks for letting us know 💛');

    fireEvent.click(card(2).getByLabelText('Share'));
    click('Grandma');
    expect(phone.toast).toHaveBeenLastCalledWith('Shared with Grandma 💬');
    expect(screen.queryByTestId('hb-sheet')).toBeNull();

    fireEvent.click(card(1).getByLabelText('More options'));
    click('Hide');
    expect(phone.toast).toHaveBeenLastCalledWith('Post hidden 🙈');
    expect(screen.queryByTestId('hb-post-1')).toBeNull();
    expect(stored('activity').hidden).toEqual({ 1: true });
  });

  it('hiding the open post goes back', () => {
    const { phone } = renderApp(Hubbub);
    click('Box > expensive cat bed');
    tap('More options');
    click('Hide');
    expect(phone.sound).toHaveBeenLastCalledWith('swipe');
    expect(screen.queryByTestId('hb-detail')).toBeNull();
    expect(screen.queryByText('Box > expensive cat bed')).toBeNull();
  });

  it('Inbox: the badge counts unread items; opening one marks it read', () => {
    const { pressBack } = renderApp(Hubbub);
    expect(screen.getByText('Inbox').parentElement).toHaveTextContent('2');
    click('Inbox');
    click('Your post got 50 upvotes!');
    expect(
      within(screen.getByTestId('hb-detail')).getByText('Saw the moon this morning 🌙'),
    ).toBeInTheDocument();
    pressBack('hubbub');
    expect(screen.getByTestId('hb-inbox')).toBeInTheDocument();
    expect(screen.getAllByText('Inbox')[1]!.parentElement).toHaveTextContent('1');
    click('Welcome to Hubbub!');
    expect(screen.getByTestId('hb-drawer')).toBeInTheDocument();
    expect(stored('activity').read).toEqual({ i2: true, i4: true });
  });

  it('the You tab lists my saved posts, and ignores corrupt ones', () => {
    const post = makePost({ c: 'space', title: 'Rocket!', body: '', scene: 5 }, 9000, 9000);
    localStorage.setItem('phoney:hubbub.posts', JSON.stringify({ v: 1, d: [post] }));
    const first = renderApp(Hubbub);
    click('You');
    expect(screen.getByText('Rocket!')).toBeInTheDocument();
    expect(screen.getByText('h/space · 1 upvotes')).toBeInTheDocument();
    expect(screen.getByText('1.3k')).toBeInTheDocument(); // karma 1240 + 12
    click('Edit profile');
    expect(first.phone.toast).toHaveBeenLastCalledWith('Looking great! 🦊');
    first.unmount();

    localStorage.setItem('phoney:hubbub.posts', JSON.stringify({ v: 1, d: [{ id: 'x' }] }));
    renderApp(Hubbub);
    click('You');
    expect(screen.getByText('No posts yet. Tap Create to share something! ✨')).toBeInTheDocument();
  });
});
