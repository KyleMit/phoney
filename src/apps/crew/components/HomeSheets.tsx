import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '@/shell/Icon';
import { usePhone } from '@/shell/phone/context';
import { CHANNEL_THEMES } from '../data/themes';
import { STATUSES, WORKSPACE } from '../data/workspace';
import { channelName, composeTargets, typedChannelName, type Directory } from '../model';
import type { CrewActions } from '../useCrew';
import styles from './HomeSheets.module.css';

export type HomeSheetId = 'ws' | 'recent' | 'status' | 'compose' | 'add';

interface Props {
  sheet: HomeSheetId;
  dir: Directory;
  starred: readonly string[];
  recent: readonly string[];
  status: string;
  closing?: boolean;
  actions: Pick<CrewActions, 'openChan' | 'setStatus' | 'createChannel'>;
}

interface PictureTileProps {
  e: string;
  label: string;
  bg?: string;
  pressed?: boolean;
  onClick(): void;
}

export function PictureTile({ e, label, bg, pressed, onClick }: PictureTileProps) {
  return (
    <button
      type="button"
      className={styles.tile}
      style={{ backgroundColor: bg }}
      aria-pressed={pressed}
      onClick={onClick}
    >
      <span className={styles.emoji} aria-hidden="true">
        {e}
      </span>
      <span className={styles.label}>{label}</span>
    </button>
  );
}

/** Workspace, recent places, status and compose each reuse the same picture controls. */
export function HomeSheetContent({ sheet, dir, starred, recent, status, closing, actions }: Props) {
  const places = (ids: readonly string[], focus = false) =>
    ids.map((id) => {
      const channel = dir.byId[id];
      if (!channel) return null;
      return (
        <PictureTile
          key={id}
          e={channel.e}
          bg={channel.bg}
          label={channelName(channel)}
          onClick={() => actions.openChan(id, focus)}
        />
      );
    });

  switch (sheet) {
    case 'ws':
      return (
        <div className={styles.content}>
          <div className={styles.workspace}>
            <span className={styles.workspaceIcon} aria-hidden="true">
              {WORKSPACE.e}
            </span>
            {WORKSPACE.name}
          </div>
          <div className={`${styles.grid} ${styles.workspaceGrid}`}>{places(dir.dms)}</div>
        </div>
      );
    case 'recent':
      return (
        <div className={styles.content}>
          <div className={`${styles.grid} ${styles.recentGrid}`}>{places(recent)}</div>
        </div>
      );
    case 'status':
      return (
        <div className={styles.content}>
          <div className={`${styles.grid} ${styles.statusGrid}`}>
            {STATUSES.map((item) => (
              <PictureTile
                key={item.e}
                e={item.e}
                label={item.label}
                pressed={item.e === status}
                onClick={() => actions.setStatus(item)}
              />
            ))}
          </div>
        </div>
      );
    case 'compose':
      return (
        <div className={styles.content}>
          <div className={`${styles.grid} ${styles.composeFriends}`}>{places(dir.dms, true)}</div>
          <div className={styles.composeDivider} />
          <div className={`${styles.grid} ${styles.composeChannels}`}>
            {places(
              composeTargets(dir, starred).filter((id) => !dir.byId[id]?.dm),
              true,
            )}
          </div>
        </div>
      );
    case 'add':
      return <AddChannelContent onCreate={actions.createChannel} closing={closing} />;
  }
}

function AddChannelContent({
  onCreate,
  closing,
}: {
  onCreate: CrewActions['createChannel'];
  closing?: boolean;
}) {
  const phone = usePhone();
  const [typing, setTyping] = useState(false);
  const [name, setName] = useState('');
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const nameField = useRef<HTMLButtonElement>(null);

  const focusName = () => {
    if (closing) return;
    phone.openKeyboard({
      value: name,
      enter: 'done',
      max: 22,
      onChange: (value) => setName(typedChannelName(value)),
      onSubmit: onCreate,
      onClose: () => setKeyboardOpen(false),
    });
    setKeyboardOpen(true);
  };

  useLayoutEffect(() => {
    if (typing) nameField.current?.focus({ preventScroll: true });
  }, [typing]);

  return (
    <div className={styles.content}>
      {typing ? (
        <>
          <button
            type="button"
            ref={nameField}
            className={styles.nameField}
            onClick={focusName}
            aria-label={name ? `Channel name: ${name}` : 'Channel name'}
            data-testid="crew-new-name"
          >
            <span className={styles.hash} aria-hidden="true">
              #
            </span>
            <span className={styles.name}>{name}</span>
            {keyboardOpen && !closing && <span className={styles.caret} aria-hidden="true" />}
          </button>
          <button type="button" className={styles.create} onClick={() => onCreate(name)}>
            Create
          </button>
        </>
      ) : (
        <>
          <div className={`${styles.grid} ${styles.themeGrid}`}>
            {CHANNEL_THEMES.map(({ name, e, bg }) => (
              <PictureTile
                key={name}
                e={e}
                bg={bg}
                label={name}
                onClick={() => onCreate(name, { e, bg })}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.typeName}
            onClick={() => {
              phone.sound('tap');
              setTyping(true);
              focusName();
            }}
          >
            <Icon name="keyboard" size={24} /> Type a name
          </button>
        </>
      )}
    </div>
  );
}
