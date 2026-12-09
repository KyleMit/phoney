import '@/styles/fonts/fredoka.css';
import { memo, useCallback, useState, type ReactNode } from 'react';
import type { AppProps, SoundName } from '@/shell/phone/types';
import { useBackHandler } from '@/shell/phone/context';
import { pick } from '@/lib/random';
import { useTimeouts } from '@/lib/timers';
import { usePersistentState } from '@/lib/usePersistentState';
import { BANNER, LINES, NOTIFY, SAY, TOAST } from './data/lines';
import { THEMES } from './data/themes';
import {
  addCoins,
  buy,
  finishFocus,
  isUnlocked,
  ownedItems,
  sessionsToUnlock,
  startFocus,
} from './game';
import { useBurst, useFocusTimer, useTalk } from './hooks';
import { makeRain, makeSparkles } from './room';
import { outfitStore, progressStore, roomStore, settingsStore, walletStore } from './store';
import type { Coin, FocusSecs, SheetKind, ShopItem } from './types';
import { TopBar } from './components/TopBar';
import { Banner, RoomScene, RoomStage } from './components/Room';
import { Pet } from './components/Pet';
import { Rain, Sparkles } from './components/Effects';
import { Controls } from './components/Controls';
import { DressUp, GiveUpRows, SettingsRows, Sheet, ShopGrid, Stats } from './components/Sheet';
import styles from './Mochi.module.css';

const CLOUDS = (
  <div className={styles.clouds}>
    <div className={`${styles.cloud} ${styles.cloud1}`} />
    <div className={`${styles.cloud} ${styles.cloud2}`} />
    <div className={`${styles.cloud} ${styles.cloud3}`} />
  </div>
);

/** Virtual-pet focus game. Ported from Mochi.dc.html. */
function Mochi({ phone, sb }: AppProps) {
  const [wallet, setWallet] = usePersistentState(walletStore);
  const [room, setRoom] = usePersistentState(roomStore);
  const [outfit, setOutfit] = usePersistentState(outfitStore);
  const [progress, setProgress] = usePersistentState(progressStore);
  const [settings, setSettings] = usePersistentState(settingsStore);

  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [banner, setBanner] = useState(() => ({
    text: progress.focus ? BANNER.focusing : BANNER.idle,
    n: 0,
  }));
  const [fresh, setFresh] = useState<string | null>(null);
  const [kicks, setKicks] = useState<Record<Coin, number>>({ socks: 0, scarves: 0 });
  const [jumps, setJumps] = useState(0);
  const [doorShakes, setDoorShakes] = useState(0);
  const [say, talk] = useTalk();
  const [sparkles, sparkle] = useBurst(makeSparkles, 1800);
  const [rain, startRain] = useBurst(makeRain, 4200);
  const timeouts = useTimeouts();

  const { mute, focusSecs } = settings;
  const { focus, sessions } = progress;
  const focusing = focus !== null;
  const unlocked = isUnlocked(sessions);
  const theme = unlocked && room.garden ? THEMES.garden : THEMES.room;

  /** Mochi's own sounds follow its speaker button. */
  const snd = useCallback(
    (name: SoundName) => {
      if (!mute) phone.sound(name);
    },
    [phone, mute],
  );
  const showBanner = useCallback((text: string) => setBanner((b) => ({ text, n: b.n + 1 })), []);
  const kick = useCallback((coin: Coin) => setKicks((k) => ({ ...k, [coin]: k[coin] + 1 })), []);

  useBackHandler('mochi', () => {
    if (!sheet) return false;
    setSheet(null);
    return true;
  });

  // Runs against the session's end time, so it finishes (and rewards) while hidden too.
  useFocusTimer(focus?.end ?? null, () => {
    const done = finishFocus(progress);
    if (!done) return;
    snd('success');
    phone.vibrate([80, 60, 80]);
    setProgress(done.progress);
    setWallet((w) => addCoins(w, 'socks', done.reward));
    kick('socks');
    startRain();
    setSheet((s) => (s === 'giveup' ? null : s)); // nothing left to give up
    showBanner(BANNER.done(done.reward));
    talk(SAY.done);
    if (done.unlocked) timeouts.set(() => phone.toast(TOAST.unlocked), 900);
    if (!phone.isActive('mochi')) {
      phone.notify({ app: 'mochi', title: NOTIFY.title, text: NOTIFY.done(done.reward) });
    }
  });

  const addCoin = useCallback(
    (coin: Coin) => {
      snd('coin');
      setWallet((w) => addCoins(w, coin, 1));
      kick(coin);
    },
    [snd, setWallet, kick],
  );

  const toggleMute = useCallback(() => {
    if (mute) phone.sound('pop');
    setSettings((s) => ({ ...s, mute: !s.mute }));
  }, [phone, mute, setSettings]);

  const tapMochi = useCallback(() => {
    snd('boing');
    phone.vibrate(15);
    setJumps((n) => n + 1);
    talk(focusing ? SAY.shh : pick(LINES));
  }, [snd, phone, talk, focusing]);

  const tapItem = useCallback(
    (item: ShopItem) => {
      snd('boing');
      talk(SAY.item(item));
    },
    [snd, talk],
  );

  const tapSign = useCallback(() => {
    if (focusing) {
      snd('tap');
      setSheet('giveup');
      return;
    }
    snd('success');
    phone.vibrate(30);
    const session = startFocus(focusSecs, Date.now());
    setProgress((p) => ({ ...p, focus: session }));
    showBanner(BANNER.focusing);
    talk(SAY.start);
  }, [focusing, focusSecs, snd, phone, setProgress, showBanner, talk]);

  const clean = useCallback(() => {
    snd('whoosh');
    phone.vibrate(20);
    sparkle();
    talk(SAY.clean);
  }, [snd, phone, sparkle, talk]);

  const door = useCallback(() => {
    if (!unlocked) {
      snd('error');
      setDoorShakes((n) => n + 1);
      phone.toast(TOAST.locked(sessionsToUnlock(sessions)));
      return;
    }
    snd('whoosh');
    const garden = !room.garden;
    setRoom((r) => ({ ...r, garden }));
    talk(garden ? SAY.garden : SAY.home);
  }, [unlocked, sessions, room.garden, snd, phone, setRoom, talk]);

  const openSheet = useCallback(
    (kind: SheetKind) => {
      snd('tap');
      setSheet(kind);
    },
    [snd],
  );
  const closeSheet = useCallback(() => setSheet(null), []);

  /* ---------- sheet actions (the sheet re-renders with the root anyway) ---------- */

  const buyItem = (item: ShopItem) => {
    const r = buy(item, wallet, room.owned);
    if (r.kind === 'owned') {
      snd('tap');
      phone.toast(TOAST.owned(item));
      return;
    }
    if (r.kind === 'short') {
      snd('error');
      phone.toast(TOAST.broke);
      return;
    }
    snd('coin');
    phone.vibrate(20);
    setWallet(r.wallet);
    setRoom((rm) => ({ ...rm, owned: r.owned }));
    setFresh(item.id);
    setSheet(null);
    kick('socks');
    phone.toast(TOAST.bought(item));
    talk(SAY.bought);
  };

  const chooseColor = (color: string) => {
    snd('pop');
    setOutfit((o) => ({ ...o, color }));
    talk(SAY.color);
  };

  const chooseHat = (hat: string) => {
    snd('pop');
    setOutfit((o) => ({ ...o, hat }));
    talk(SAY.hat(hat));
  };

  const chooseFocus = (secs: FocusSecs) => {
    snd('tap');
    setSettings((s) => ({ ...s, focusSecs: secs }));
  };

  const keepGoing = () => {
    snd('pop');
    setSheet(null);
  };

  const giveUp = () => {
    snd('error');
    setProgress((p) => ({ ...p, focus: null }));
    setSheet(null);
    showBanner(BANNER.idle);
    talk(SAY.gaveUp);
  };

  const sheetBody = (kind: SheetKind): ReactNode => {
    switch (kind) {
      case 'shop':
        return <ShopGrid socks={wallet.socks} owned={room.owned} onBuy={buyItem} />;
      case 'stats':
        return (
          <Stats
            sessions={sessions}
            earned={progress.earned}
            items={ownedItems(room.owned).length}
          />
        );
      case 'style':
        return <DressUp outfit={outfit} onColor={chooseColor} onHat={chooseHat} />;
      case 'settings':
        return (
          <SettingsRows
            focusSecs={focusSecs}
            mute={mute}
            onFocusSecs={chooseFocus}
            onToggleMute={toggleMute}
          />
        );
      case 'giveup':
        return <GiveUpRows onKeepGoing={keepGoing} onGiveUp={giveUp} />;
    }
  };

  return (
    <div className={styles.root} style={{ background: theme.sky, paddingTop: sb }}>
      {CLOUDS}
      <TopBar wallet={wallet} kicks={kicks} mute={mute} onAdd={addCoin} onToggleMute={toggleMute} />
      <RoomStage>
        <RoomScene theme={theme} owned={room.owned} fresh={fresh} onTapItem={tapItem} />
        <Banner text={banner.text} n={banner.n} />
        <Pet
          color={outfit.color}
          hat={outfit.hat}
          say={say}
          focusEnd={focus?.end ?? null}
          jumps={jumps}
          onTap={tapMochi}
        />
        <Sparkles burst={sparkles} />
      </RoomStage>
      <Controls
        unlocked={unlocked}
        doorShakes={doorShakes}
        focusing={focusing}
        onDoor={door}
        onOpen={openSheet}
        onClean={clean}
        onFocus={tapSign}
      />
      <Rain burst={rain} />
      {sheet && (
        <Sheet kind={sheet} onClose={closeSheet}>
          {sheetBody(sheet)}
        </Sheet>
      )}
    </div>
  );
}

export default memo(Mochi);
