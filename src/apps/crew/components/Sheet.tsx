import { ATTACHMENTS, QUICK_SHEETS } from '../data/workspace';
import { channelTitle, type Directory } from '../model';
import type { Channel, QuickLabel, SheetId } from '../types';
import type { CrewActions } from '../useCrew';
import { HomeSheetContent } from './HomeSheets';
import { InfoSheet } from './InfoSheet';
import { SheetFrame } from './SheetFrame';
import styles from './Sheet.module.css';

interface Props {
  sheet: SheetId;
  dir: Directory;
  channel: Channel | undefined;
  canLeave: boolean;
  starred: readonly string[];
  muted: readonly string[];
  recent: readonly string[];
  status: string;
  closing: boolean;
  onExited(): void;
  actions: CrewActions;
}

export function CrewSheet(p: Props) {
  const { sheet, actions, closing, onExited } = p;
  const frame = { closing, onExited, onClose: actions.closeSheet };
  switch (sheet) {
    case 'ws':
    case 'recent':
    case 'status':
    case 'compose':
    case 'add': {
      const titles = {
        ws: undefined,
        recent: 'Recent',
        status: 'Set a status',
        compose: 'New message to…',
        add: 'Create a channel',
      };
      return (
        <SheetFrame {...frame} title={titles[sheet]} label={sheet === 'ws' ? 'toybox' : undefined}>
          <HomeSheetContent {...p} sheet={sheet} />
        </SheetFrame>
      );
    }
    case 'info': {
      const { channel } = p;
      return (
        <SheetFrame {...frame} label={channel ? channelTitle(channel) : 'Channel information'}>
          {channel && (
            <InfoSheet
              channel={channel}
              canLeave={p.canLeave}
              starred={p.starred.includes(channel.id)}
              muted={p.muted.includes(channel.id)}
              actions={actions}
            />
          )}
        </SheetFrame>
      );
    }
    case 'attach':
      return (
        <SheetFrame {...frame} title="Add to message">
          {ATTACHMENTS.map((attachment) => (
            <button
              type="button"
              className={styles.row}
              key={attachment.label}
              onClick={() => actions.sendAttachment(attachment.text)}
            >
              <span className={styles.rowE} aria-hidden="true">
                {attachment.e}
              </span>
              <span className={styles.rowLabel}>{attachment.label}</span>
            </button>
          ))}
        </SheetFrame>
      );
    default: {
      const label = sheet.slice(2) as QuickLabel;
      return (
        <SheetFrame {...frame} title={label}>
          {QUICK_SHEETS[label].map((row) => (
            <button
              type="button"
              className={styles.row}
              key={row.label}
              onClick={() => (row.chan ? actions.openChan(row.chan) : actions.closeSheet())}
            >
              <span className={styles.rowE} aria-hidden="true">
                {row.e}
              </span>
              <span className={styles.rowText}>
                <span className={styles.rowLabel}>{row.label}</span>
                <span className={styles.rowSub}>{row.sub}</span>
              </span>
            </button>
          ))}
        </SheetFrame>
      );
    }
  }
}
