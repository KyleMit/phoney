/**
 * Chatter's actions: the prototype logic class's methods, as plain functions
 * over React state setters. Created once per app (see useChatter), so the
 * screens get stable handlers. Async work (auto-replies) reads the
 * synchronous mirrors kept here, never stale render values.
 */
import type { Dispatch, SetStateAction } from 'react';
import type { PhoneRect } from '@/shell/layers/placement';
import type { Intent, PhoneServices, RichAction } from '@/shell/phone/types';
import type { useTimeouts } from '@/lib/timers';
import { PEOPLE, isChatId, type ChatId, type PersonId } from './data/people';
import type { ThemeId } from './data/themes';
import { SCENES } from './data/media';
import { EFFECT_TEXT, type EffectKind, type TrayKind } from './data/effects';
import { STORIES, type StoryOwner } from './data/stories';
import { storyOrder, type StoryPos } from './stories';
import type { MenuToggles, Tab } from './data/list';
import {
  bigMsg,
  diceMsg,
  emojiOnly,
  gifMsg,
  photoMsg,
  preview,
  stickerMsg,
  textMsg,
  voiceMsg,
  waveMsg,
  type NewChatMsg,
  type Sent,
  type Threads,
} from './model';
import { threadsReducer, type ThreadAction } from './threads';
import { makeReply, pickAutoReact, planReply, replyTitle } from './replies';
import {
  EFFECT_MS,
  STATIC_EFFECT_MS,
  makeParticles,
  rollDie,
  standaloneEffect,
  type Particle,
} from './effects';
import { draftsStore, isMutedNow, type Muted, type MuteUntil } from './store';
import { waveDay, type Waved } from './waves';

export type Route =
  | { screen: 'list' }
  | { screen: 'compose' }
  | { screen: 'thread'; chat: ChatId; intentSeq?: number; focusId?: number; editTheme?: true };

export interface ListState {
  tab: Tab;
  peopleSeen: boolean;
  archive: boolean;
  searching: boolean;
  q: string;
  /** The search keyboard is open (caret shows). */
  qFocus: boolean;
}

export interface CamState {
  /** Scene in the viewfinder. */
  i: number;
  /** Last photo sent (gallery thumbnail), if any. */
  last: number | null;
  flash: boolean;
}

export interface EffectState {
  kind: EffectKind;
  chat: ChatId;
  items: Particle[];
  key: number;
}

/** `key` remounts the viewer each time a story is opened. */
export interface StoryState {
  owner: StoryOwner;
  key: number;
  order: readonly StoryOwner[];
  origin?: PhoneRect;
}

/** Chat -> whose avatar shows the typing dots. */
export type Typing = Partial<Record<ChatId, PersonId>>;

export interface ChatterIntent {
  chat?: string;
  /** A message from them to add on arrival. */
  msg?: string;
}

export type Seen = Partial<Record<StoryOwner, true>>;

const LIST: Route = { screen: 'list' };
const COMPOSE: Route = { screen: 'compose' };
export const LIST_START: ListState = {
  tab: 'chats',
  peopleSeen: false,
  archive: false,
  searching: false,
  q: '',
  qFocus: false,
};
export const CAM_START: CamState = { i: 0, last: null, flash: false };

export interface Setters {
  setThreads: Dispatch<SetStateAction<Threads>>;
  setMuted: Dispatch<SetStateAction<Muted>>;
  setMenu: Dispatch<SetStateAction<MenuToggles>>;
  setRoute: Dispatch<SetStateAction<Route>>;
  setList: Dispatch<SetStateAction<ListState>>;
  setTyping: Dispatch<SetStateAction<Typing>>;
  setStory: Dispatch<SetStateAction<StoryState | null>>;
  setSeen: Dispatch<SetStateAction<Seen>>;
  setWaved: Dispatch<SetStateAction<Waved>>;
  setAlertsRead: Dispatch<SetStateAction<boolean>>;
  setEffect: Dispatch<SetStateAction<EffectState | null>>;
  setCam: Dispatch<SetStateAction<CamState>>;
}

export function createActions(
  phone: PhoneServices,
  timers: ReturnType<typeof useTimeouts>,
  initialMuted: Muted,
  initialMenu: MenuToggles,
  initialWaves: Waved,
  s: Setters,
) {
  // Synchronous mirrors of state that async callbacks (auto-replies) must see.
  let route: Route = LIST;
  let tab: Tab = 'chats';
  let lastChat: ChatId | undefined;
  let muted = initialMuted;
  let menu = initialMenu;
  let waved = initialWaves;
  const drafts = draftsStore.get();
  let draftTimer: ReturnType<typeof setTimeout> | undefined;
  const flushDrafts = () => {
    if (draftTimer === undefined) return;
    timers.clear(draftTimer);
    draftTimer = undefined;
    draftsStore.set(drafts);
  };
  const pending = new Map<ChatId, ReturnType<typeof setTimeout>[]>();
  let effectTimer: ReturnType<typeof setTimeout> | undefined;
  let effectKey = 0;
  let storyKey = 0;
  let seen: Seen = {};

  const leaveAlerts = () => {
    if (tab === 'alerts') s.setAlertsRead(true);
  };
  const clearEffect = () => {
    timers.clear(effectTimer);
    s.setEffect(null);
  };
  const leaveConversation = () => {
    if (route.screen !== 'thread') return;
    dispatch({ type: 'leave', chat: route.chat });
    clearEffect();
  };
  const go = (r: Route) => {
    if (r.screen !== 'list') leaveAlerts();
    flushDrafts();
    if (route.screen === 'thread' && (r.screen !== 'thread' || r.chat !== route.chat)) {
      leaveConversation();
    }
    route = r;
    s.setRoute(r);
  };
  const viewing = (chat: ChatId) =>
    route.screen === 'thread' && route.chat === chat && phone.isActive('chatter');
  const dispatch = (a: ThreadAction) => s.setThreads((t) => threadsReducer(t, a));
  const addMsg = (chat: ChatId, msg: NewChatMsg, isViewing = viewing(chat), quoteLast = false) =>
    dispatch({
      type: 'add',
      chat,
      msg,
      at: new Date(),
      viewing: isViewing,
      quoteLast,
      allowVanish: menu.vanish,
    });
  const setTyping = (chat: ChatId, who: PersonId | null) =>
    s.setTyping((t) => {
      if ((t[chat] ?? null) === who) return t;
      const next = { ...t };
      if (who) next[chat] = who;
      else delete next[chat];
      return next;
    });

  /** Schedules their reaction, typing dots and answer (replacing any pending one). */
  const reply = (chat: ChatId, sent: Sent | null) => {
    pending.get(chat)?.forEach(timers.clear);
    setTyping(chat, null);
    const plan = planReply(chat);
    const ids: ReturnType<typeof setTimeout>[] = [];
    pending.set(chat, ids);
    const reader = plan.who ?? chat;
    ids.push(timers.set(() => dispatch({ type: 'receipt', chat }), 180));
    if (plan.reactAfter !== null) {
      const react = () => {
        dispatch({ type: 'reactLast', chat, who: plan.who ?? chat, emoji: pickAutoReact() });
        if (menu.notif && viewing(chat) && !isMutedNow(muted, chat)) phone.sound('tap');
      };
      ids.push(timers.set(react, plan.reactAfter));
    }
    const answer = () => {
      const m = makeReply(chat, plan.who, sent);
      const here = viewing(chat);
      setTyping(chat, null);
      addMsg(chat, m, here, Boolean(sent) && Math.random() < 0.25);
      if (isMutedNow(muted, chat)) return;
      if (here) {
        if (menu.notif) phone.sound('recv');
      } else {
        const title = replyTitle(chat, plan.who);
        phone.notify({
          app: 'chatter',
          title,
          text: preview(m),
          intent: { chat },
          ...(menu.notif ? {} : { silent: true }),
        });
      }
    };
    const typing = () => {
      dispatch({ type: 'receipt', chat, readers: [reader] });
      const others = PEOPLE[chat].group?.filter((id) => id !== reader);
      if (others?.length) {
        ids.push(
          timers.set(() => {
            dispatch({ type: 'receipt', chat, readers: others });
          }, 850),
        );
      }
      setTyping(chat, reader);
      ids.push(timers.set(answer, plan.replyAfter));
    };
    ids.push(timers.set(typing, plan.typingAfter));
  };

  /** Adds my message and (unless `sent` is null) sets up their answer. */
  const send = (chat: ChatId, msg: NewChatMsg, sent: Sent | null) => {
    addMsg(chat, msg);
    if (sent) reply(chat, sent);
  };

  const showEffect = (chat: ChatId, kind: EffectKind) => {
    timers.clear(effectTimer);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    s.setEffect({ chat, kind, items: reducedMotion ? [] : makeParticles(kind), key: ++effectKey });
    effectTimer = timers.set(() => s.setEffect(null), reducedMotion ? STATIC_EFFECT_MS : EFFECT_MS);
  };

  const openThread = (
    chat: ChatId,
    options: { intentSeq?: number; focusId?: number; editTheme?: true } = {},
  ) => {
    phone.closeKeyboard();
    dispatch({ type: 'read', chat });
    lastChat = chat;
    go({ screen: 'thread', chat, ...options });
    s.setList((l) => ({ ...l, searching: false, q: '', qFocus: false }));
  };
  const toList = () => {
    phone.closeKeyboard();
    go(LIST);
  };
  const changeTab = (next: Tab) => {
    if (next !== tab) leaveAlerts();
    tab = next;
    phone.closeKeyboard();
    s.setList((l) => ({
      ...l,
      tab: next,
      peopleSeen: l.peopleSeen || next === 'people',
      archive: false,
      searching: false,
      q: '',
      qFocus: false,
    }));
  };
  const markSeen = (owner: StoryOwner) => {
    if (seen[owner]) return;
    seen = { ...seen, [owner]: true };
    s.setSeen(seen);
  };

  return {
    openChat: (chat: ChatId) => openThread(chat),
    openAlert(chat: ChatId, focusId: number) {
      dispatch({ type: 'reconcileAlert', chat, id: focusId });
      openThread(chat, { focusId });
    },
    toList,
    leaveConversation,
    readConversation() {
      if (route.screen === 'thread' && viewing(route.chat)) {
        dispatch({ type: 'read', chat: route.chat });
      }
    },
    readVanish(chat: ChatId, id: number) {
      dispatch({ type: 'readVanish', chat, id });
    },
    goBack() {
      phone.sound('nav');
      toList();
    },
    openCompose() {
      phone.sound('tap');
      go(COMPOSE);
    },

    /* ---------- list ---------- */
    setTab(next: Tab) {
      phone.sound('tap');
      changeTab(next);
    },
    /** Back from another tab: no sound, like the prototype. */
    resetTab: () => changeTab('chats'),
    setArchive(archive: boolean) {
      s.setList((list) => ({ ...list, archive }));
    },
    startSearch(q: string) {
      phone.sound('tap');
      phone.openKeyboard({
        value: q,
        enter: 'search',
        max: 30,
        onChange: (v) => s.setList((l) => ({ ...l, q: v })),
        onSubmit: (v) => {
          phone.closeKeyboard();
          return v;
        },
        onClose: () => s.setList((l) => ({ ...l, qFocus: false })),
      });
      s.setList((l) => ({ ...l, searching: true, qFocus: true }));
    },
    clearSearch() {
      phone.setKbValue('');
      s.setList((l) => ({ ...l, q: '' }));
    },
    stopSearch() {
      phone.closeKeyboard();
      s.setList((l) => ({ ...l, searching: false, q: '', qFocus: false }));
    },
    setChatListState(
      chat: ChatId,
      patch: Partial<Pick<Threads[ChatId], 'pinned' | 'unread' | 'archived'>>,
    ) {
      dispatch({ type: 'set', chat, patch });
    },
    wave(id: ChatId) {
      const day = waveDay(new Date());
      if (waved[id] === day) return false;
      phone.sound('pop');
      phone.vibrate(15);
      waved = { ...waved, [id]: day };
      s.setWaved(waved);
      send(id, waveMsg('me'), { type: 'wave' });
      return true;
    },
    toggleMenu(key: keyof MenuToggles) {
      phone.sound('toggle');
      menu = { ...menu, [key]: !menu[key] };
      s.setMenu(menu);
    },
    tapToast(text: string) {
      phone.sound('tap');
      phone.toast(text);
    },

    /* ---------- thread ---------- */
    getDraft: (chat: ChatId) => drafts[chat] ?? '',
    setDraft(chat: ChatId, value: string) {
      if ((drafts[chat] ?? '') === value) return;
      if (value) drafts[chat] = value;
      else delete drafts[chat];
      timers.clear(draftTimer);
      draftTimer = timers.set(flushDrafts, 300);
      if (!value) flushDrafts();
    },
    flushDrafts,
    sendText(chat: ChatId, text: string, replyTo?: number) {
      const t = text.trim();
      if (!t) return;
      const effect = standaloneEffect(t);
      send(chat, { ...textMsg('me', t), replyTo, effect }, { type: 'text', text: t });
      if (effect) showEffect(chat, effect);
      phone.sound('pop');
      phone.vibrate(15);
    },
    sendRich(chat: ChatId, a: RichAction, replyTo?: number) {
      const msg =
        a.type === 'gif'
          ? gifMsg('me', { emoji: a.emoji, anim: a.anim ?? 'none', bg: a.bg ?? '' })
          : stickerMsg('me', a.emoji);
      send(chat, { ...msg, replyTo }, { type: a.type, text: a.emoji });
      phone.sound('pop');
    },
    sendQuick(chat: ChatId, quick: string, replyTo?: number, scale?: number) {
      const effect = standaloneEffect(quick);
      send(chat, { ...bigMsg('me', quick, scale), replyTo, effect }, { type: 'text', text: quick });
      if (effect) showEffect(chat, effect);
      phone.sound('pop');
      phone.vibrate(20);
    },
    sendPhoto(chat: ChatId, i: number, replyTo?: number) {
      s.setCam((c) => ({ ...c, last: i }));
      send(chat, { ...photoMsg('me', SCENES[i]!), replyTo }, { type: 'photo' });
      phone.sound('pop');
    },
    sendVoice(chat: ChatId, secs: number, replyTo?: number) {
      send(chat, { ...voiceMsg('me', secs), replyTo }, { type: 'voice' });
      phone.sound('pop');
    },
    trayEffect(chat: ChatId, kind: TrayKind, replyTo?: number) {
      if (kind === 'dice') {
        send(chat, { ...diceMsg('me', rollDie()), replyTo }, { type: 'dice', text: 'dice' });
        phone.sound('coin');
      } else if (kind === 'hug') {
        send(chat, { ...stickerMsg('me', '🤗'), replyTo }, { type: 'sticker', text: '🤗' });
        phone.sound('pop');
      } else {
        addMsg(chat, { ...textMsg('me', EFFECT_TEXT[kind]), replyTo, effect: kind });
        phone.sound('success');
        showEffect(chat, kind);
        reply(chat, { type: 'text', text: '🎉' });
      }
    },
    replayEffect: showEffect,
    react(chat: ChatId, id: number, emoji: string) {
      dispatch({ type: 'react', chat, id, emoji });
      phone.sound('pop');
      phone.vibrate(15);
    },
    call(chat: ChatId, video: boolean) {
      phone.closeKeyboard();
      const p = PEOPLE[chat];
      const c = { id: chat, name: p.name, bg: p.bg, emoji: p.emoji, initial: p.initial };
      phone.call(video ? { ...c, video: true } : c);
    },
    openLastTheme() {
      if (lastChat) {
        phone.sound('tap');
        openThread(lastChat, { editTheme: true });
      } else {
        phone.toast('Open a chat first to change its theme');
      }
    },
    setTheme(chat: ChatId, theme: ThemeId) {
      phone.sound('pop');
      dispatch({ type: 'set', chat, patch: { theme } });
    },
    setQuick(chat: ChatId, quick: string) {
      if (!emojiOnly(quick)) return;
      phone.sound('pop');
      dispatch({ type: 'set', chat, patch: { quick } });
    },
    setVanish(chat: ChatId, vanish: boolean) {
      if (!menu.vanish) return;
      phone.sound('toggle');
      dispatch({ type: 'set', chat, patch: { vanish } });
    },
    setMute(chat: ChatId, duration?: MuteUntil) {
      phone.sound('toggle');
      muted = { ...muted };
      if (duration === undefined) delete muted[chat];
      else muted[chat] = duration === 'forever' ? duration : Date.now() + duration;
      s.setMuted(muted);
    },
    flipCam() {
      phone.sound('whoosh');
      s.setCam((c) => ({ ...c, i: (c.i + 1) % SCENES.length }));
    },
    toggleFlash() {
      phone.sound('toggle');
      s.setCam((c) => ({ ...c, flash: !c.flash }));
    },

    /* ---------- stories ---------- */
    openStory(owner: StoryOwner, origin?: PhoneRect) {
      leaveAlerts();
      phone.closeKeyboard();
      phone.sound('open');
      const order = storyOrder(seen);
      markSeen(owner);
      s.setStory({ owner, key: ++storyKey, order, origin });
    },
    markSeen,
    closeStory: () => s.setStory(null),
    sendStoryReply({ owner, idx }: StoryPos, draft: string) {
      const text = draft.trim();
      const card = STORIES[owner][idx];
      if (owner === 'me' || !card || !text) return;
      const storyReply = { emoji: card.e, caption: card.t };
      send(owner, { ...textMsg('me', text), storyReply }, { type: 'text', text });
      phone.toast(`Sent to ${PEOPLE[owner].name}`);
    },

    /** Opened from another app or a notification: `{ chat, msg? }`. */
    applyIntent(it: Intent<ChatterIntent>) {
      if (!isChatId(it.chat)) return;
      s.setStory(null);
      clearEffect();
      s.setList((list) => ({ ...list, archive: false }));
      openThread(it.chat, { intentSeq: it.seq });
      if (typeof it.msg === 'string' && it.msg) addMsg(it.chat, textMsg('them', it.msg), true);
    },
  };
}

export type ChatterActions = ReturnType<typeof createActions>;
