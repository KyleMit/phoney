import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Intent, PhoneServices, RichAction } from '@/shell/phone/types';
import { useAppVisible, useBackHandler, useIntent, useStatusTone } from '@/shell/phone/context';
import { useInterval, useTimeouts } from '@/lib/timers';
import { usePersistentState } from '@/lib/usePersistentState';
import { pick } from '@/lib/random';
import { ATTACHMENTS } from './data/attachments';
import { SEED_CHANNELS } from './data/channels';
import {
  addReaction,
  appendSent,
  buildDirectory,
  bumpUnread,
  channelSlug,
  findMessage,
  fmtTime,
  hasMine,
  markRead,
  messagePreview,
  type MessageLocation,
  newMessage,
  pictureMessages,
  reactionChips,
  savedMessages,
  sentMessages,
  toggleId,
  toggleMine,
} from './model';
import { REACT_MS, REPLY_MS, planReply, replyNotice } from './replies';
import {
  activityStore,
  addedStore,
  doneStore,
  isSticker,
  MAX_ACTIVITY,
  mutedStore,
  notificationsStore,
  recentStore,
  reactionsStore,
  savedStore,
  sectionsStore,
  sentStore,
  starredStore,
  statusStore,
  unreadStore,
} from './store';
import type {
  ActivityItem,
  Channel,
  CrewIntent,
  Message,
  MemberId,
  ReactionEffect,
  PictureSource,
  MessageAnchor,
  SectionKey,
  SheetId,
  Tab,
} from './types';

type Timer = ReturnType<typeof setTimeout>;

interface OpenSheet {
  id: SheetId;
  seq: number;
  channel: Channel | undefined;
  closing: boolean;
  message?: string;
}

interface Picture {
  entry: MessageLocation;
  source?: PictureSource;
  seq: number;
  closing: boolean;
}

function markActivitySeen(items: readonly ActivityItem[], exposed: ReadonlySet<string>) {
  return items.map((item) => (exposed.has(item.id) && !item.seen ? { ...item, seen: true } : item));
}

/**
 * All of Crew's state and actions (prototype `Component`): which screen and
 * sheet is showing, the saved messages / reactions / channels, and the
 * reaction + reply that follow each message the user sends.
 * `actions` is created once, so memoized screens and rows never re-render
 * because of a callback.
 */
export function useCrew(phone: PhoneServices, intent: Intent<CrewIntent> | undefined) {
  const timers = useTimeouts();
  const visible = useAppVisible();
  const [tab, setTabState] = useState<Tab>('home');
  const [chan, setChan] = useState<string | null>(null);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [filesOpen, setFilesOpen] = useState(false);
  const filesTrigger = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (filesOpen || !filesTrigger.current) return;
    const trigger = filesTrigger.current;
    filesTrigger.current = null;
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
  }, [filesOpen]);
  const [picture, setPicture] = useState<Picture | null>(null);
  const pictureSeq = useRef(0);
  const sheetSeq = useRef(0);
  const statusTimer = useRef<Timer | undefined>(undefined);
  const [typing, setTyping] = useState<Readonly<Record<string, MemberId>>>({});
  const [reactionEffects, setReactionEffects] = useState<Readonly<Record<string, ReactionEffect>>>(
    {},
  );
  const reactionSeq = useRef(0);
  const exposedActivity = useRef(new Set<string>());
  /** Focus the composer when the channel opens ("New message to…"). */
  const [autoFocus, setAutoFocus] = useState(false);
  const [q, setQ] = useState('');
  const [status, setStatusE] = usePersistentState(statusStore);
  const [recent, setRecent] = usePersistentState(recentStore);
  const [done, setDone] = usePersistentState(doneStore);
  const [saved, setSaved] = usePersistentState(savedStore);
  const [activity, setActivity] = usePersistentState(activityStore);
  const [notif, setNotif] = usePersistentState(notificationsStore);
  const [unread, setUnread] = usePersistentState(unreadStore);
  const [highlight, setHighlight] = useState<MessageAnchor | null>(null);
  const anchorSeq = useRef(0);
  const [sent, setSent] = usePersistentState(sentStore);
  const [mine, setMine] = usePersistentState(reactionsStore);
  const [added, setAdded] = usePersistentState(addedStore);
  const [starred, setStarred] = usePersistentState(starredStore);
  const [muted, setMuted] = usePersistentState(mutedStore);
  const [open, setOpen] = usePersistentState(sectionsStore);
  const dir = useMemo(() => buildDirectory(SEED_CHANNELS, added), [added]);
  const activityItems = useMemo(
    () =>
      activity.filter((item) => {
        const channel = dir.byId[item.chan];
        return channel && findMessage(channel, sent, item.msg);
      }),
    [activity, dir, sent],
  );
  const files = useMemo(() => pictureMessages(dir, sent), [dir, sent]);
  const savedItems = useMemo(() => savedMessages(dir, sent, saved), [dir, sent, saved]);

  // Latest state, for actions (which are created once) and for timeouts.
  const live = useRef({ tab, chan, dir, mine, muted, notif, sent, done, activityItems, visible });
  useEffect(() => {
    live.current = { tab, chan, dir, mine, muted, notif, sent, done, activityItems, visible };
  });
  const rememberActivity = useCallback(() => {
    const current = live.current;
    if (
      !current.visible ||
      current.tab !== 'activity' ||
      current.chan ||
      !phone.isActive('crew') ||
      document.hidden
    )
      return;
    for (const item of current.activityItems) if (!item.seen) exposedActivity.current.add(item.id);
  }, [phone]);
  const pending = useRef(new Map<string, { react: Timer; reply: Timer }>());

  const actions = useMemo(() => {
    const viewing = (cid: string) => live.current.chan === cid && phone.isActive('crew');
    const read = (id: string) => setUnread((u) => markRead(u, id));
    const fadeSheet = () => {
      timers.clear(statusTimer.current);
      setSheet((current) =>
        current && !current.closing ? { ...current, closing: true } : current,
      );
    };
    const revealSheet = (id: SheetId, message?: string, channelId = live.current.chan) => {
      timers.clear(statusTimer.current);
      setSheet({
        id,
        seq: ++sheetSeq.current,
        channel: channelId ? live.current.dir.byId[channelId] : undefined,
        message,
        closing: false,
      });
    };
    const setChannelTyping = (id: string, who?: MemberId) => {
      setTyping((current) => {
        if (who) return { ...current, [id]: who };
        if (!Object.hasOwn(current, id)) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
    };
    const animateReaction = (mid: string, effect: Omit<ReactionEffect, 'seq'>) => {
      const seq = ++reactionSeq.current;
      setReactionEffects((current) => ({ ...current, [mid]: { ...effect, seq } }));
      timers.set(() => {
        setReactionEffects((current) => {
          if (current[mid]?.seq !== seq) return current;
          const next = { ...current };
          delete next[mid];
          return next;
        });
      }, 700);
    };
    const logActivity = (item: Omit<ActivityItem, 'seen'>) => {
      setActivity((current) => [{ ...item, seen: false }, ...current].slice(0, MAX_ACTIVITY));
    };

    /** Opens a channel without a sound (notifications, intents). */
    const show = (id: string, focus = false, msg?: string) => {
      if (!live.current.dir.byId[id]) return;
      phone.closeKeyboard();
      live.current.chan = id;
      setFilesOpen(false);
      setPicture(null);
      read(id);
      setRecent((ids) => [id, ...ids.filter((entry) => entry !== id)].slice(0, 6));
      setChan(id);
      fadeSheet();
      setAutoFocus(focus);
      setHighlight(msg ? { chan: id, msg, seq: ++anchorSeq.current } : null);
    };
    const openChan = (id: string, focus = false) => {
      phone.sound('tap');
      show(id, focus);
    };
    const openMessage = (id: string, msg: string) => {
      rememberActivity();
      phone.sound('tap');
      show(id, false, msg);
    };
    const leave = () => {
      phone.closeKeyboard();
      const { chan: current } = live.current;
      if (current && viewing(current)) read(current);
      live.current.chan = null;
      setChan(null);
      setHighlight(null);
      setAutoFocus(false);
    };
    const setTab = (k: Tab) => {
      phone.closeKeyboard();
      live.current.tab = k;
      setTabState(k);
    };
    const closeSheet = () => {
      phone.closeKeyboard();
      fadeSheet();
    };

    /** Posts the user's message; a reaction and then a reply follow. */
    const send = (cid: string, text: string, media?: Pick<Message, 'card' | 'sticker'>) => {
      const ch = live.current.dir.byId[cid];
      const t = text.trim();
      if (!ch || ch.readOnly || (!t && !media?.sticker)) return;
      const m = { ...newMessage('me', t), ...media };
      if (viewing(cid)) setHighlight(null);
      setSent((s) => appendSent(s, cid, m));
      phone.sound('pop');
      // A burst of sends gets one reply in each conversation.
      const plan = planReply(ch);
      const previous = pending.current.get(cid);
      timers.clear(previous?.react);
      timers.clear(previous?.reply);
      setChannelTyping(cid);
      const react = timers.set(() => {
        setSent((s) => addReaction(s, cid, m.id, plan.react));
        setChannelTyping(cid, plan.who);
        logActivity({
          id: `${m.id}:react`,
          kind: 'react',
          who: plan.reactWho,
          chan: cid,
          msg: m.id,
          text: messagePreview(m),
          emoji: plan.react,
          at: Date.now(),
        });
        if (viewing(cid)) {
          animateReaction(m.id, { emoji: plan.react, kind: 'add' });
          phone.sound('tap');
        }
      }, REACT_MS);
      const reply = timers.set(() => {
        pending.current.delete(cid);
        setChannelTyping(cid);
        const message = newMessage(plan.who, plan.text);
        setSent((s) => appendSent(s, cid, message));
        logActivity({
          id: `${message.id}:reply`,
          kind: 'reply',
          who: plan.who,
          chan: cid,
          msg: message.id,
          text: messagePreview(message),
          at: message.at ?? Date.now(),
        });
        if (viewing(cid)) {
          phone.sound('recv');
          return;
        }
        const v = live.current;
        setUnread((u) => bumpUnread(u, cid));
        if (v.notif && !v.muted.includes(cid)) {
          phone.notify({
            app: 'crew',
            ...replyNotice(ch, plan.who, plan.text),
            intent: { chan: cid, msg: message.id } satisfies CrewIntent,
          });
        }
      }, REPLY_MS);
      pending.current.set(cid, { react, reply });
    };

    return {
      show,
      openChan,
      openMessage,
      read,
      leave,
      setTab,
      closeSheet,
      finishSheet(seq: number) {
        setSheet((current) => (current?.closing && current.seq === seq ? null : current));
      },
      send,
      goBack() {
        phone.sound('nav');
        leave();
      },
      goTab(k: Tab) {
        rememberActivity();
        phone.sound('tap');
        setTab(k);
      },
      openSheet(id: SheetId) {
        phone.sound('tap');
        phone.closeKeyboard();
        revealSheet(id);
      },
      sendAttachment(label: string) {
        const attachment = ATTACHMENTS.find((item) => item.label === label);
        const { chan: current } = live.current;
        if (!attachment || !current) return;
        fadeSheet();
        send(current, attachment.text, { card: pick(attachment.cards) });
      },
      sendRich(cid: string, action: RichAction) {
        const { emoji, bg, anim } = action;
        const sticker = { emoji, bg, anim };
        if (isSticker(sticker)) send(cid, '', { sticker });
      },
      openReaction(cid: string, mid: string) {
        const { dir: currentDir, sent: currentSent } = live.current;
        const channel = currentDir.byId[cid];
        if (!channel || !findMessage(channel, currentSent, mid)) return;
        phone.sound('tap');
        phone.closeKeyboard();
        revealSheet('react', mid, cid);
      },
      react(mid: string, e: string) {
        const { dir: currentDir, sent: currentSent, mine: currentMine } = live.current;
        let target: Message | undefined;
        for (const channel of Object.values(currentDir.byId)) {
          target = findMessage(channel, currentSent, mid);
          if (target) break;
        }
        if (!target) return;
        const adding = !hasMine(currentMine, mid, e);
        if (adding) {
          animateReaction(mid, { emoji: e, kind: 'add' });
        } else {
          const chips = reactionChips(target.reacts, currentMine[mid]);
          const index = chips.findIndex((chip) => chip.e === e);
          const previous = chips[index];
          if (previous)
            animateReaction(mid, { emoji: e, kind: 'remove', previous: { ...previous, index } });
        }
        setMine((m) => toggleMine(m, mid, e));
        setSheet((current) =>
          current?.id === 'react' && current.message === mid && !current.closing
            ? { ...current, closing: true }
            : current,
        );
        phone.sound(adding ? 'pop' : 'tap');
        phone.vibrate(10);
      },
      completeUnread(id: string) {
        read(id);
        phone.sound('pop');
      },
      toggleTodo(id: string) {
        phone.sound(live.current.done.includes(id) ? 'tap' : 'success');
        setDone((ids) => toggleId(ids, id));
      },
      toggleSaved(id: string, sound: 'pop' | 'tap' = 'pop') {
        phone.sound(sound);
        setSaved((ids) => (ids.includes(id) ? ids.filter((entry) => entry !== id) : [id, ...ids]));
      },
      openCard(cid: string, mid: string, sourceElement?: HTMLElement) {
        const { dir: currentDir, sent: currentSent } = live.current;
        const channel = currentDir.byId[cid];
        const message = channel && findMessage(channel, currentSent, mid);
        if (!channel || !message?.card) return;
        const source = sourceElement && {
          element: sourceElement,
          rect: sourceElement.getBoundingClientRect(),
        };
        phone.sound('tap');
        phone.closeKeyboard();
        setPicture({
          entry: { channel, message },
          source,
          seq: ++pictureSeq.current,
          closing: false,
        });
      },
      closePicture() {
        phone.sound('nav');
        setPicture((current) =>
          current && !current.closing ? { ...current, closing: true } : current,
        );
      },
      finishPicture(seq: number) {
        setPicture((current) => (current?.seq === seq && current.closing ? null : current));
      },
      openFiles(trigger: HTMLButtonElement) {
        filesTrigger.current = trigger;
        phone.sound('tap');
        phone.closeKeyboard();
        setFilesOpen(true);
      },
      closeFiles() {
        phone.sound('nav');
        setFilesOpen(false);
      },
      toggleSection(k: SectionKey) {
        phone.sound('tap');
        setOpen((o) => ({ ...o, [k]: !o[k] }));
      },
      createChannel(typed: string, look?: Pick<Channel, 'e' | 'bg'>) {
        const name = channelSlug(typed);
        if (!name) {
          phone.sound('error');
          phone.toast('Type a channel name ✏️');
          return;
        }
        phone.closeKeyboard();
        if (live.current.dir.byId[name]) {
          phone.toast(`#${name} is already here`);
          openChan(name);
          return;
        }
        const now = new Date();
        setAdded((a) =>
          a.some((channel) => channel.id === name)
            ? a
            : [...a, { id: name, created: fmtTime(now), createdAt: now.getTime(), ...look }],
        );
        phone.sound('success');
        phone.toast(`Created #${name} 🎉`);
        fadeSheet();
        timers.set(() => show(name), 50);
      },
      setStatus(s: { e: string; label: string }) {
        phone.sound('pop');
        setStatusE(s.e);
        timers.clear(statusTimer.current);
        statusTimer.current = timers.set(fadeSheet, 250);
      },
      toggleMute(cid: string) {
        phone.sound('toggle');
        setMuted((l) => toggleId(l, cid));
      },
      toggleStar(cid: string) {
        phone.sound('toggle');
        setStarred((l) => toggleId(l, cid));
      },
      leaveChannel(cid: string) {
        const channel = live.current.dir.byId[cid];
        if (!channel?.custom) return;
        const previous = pending.current.get(cid);
        timers.clear(previous?.react);
        timers.clear(previous?.reply);
        pending.current.delete(cid);
        setChannelTyping(cid);
        setActivity((list) => list.filter((item) => item.chan !== cid));
        const messageIds = new Set(
          [...channel.msgs, ...(sentMessages(live.current.sent, cid) ?? [])].map(
            (entry) => entry.id,
          ),
        );
        setSent((map) => {
          if (!Object.hasOwn(map, cid)) return map;
          const next = { ...map };
          delete next[cid];
          return next;
        });
        setMine((map) =>
          Object.fromEntries(Object.entries(map).filter(([id]) => !messageIds.has(id))),
        );
        setSaved((list) => list.filter((id) => !messageIds.has(id)));
        setAdded((list) => list.filter((channel) => channel.id !== cid));
        setStarred((list) => list.filter((id) => id !== cid));
        setMuted((list) => list.filter((id) => id !== cid));
        setRecent((list) => list.filter((id) => id !== cid));
        read(cid);
        setTab('home');
        closeSheet();
        leave();
        phone.sound('nav');
      },
      toggleNotif() {
        phone.sound('toggle');
        setNotif((n) => !n);
      },
    };
  }, [
    phone,
    timers,
    setSent,
    setMine,
    setAdded,
    setStarred,
    setMuted,
    setOpen,
    setUnread,
    setRecent,
    setStatusE,
    setActivity,
    setDone,
    setSaved,
    setNotif,
    rememberActivity,
  ]);

  useBackHandler('crew', () => {
    if (sheet && !sheet.closing) actions.closeSheet();
    else if (picture && !picture.closing) actions.closePicture();
    else if (filesOpen) actions.closeFiles();
    else if (chan) actions.leave();
    else if (tab !== 'home') {
      rememberActivity();
      actions.setTab('home');
    } else return false;
    return true;
  });

  useIntent(intent, (it) => {
    if (it.chan && dir.byId[it.chan]) {
      actions.setTab('home');
      actions.show(it.chan, false, it.msg);
    }
  });

  useEffect(() => {
    // The intent effect can have switched conversations in this same commit.
    if (visible && chan && live.current.chan === chan && phone.isActive('crew')) {
      actions.read(chan);
    }
  }, [actions, chan, phone, visible]);

  const activityShown = visible && tab === 'activity' && chan === null;
  useEffect(() => {
    if (!activityShown) return;
    const exposed = exposedActivity.current;
    return () => {
      if (!exposed.size) return;
      exposedActivity.current = new Set();
      // If the shell unmounts Crew, the React state update alone cannot persist.
      activityStore.set(markActivitySeen(activityStore.get(), exposed));
      setActivity((items) => markActivitySeen(items, exposed));
    };
  }, [activityShown, setActivity]);
  useEffect(() => {
    // An intent delivered with this render may already have navigated elsewhere.
    if (activityShown) rememberActivity();
  }, [activityItems, activityShown, rememberActivity]);
  // The shade and lock screen can uncover the active tab without changing its props.
  useInterval(
    rememberActivity,
    activityShown && activityItems.some((item) => !item.seen) ? 250 : null,
  );

  useStatusTone('crew', picture || (!chan && tab === 'home' && !filesOpen) ? 'light' : 'dark');

  return {
    tab,
    chan,
    sheet,
    picture,
    filesOpen,
    files,
    typing,
    reactionEffects,
    autoFocus,
    highlight,
    q,
    setQ,
    status,
    recent,
    done,
    savedItems,
    activity: activityItems,
    notif,
    unread,
    sent,
    mine,
    starred,
    muted,
    open,
    dir,
    actions,
  };
}

export type CrewActions = ReturnType<typeof useCrew>['actions'];
