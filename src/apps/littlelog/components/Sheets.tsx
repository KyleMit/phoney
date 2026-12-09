import { useState, type ReactNode } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { useNow } from '@/lib/useNow';
import { KIDS, type KidId } from '../data/kids';
import { NAP } from '../data/plans';
import { FAQ, INBOX, SETTINGS } from '../data/sheets';
import { fmtHM, napTime, PICKER_COLUMNS } from '../timing';
import { useSnd } from '../context';
import type { SettingKey, Settings, SheetRowData, SheetState, TimeEnd, TimeOfDay } from '../types';
import { ExpandLess } from './common';
import styles from './Sheet.module.css';

interface HostProps {
  sheet: SheetState;
  kidId: KidId;
  read: readonly number[];
  settings: Settings;
  onClose(): void;
  onKid(id: KidId): void;
  onRead(i: number): void;
  onSetting(key: SettingKey): void;
  onRemind(): void;
  onTime(which: TimeEnd, t: TimeOfDay): void;
}

/** Whichever bottom sheet is open. */
export function SheetHost(p: HostProps) {
  const s = p.sheet;
  switch (s.kind) {
    case 'kids':
      return <KidsSheet kidId={p.kidId} onKid={p.onKid} onClose={p.onClose} />;
    case 'inbox':
      return (
        <Frame title="Inbox" onClose={p.onClose}>
          {INBOX.map((m, i) => (
            <Row
              key={m.label}
              row={m}
              fw={p.read.includes(i) ? 600 : 900}
              onClick={() => p.onRead(i)}
            />
          ))}
        </Frame>
      );
    case 'settings':
      return (
        <Frame title="Settings" onClose={p.onClose}>
          {SETTINGS.map((t) => (
            <Row
              key={t.key}
              row={t}
              fw={700}
              toggle={p.settings[t.key]}
              onClick={() => p.onSetting(t.key)}
            />
          ))}
        </Frame>
      );
    case 'nap':
      return <NapSheet onRemind={p.onRemind} onClose={p.onClose} />;
    case 'faq':
      return (
        <Frame title="FAQ" onClose={p.onClose}>
          {FAQ.map((q) => (
            <Row key={q.label} row={q} fw={800} onClick={p.onClose} />
          ))}
        </Frame>
      );
    case 'picker':
      return (
        <PickerSheet
          key={s.which}
          which={s.which}
          init={s.init}
          onTime={p.onTime}
          onClose={p.onClose}
        />
      );
  }
}

/** The scrim and the sheet: handle, title, content and an optional big button. */
function Frame(p: {
  title: string;
  onClose(): void;
  btn?: string;
  onBtn?(): void;
  children: ReactNode;
}) {
  return (
    <>
      <div className={styles.scrim} onClick={p.onClose} data-testid="ll-scrim" />
      <div className={styles.sheet} data-testid="ll-sheet">
        <div className={styles.handle} />
        <div className={styles.title}>{p.title}</div>
        {p.children}
        {p.btn && (
          <div className={styles.btn} onClick={p.onBtn}>
            {p.btn}
          </div>
        )}
      </div>
    </>
  );
}

function Row(p: {
  row: SheetRowData;
  fw: number;
  onClick(): void;
  /** A switch on the right, on or off. */
  toggle?: boolean;
  check?: boolean;
}) {
  const { row } = p;
  return (
    <div className={styles.row} onClick={p.onClick}>
      {row.e && <span className={styles.rowEmoji}>{row.e}</span>}
      <div className={styles.rowText}>
        <div className={styles.rowLabel} style={{ fontWeight: p.fw }}>
          {row.label}
        </div>
        {row.sub && <div className={styles.rowSub}>{row.sub}</div>}
      </div>
      {p.toggle !== undefined && (
        <div className={p.toggle ? `${styles.track} ${styles.trackOn}` : styles.track}>
          <div className={styles.knob} />
        </div>
      )}
      {p.check && <Icon name="check_circle" size={26} className={styles.check} />}
    </div>
  );
}

const ADD_CHILD: SheetRowData = { e: '➕', label: 'Add a child' };

function KidsSheet(p: { kidId: KidId; onKid(id: KidId): void; onClose(): void }) {
  const phone = usePhone();
  const snd = useSnd();
  const addChild = () => {
    snd('tap');
    phone.toast('Three is plenty for now 😄');
  };
  return (
    <Frame title="Switch child" onClose={p.onClose}>
      {KIDS.map((k) => (
        <Row
          key={k.id}
          row={{ e: k.e, label: k.name, sub: k.age }}
          fw={800}
          check={k.id === p.kidId}
          onClick={() => p.onKid(k.id)}
        />
      ))}
      <Row row={ADD_CHILD} fw={700} onClick={addChild} />
    </Frame>
  );
}

function NapSheet(p: { onRemind(): void; onClose(): void }) {
  const next = napTime(useNow(), NAP.inMinutes);
  const ring = `conic-gradient(#2bc3df 0 ${NAP.pct}%, #e6f6fa ${NAP.pct}% 100%)`;
  return (
    <Frame title="Nap Finder" onClose={p.onClose} btn="Remind me ⏰" onBtn={p.onRemind}>
      <div className={styles.nap}>
        <div className={styles.napRing} style={{ background: ring }}>
          <div className={styles.napFace}>😴</div>
        </div>
        <div>
          <div className={styles.napLabel}>Next nap</div>
          <div className={styles.napTime}>{fmtHM(next)}</div>
          <div className={styles.napSub}>{NAP.awake}</div>
        </div>
      </div>
    </Frame>
  );
}

/** Hour / minute / AM-PM wheels for the manual sleep's start or end. */
function PickerSheet(p: {
  which: TimeEnd;
  init: TimeOfDay;
  onTime(which: TimeEnd, t: TimeOfDay): void;
  onClose(): void;
}) {
  const snd = useSnd();
  const [t, setT] = useState(p.init);
  const step = (fn: (t: TimeOfDay) => TimeOfDay) => {
    snd('tap');
    setT(fn);
  };
  return (
    <Frame
      title={p.which === 'start' ? 'Start time' : 'End time'}
      onClose={p.onClose}
      btn="Set time"
      onBtn={() => p.onTime(p.which, t)}
    >
      <div className={styles.picker}>
        {PICKER_COLUMNS.map((c) => (
          <div key={c.name} className={styles.pickCol}>
            <div className={styles.pickBtn} onClick={() => step(c.up)} aria-label={`${c.name} up`}>
              <ExpandLess size={30} />
            </div>
            <div className={styles.pickVal}>{c.show(t)}</div>
            <div
              className={styles.pickBtn}
              onClick={() => step(c.down)}
              aria-label={`${c.name} down`}
            >
              <Icon name="expand_more" size={30} />
            </div>
          </div>
        ))}
      </div>
    </Frame>
  );
}
