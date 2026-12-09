import { memo, useEffect, useRef } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { RINGTONES } from '../data/ringtones';
import { fmtNum } from '../dialer';
import { callRequest, faceOf } from '../contacts';
import type { Contact } from '../types';
import { Avatar, HeaderButton } from './common';
import styles from './ContactDetail.module.css';

interface Props {
  contact: Contact;
  onBack(): void;
  onToggleFav(c: Contact): void;
}

interface Action {
  icon: IconName;
  label: string;
  color: string;
  tap(): void;
}

interface InfoRow {
  icon: IconName;
  value: string;
  label: string;
  /** Shows a green call icon on the right. */
  callable?: boolean;
  /** The ringtone row's note wiggles. */
  wiggle?: boolean;
  tap(): void;
}

/** One contact: call / message / video, number, birthday, ringtone preview. */
export const ContactDetail = memo(function ContactDetail({
  contact: c,
  onBack,
  onToggleFav,
}: Props) {
  const phone = usePhone();
  // Only a ringtone this screen started is stopped when it closes, so leaving
  // never cuts off music another app is playing.
  const tuneOn = useRef(false);
  useEffect(
    () => () => {
      if (tuneOn.current) phone.stopTune();
    },
    [phone],
  );

  const call = (video = false) => phone.call(callRequest(c, video));

  const actions: Action[] = [
    { icon: 'call', label: 'Call', color: '#2fb36a', tap: () => call() },
    {
      icon: 'sms',
      label: 'Message',
      color: '#3a7bd5',
      tap: () => {
        if (c.chat) {
          phone.open('chatter', { chat: c.chat });
        } else {
          phone.sound('pop');
          phone.toast(`Message sent to ${c.name} 💬`);
        }
      },
    },
    { icon: 'videocam', label: 'Video', color: '#7c4dff', tap: () => call(true) },
  ];

  const info: InfoRow[] = [
    { icon: 'call', label: 'Mobile', value: fmtNum(c.num), callable: true, tap: () => call() },
    {
      icon: 'cake',
      label: 'Birthday',
      value: c.bday || 'Not set',
      tap: () => {
        phone.sound('success');
        phone.toast(c.bday ? `🎂 Party on ${c.bday}!` : 'No birthday saved');
      },
    },
    {
      icon: 'music_note',
      label: 'Ringtone · tap to play',
      value: RINGTONES[c.tune],
      wiggle: true,
      tap: () => {
        phone.toast('🎵 Playing ringtone');
        tuneOn.current = true;
        phone.playTune(c.tune, () => {
          tuneOn.current = false;
        });
      },
    },
  ];

  const edit = () => {
    phone.sound('tap');
    phone.toast('Contact is up to date ✓');
  };

  return (
    <>
      <div className={styles.head}>
        <HeaderButton icon="arrow_back" label="Back" onClick={onBack} />
        <div className={styles.spacer} />
        <HeaderButton
          icon="star"
          label={c.fav ? 'Remove from favorites' : 'Add to favorites'}
          fill={!!c.fav}
          color={c.fav ? '#f5b400' : '#6b7280'}
          onClick={() => onToggleFav(c)}
        />
        <div className={styles.edit} onClick={edit}>
          Edit
        </div>
      </div>
      <div className={styles.scroll} data-testid="phone-detail">
        <div className={styles.hero}>
          <Avatar face={faceOf(c)} size={112} className={styles.av} />
          <div className={styles.name}>{c.name}</div>
        </div>
        <div className={styles.actions}>
          {actions.map((a) => (
            <div key={a.label} className={styles.action} style={{ color: a.color }} onClick={a.tap}>
              <Icon name={a.icon} size={28} fill />
              <span className={styles.actionLabel}>{a.label}</span>
            </div>
          ))}
        </div>
        <div className={styles.card}>
          {info.map((r) => (
            <div key={r.label} className={styles.row} onClick={r.tap}>
              <Icon
                name={r.icon}
                size={24}
                className={r.wiggle ? `${styles.rowIcon} ${styles.wiggle}` : styles.rowIcon}
              />
              <div className={styles.rowText}>
                <div className={styles.value}>{r.value}</div>
                <div className={styles.label}>{r.label}</div>
              </div>
              {r.callable && <Icon name="call" size={24} fill className={styles.rowCall} />}
            </div>
          ))}
        </div>
      </div>
    </>
  );
});
