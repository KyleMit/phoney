import { useEffect, useMemo, useRef, useState } from 'react';
import type { Intent, PhoneServices } from '@/shell/phone/types';
import { useAppVisible, useBackHandler, useIntent, useStatusTone } from '@/shell/phone/context';
import { useTimeouts } from '@/lib/timers';
import { usePersistentState } from '@/lib/usePersistentState';
import { SEED_CHANNELS } from './data/channels';
import { STATUSES } from './data/workspace';
import {
  addReaction,
  appendSent,
  buildDirectory,
  bumpUnread,
  channelSlug,
  fmtTime,
  hasMine,
  markRead,
  newMessage,
  toggleId,
  toggleMine,
} from './model';
import { REACT_MS, REPLY_MS, planReply, replyNotice } from './replies';
import {
  addedStore,
  mutedStore,
  reactionsStore,
  sectionsStore,
  sentStore,
  starredStore,
  unreadStore,
} from './store';
import type { CrewIntent, LinkCard, MessageAnchor, SectionKey, SheetId, Tab } from './types';

type Timer = ReturnType<typeof setTimeout>;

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
  const [sheet, setSheet] = useState<SheetId | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  /** Focus the composer when the channel opens ("New message to…"). */
  const [autoFocus, setAutoFocus] = useState(false);
  const [q, setQ] = useState('');
  const [status, setStatusE] = useState(STATUSES[0]!.e);
  const [notif, setNotif] = useState(true);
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

  // Latest state, for actions (which are created once) and for timeouts.
  const live = useRef({ chan, dir, mine, muted, notif, starred });
  useEffect(() => {
    live.current = { chan, dir, mine, muted, notif, starred };
  });
  const pending = useRef(new Map<string, { react: Timer; reply: Timer }>());

  const actions = useMemo(() => {
    const viewing = (cid: string) => live.current.chan === cid && phone.isActive('crew');
    const read = (id: string) => setUnread((u) => markRead(u, id));

    /** Opens a channel without a sound (notifications, intents). */
    const show = (id: string, focus = false, msg?: string) => {
      if (!live.current.dir.byId[id]) return;
      phone.closeKeyboard();
      live.current.chan = id;
      read(id);
      setChan(id);
      setSheet(null);
      setPicking(null);
      setAutoFocus(focus);
      setHighlight(msg ? { chan: id, msg, seq: ++anchorSeq.current } : null);
    };
    const openChan = (id: string, focus = false) => {
      phone.sound('tap');
      show(id, focus);
    };
    const openMessage = (id: string, msg: string) => {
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
      setPicking(null);
      setAutoFocus(false);
    };
    const setTab = (k: Tab) => {
      phone.closeKeyboard();
      setTabState(k);
    };
    const closeSheet = () => {
      phone.closeKeyboard();
      setSheet(null);
    };

    /** Posts the user's message; a reaction and then a reply follow. */
    const send = (cid: string, text: string) => {
      const ch = live.current.dir.byId[cid];
      const t = text.trim();
      if (!ch || ch.readOnly || !t) return;
      const m = newMessage('me', t);
      if (viewing(cid)) setHighlight(null);
      setSent((s) => appendSent(s, cid, m));
      phone.sound('pop');
      // A burst of sends gets one reply in each conversation.
      const plan = planReply(ch);
      const previous = pending.current.get(cid);
      timers.clear(previous?.react);
      timers.clear(previous?.reply);
      const react = timers.set(() => {
        setSent((s) => addReaction(s, cid, m.id, plan.react));
        if (viewing(cid)) phone.sound('tap');
      }, REACT_MS);
      const reply = timers.set(() => {
        pending.current.delete(cid);
        const message = newMessage(plan.who, plan.text);
        setSent((s) => appendSent(s, cid, message));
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
      send,
      goBack() {
        phone.sound('nav');
        leave();
      },
      goTab(k: Tab) {
        phone.sound('tap');
        setTab(k);
      },
      openSheet(id: SheetId) {
        phone.sound('tap');
        phone.closeKeyboard();
        setSheet(id);
      },
      sendAttachment(text: string) {
        setSheet(null);
        if (live.current.chan) send(live.current.chan, text);
      },
      react(mid: string, e: string) {
        const adding = !hasMine(live.current.mine, mid, e);
        setMine((m) => toggleMine(m, mid, e));
        setPicking(null);
        phone.sound(adding ? 'pop' : 'tap');
        phone.vibrate(10);
      },
      togglePicker(mid: string) {
        phone.sound('tap');
        setPicking((p) => (p === mid ? null : mid));
      },
      openCard(card: LinkCard) {
        phone.sound('tap');
        phone.toast(card.title);
      },
      readOnlyHelp() {
        phone.sound('tap');
        phone.toast('Only grown-ups can post here 📣');
      },
      toggleSection(k: SectionKey) {
        phone.sound('tap');
        setOpen((o) => ({ ...o, [k]: !o[k] }));
      },
      createChannel(typed: string) {
        const name = channelSlug(typed);
        if (!name) {
          phone.sound('error');
          phone.toast('Type a channel name ✏️');
          return;
        }
        phone.closeKeyboard();
        if (live.current.dir.byId[name]) {
          openChan(name);
          return;
        }
        setAdded((a) => [...a, { id: name, created: fmtTime(new Date()) }]);
        phone.sound('success');
        phone.toast(`Created #${name} 🎉`);
        setSheet(null);
        timers.set(() => openChan(name), 50);
      },
      setStatus(s: { e: string; label: string }) {
        phone.sound('pop');
        phone.toast(`Status: ${s.e} ${s.label}`);
        setStatusE(s.e);
        setSheet(null);
      },
      toggleMute(cid: string) {
        phone.sound('toggle');
        setMuted((l) => toggleId(l, cid));
        setSheet(null);
      },
      toggleStar(cid: string) {
        const was = live.current.starred.includes(cid);
        phone.sound('pop');
        phone.toast(was ? 'Unstarred' : 'Starred ⭐');
        setStarred((l) => toggleId(l, cid));
        setSheet(null);
      },
      toggleNotif() {
        phone.sound('toggle');
        setNotif((n) => !n);
      },
    };
  }, [phone, timers, setSent, setMine, setAdded, setStarred, setMuted, setOpen, setUnread]);

  useBackHandler('crew', () => {
    if (sheet) actions.closeSheet();
    else if (picking) setPicking(null);
    else if (chan) actions.leave();
    else if (tab !== 'home') actions.setTab('home');
    else return false;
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

  useStatusTone('crew', chan || tab !== 'home' ? 'dark' : 'light');

  return {
    tab,
    chan,
    sheet,
    picking,
    autoFocus,
    highlight,
    q,
    setQ,
    status,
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
