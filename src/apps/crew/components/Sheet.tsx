import { ATTACHMENTS } from '../data/attachments';
import { channelTitle, type Directory } from '../model';
import type {
  Channel,
  Message,
  MineMap,
  QuickLabel,
  SectionsOpen,
  SentMap,
  SheetId,
  UnreadMap,
} from '../types';
import type { CrewActions } from '../useCrew';
import { HomeSheetContent } from './HomeSheets';
import { InfoSheet } from './InfoSheet';
import { QuickSheetContent } from './QuickSheets';
import { ReactionSheet } from './ReactionSheet';
import { SheetFrame } from './SheetFrame';
import styles from './Sheet.module.css';

interface Props {
  sheet: SheetId;
  dir: Directory;
  channel: Channel | undefined;
  message?: Message;
  sent: SentMap;
  mine: MineMap;
  unread: UnreadMap;
  open: SectionsOpen;
  done: readonly string[];
  saved: readonly { channel: Channel; message: Message }[];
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
    case 'react': {
      const message = p.message;
      return (
        <SheetFrame {...frame} label="React to message">
          {message && (
            <ReactionSheet
              message={message}
              mine={p.mine[message.id]}
              saved={p.saved.some((entry) => entry.message.id === message.id)}
              onReact={(emoji) => actions.react(message.id, emoji)}
              onSave={() => actions.toggleSaved(message.id)}
            />
          )}
        </SheetFrame>
      );
    }
    case 'attach':
      return (
        <SheetFrame {...frame} title="Add to message">
          <div className={styles.attachments}>
            {ATTACHMENTS.map((attachment) => (
              <button
                type="button"
                className={styles.attachment}
                style={{ backgroundColor: attachment.tile }}
                key={attachment.label}
                onClick={() => actions.sendAttachment(attachment.label)}
              >
                <span className={styles.attachmentEmoji} aria-hidden="true">
                  {attachment.e}
                </span>
                {attachment.label}
              </button>
            ))}
          </div>
        </SheetFrame>
      );
    default: {
      const label = sheet.slice(2) as QuickLabel;
      return (
        <SheetFrame {...frame} title={label === 'Catch up' ? undefined : label} label={label}>
          <QuickSheetContent {...p} label={label} />
        </SheetFrame>
      );
    }
  }
}
