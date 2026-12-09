import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { COMMUNITIES, COMMUNITY_IDS, type CommunityId } from '../data/communities';
import { SHARE_TARGETS } from '../data/share';
import type { JoinMap } from '../activity';
import { useActions } from '../context';
import type { SheetKind } from '../types';
import styles from './Overlays.module.css';

/** The ☰ drawer: joined communities (starred), then the rest to explore. */
export const Drawer = memo(function Drawer({ sb, joined }: { sb: number; joined: JoinMap }) {
  const actions = useActions();
  const mine = COMMUNITY_IDS.filter((id) => joined[id]);
  const explore = COMMUNITY_IDS.filter((id) => !joined[id]);
  return (
    <>
      <div className={styles.scrim} onClick={actions.closeDrawer} data-testid="hb-drawer-scrim" />
      <div className={styles.drawer} style={{ paddingTop: sb }} data-testid="hb-drawer">
        <div className={styles.section}>YOUR COMMUNITIES</div>
        {mine.map((id) => (
          <DrawerRow key={id} id={id} starred />
        ))}
        <div className={styles.section}>EXPLORE</div>
        {explore.map((id) => (
          <DrawerRow key={id} id={id} />
        ))}
      </div>
    </>
  );
});

function DrawerRow({ id, starred }: { id: CommunityId; starred?: boolean }) {
  const actions = useActions();
  const c = COMMUNITIES[id];
  return (
    <div className={styles.row} onClick={() => actions.openComm(id)}>
      <div className={styles.rowIcon} style={{ background: c.bg }}>
        {c.icon}
      </div>
      <div className={styles.rowName}>h/{c.name}</div>
      {starred && <Icon name="star" size={20} fill className={styles.star} />}
    </div>
  );
}

interface SheetItem {
  icon: IconName;
  label: string;
  tap(): void;
}

/** The bottom sheet for a post: ⋮ (save, hide, report) or share (people, copy link, save). */
export const Sheet = memo(function Sheet(p: { kind: SheetKind; postId: number; saved: boolean }) {
  const actions = useActions();
  const { postId, saved } = p;
  const items: SheetItem[] =
    p.kind === 'share'
      ? [
          { icon: 'link', label: 'Copy link', tap: actions.copyLink },
          { icon: 'bookmark', label: 'Save', tap: () => actions.save(postId, true) },
        ]
      : [
          {
            icon: saved ? 'bookmark_remove' : 'bookmark',
            label: saved ? 'Unsave' : 'Save',
            tap: () => actions.save(postId, !saved),
          },
          { icon: 'visibility_off', label: 'Hide', tap: () => actions.hide(postId) },
          { icon: 'flag', label: 'Report', tap: actions.report },
        ];
  return (
    <>
      <div
        className={styles.sheetScrim}
        onClick={actions.closeSheet}
        data-testid="hb-sheet-scrim"
      />
      <div className={styles.sheet} data-testid="hb-sheet">
        <div className={styles.grip} />
        {p.kind === 'share' && (
          <>
            <div className={styles.sheetTitle}>Share to</div>
            <div className={styles.shareRow}>
              {SHARE_TARGETS.map((s) => (
                <div
                  key={s.name}
                  className={styles.target}
                  onClick={() => actions.shareWith(s.name)}
                >
                  <div
                    className={styles.targetAv}
                    style={{ background: s.bg, fontSize: s.label.length > 1 ? 28 : 22 }}
                  >
                    {s.label}
                  </div>
                  <div className={styles.targetName}>{s.name}</div>
                </div>
              ))}
            </div>
          </>
        )}
        {items.map((i) => (
          <div key={i.label} className={styles.item} onClick={i.tap}>
            <Icon name={i.icon} size={24} />
            <span className={styles.itemLabel}>{i.label}</span>
          </div>
        ))}
      </div>
    </>
  );
});
