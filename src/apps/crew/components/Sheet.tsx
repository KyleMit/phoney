import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { PhoneServices } from '@/shell/phone/types';
import { RECENT_IDS } from '../data/channels';
import { ATTACHMENTS, QUICK_SHEETS, STATUSES, WORKSPACE } from '../data/workspace';
import {
  channelName,
  channelTitle,
  composeTargets,
  dmMember,
  memberCount,
  typedChannelName,
  type Directory,
} from '../model';
import type { Channel, QuickLabel, SheetId } from '../types';
import type { CrewActions } from '../useCrew';
import styles from './Sheet.module.css';

interface Props {
  sheet: SheetId;
  dir: Directory;
  /** The open channel (for "info" and "attach"). */
  channel: Channel | undefined;
  starred: readonly string[];
  muted: readonly string[];
  status: string;
  actions: CrewActions;
}

interface Row {
  key: string;
  e?: string;
  label: string;
  sub?: string;
  fw: number;
  check?: boolean;
  tap(): void;
}

/** The bottom sheet for `sheet`: a title and a list of rows, or the new-channel form. */
export function CrewSheet(p: Props) {
  const phone = usePhone();
  if (p.sheet === 'add') {
    return <AddChannelSheet onCreate={p.actions.createChannel} onClose={p.actions.closeSheet} />;
  }
  const { title, rows } = sheetContent(p, phone);
  return (
    <SheetFrame title={title} onClose={p.actions.closeSheet}>
      {rows.map((r) => (
        <div key={r.key} className={styles.row} onClick={r.tap}>
          {r.e && <span className={styles.rowE}>{r.e}</span>}
          <div className={styles.rowText}>
            <div className={styles.rowLabel} style={{ fontWeight: r.fw }}>
              {r.label}
            </div>
            {r.sub && <div className={styles.rowSub}>{r.sub}</div>}
          </div>
          {r.check && <Icon name="check" size={24} className={styles.check} />}
        </div>
      ))}
    </SheetFrame>
  );
}

function sheetContent(p: Props, phone: PhoneServices): { title: string; rows: Row[] } {
  const a = p.actions;
  const ch = p.channel;
  switch (p.sheet) {
    case 'ws':
      return {
        title: 'Workspaces',
        rows: [
          {
            key: 'ws',
            e: WORKSPACE.e,
            label: WORKSPACE.name,
            sub: WORKSPACE.domain,
            fw: 900,
            check: true,
            tap: a.closeSheet,
          },
          {
            key: 'add',
            e: '➕',
            label: 'Add a workspace',
            fw: 400,
            tap: () => phone.toast('One workspace is plenty 😊'),
          },
        ],
      };
    case 'recent':
      return {
        title: 'Recent',
        rows: RECENT_IDS.filter((id) => p.dir.byId[id]).map((id) => ({
          key: id,
          e: '#',
          label: id,
          fw: 700,
          tap: () => a.openChan(id),
        })),
      };
    case 'status':
      return {
        title: 'Set a status',
        rows: STATUSES.map((s) => ({
          key: s.e,
          e: s.e,
          label: s.label,
          fw: 700,
          check: p.status === s.e,
          tap: () => a.setStatus(s),
        })),
      };
    case 'compose':
      return {
        title: 'New message to…',
        rows: composeTargets(p.dir, p.starred).map((id) => {
          const c = p.dir.byId[id]!;
          return {
            key: id,
            e: dmMember(c)?.e ?? '#',
            label: channelName(c),
            fw: 700,
            tap: () => a.openChan(id, true),
          };
        }),
      };
    case 'attach':
      return {
        title: 'Add to message',
        rows: ATTACHMENTS.map((x) => ({
          key: x.label,
          e: x.e,
          label: x.label,
          fw: 700,
          tap: () => a.sendAttachment(x.text),
        })),
      };
    case 'info': {
      if (!ch) return { title: '', rows: [] };
      const muted = p.muted.includes(ch.id);
      const starred = p.starred.includes(ch.id);
      return {
        title: channelTitle(ch),
        rows: [
          {
            key: 'members',
            e: '👥',
            label: `${memberCount(ch)} members`,
            fw: 700,
            tap: () => phone.toast('Everyone is so friendly 🤗'),
          },
          {
            key: 'mute',
            e: muted ? '🔕' : '🔔',
            label: muted ? 'Unmute' : 'Mute',
            fw: 700,
            tap: () => a.toggleMute(ch.id),
          },
          {
            key: 'star',
            e: '⭐',
            label: starred ? 'Unstar channel' : 'Star channel',
            fw: 700,
            tap: () => a.toggleStar(ch.id),
          },
        ],
      };
    }
    case 'add':
      return { title: 'Create a channel', rows: [] };
    default: {
      const label = p.sheet.slice(2) as QuickLabel;
      return {
        title: label,
        rows: QUICK_SHEETS[label].map((r) => ({
          key: r.label,
          e: r.e,
          label: r.label,
          sub: r.sub,
          fw: 700,
          tap: () => (r.chan ? a.openChan(r.chan) : a.closeSheet()),
        })),
      };
    }
  }
}

function SheetFrame(p: { title: string; onClose(): void; children: ReactNode }) {
  return (
    <>
      <div className={styles.scrim} onClick={p.onClose} data-testid="crew-scrim" />
      <div className={styles.sheet} data-testid="crew-sheet">
        <div className={styles.handle} />
        <div className={styles.title}>{p.title}</div>
        {p.children}
      </div>
    </>
  );
}

/** "Create a channel": a name typed on the pretend keyboard, then Create. */
function AddChannelSheet(p: { onCreate(typed: string): void; onClose(): void }) {
  const { onCreate } = p;
  const phone = usePhone();
  const [name, setName] = useState('');

  const focusName = useCallback(
    (value: string) => {
      phone.openKeyboard({
        value,
        enter: 'done',
        max: 22,
        onChange: (v) => setName(typedChannelName(v)),
        onSubmit: (v) => {
          onCreate(v);
          return '';
        },
      });
    },
    [phone, onCreate],
  );

  // The keyboard comes up just after the sheet does (unless Crew was left meanwhile).
  useEffect(() => {
    const t = setTimeout(() => {
      if (phone.isActive('crew')) focusName('');
    }, 40);
    return () => clearTimeout(t);
  }, [phone, focusName]);

  return (
    <SheetFrame title="Create a channel" onClose={p.onClose}>
      <div className={styles.input} onClick={() => focusName(name)} data-testid="crew-new-name">
        <span className={styles.inputHash}>#</span>
        <span className={styles.inputText}>{name}</span>
        <span className={styles.caret} />
      </div>
      <div className={styles.btn} onClick={() => onCreate(name)}>
        Create
      </div>
    </SheetFrame>
  );
}
