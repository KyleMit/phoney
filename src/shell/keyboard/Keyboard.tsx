import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import type { EnterKey, KeyAction, KeyboardMode, KeyboardVariant } from '../phone/types';
import { usePhone } from '../phone/context';
import { Icon } from '../Icon';
import { createStore } from '@/lib/storage';
import { usePersistentState } from '@/lib/usePersistentState';
import { pick } from '@/lib/random';
import { matchSwipe } from './swipeMatch';
import { buildRows, DIGIT_FOR, isLetter, isPunct, keyAt, type KeyRect } from './keys';
import { KEYBOARD_THEMES } from './data/themes';
import { MIC_PHRASES } from './data/dictionary';
import { DEFAULT_RECENT_EMOJI } from './data/emoji';
import { KeyboardPanel, type PanelMode } from './KeyboardPanel';
import styles from './Keyboard.module.css';

export interface KeyboardProps {
  variant: KeyboardVariant;
  enter: EnterKey;
  /** Auto-capitalize the next letter. */
  capNext: boolean;
  /** Changes on every openKeyboard: resets mode and suggestions. */
  openSeq: number;
  startMode: KeyboardMode;
  onAction(a: KeyAction): void;
}

type Mode = 'abc' | PanelMode;

interface MeasuredKey extends KeyRect {
  letter: boolean;
  punct: boolean;
}

interface Gesture {
  pointerId: number;
  key: MeasuredKey;
  x0: number;
  y0: number;
  points: Array<[number, number]>;
  path: string[];
  swiping: boolean;
  long: boolean;
}

interface Pop {
  x: number;
  y: number;
  w: number;
  label: string;
}

const LONG_PRESS_MS = 480;
const BKSP_REPEAT_DELAY_MS = 420;
const BKSP_REPEAT_MS = 85;
const SWIPE_START_PX = 16;

const prefsStore = createStore('keyboard', {
  version: 1,
  defaults: { theme: 0, recent: [...DEFAULT_RECENT_EMOJI] },
});

/**
 * On-screen keyboard: QWERTY with swipe typing, emoji, GIFs, stickers and
 * text faces. Emits KeyAction objects; the shell owns the text buffer.
 * Ported from Keyboard.dc.html.
 */
export const Keyboard = memo(function Keyboard({
  variant,
  enter,
  capNext,
  openSeq,
  startMode,
  onAction,
}: KeyboardProps) {
  const phone = usePhone();
  const [prefs, setPrefs] = usePersistentState(prefsStore);
  const [mode, setMode] = useState<Mode>('abc');
  const [shift, setShift] = useState(false);
  const [caps, setCaps] = useState(false);
  const [pressed, setPressed] = useState<string | null>(null);
  const [pop, setPop] = useState<Pop | null>(null);
  const [sugg, setSugg] = useState<string[] | null>(null);
  const [lastWord, setLastWord] = useState<string | null>(null);
  const [listening, setListening] = useState(false);

  const rowsRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<SVGPolylineElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const keys = useRef<MeasuredKey[]>([]);
  const origin = useRef({ left: 0, top: 0 });
  const timers = useRef<{
    long?: ReturnType<typeof setTimeout>;
    repeat?: ReturnType<typeof setInterval>;
    mic?: ReturnType<typeof setTimeout>;
    trail?: ReturnType<typeof setTimeout>;
    raf?: number;
  }>({});
  const lastShiftAt = useRef(0);

  const cross = variant === 'crossword';
  const theme = KEYBOARD_THEMES[prefs.theme] ?? KEYBOARD_THEMES[0]!;
  const upper = cross || caps || shift || capNext;

  const fx = useCallback(
    (name: 'key' | 'pop' | 'swipe' = 'key') => {
      phone.sound(name);
      phone.vibrate(6);
    },
    [phone],
  );

  // Every openKeyboard resets the keyboard to its start state.
  useEffect(() => {
    setMode(startMode);
    setSugg(null);
    setLastWord(null);
    setShift(false);
    setListening(false);
  }, [openSeq, startMode]);

  // Tell the host the current theme so the nav bar can match it.
  useEffect(() => {
    onAction({ type: 'theme', bg: theme.bg });
  }, [onAction, theme.bg]);

  useEffect(() => {
    const t = timers.current;
    return () => {
      clearTimeout(t.long);
      clearInterval(t.repeat);
      clearTimeout(t.mic);
      clearTimeout(t.trail);
      if (t.raf) cancelAnimationFrame(t.raf);
    };
  }, []);

  const clearSugg = () => {
    setSugg(null);
    setLastWord(null);
  };

  const measure = () => {
    const root = rowsRef.current;
    if (!root) return;
    const rb = root.getBoundingClientRect();
    origin.current = { left: rb.left, top: rb.top };
    keys.current = Array.from(root.querySelectorAll<HTMLElement>('[data-k]')).map((el) => {
      const r = el.getBoundingClientRect();
      const id = el.dataset.k!;
      return {
        id,
        x: r.left - rb.left,
        y: r.top - rb.top,
        w: r.width,
        h: r.height,
        letter: isLetter(id),
        punct: isPunct(id),
      };
    });
  };

  const local = (e: PointerEvent) => ({
    x: e.clientX - origin.current.left,
    y: e.clientY - origin.current.top,
  });

  const setTrail = (points: string, opacity: number) => {
    const el = trailRef.current;
    if (!el) return;
    el.setAttribute('points', points);
    el.style.opacity = String(opacity);
  };

  const tapKey = (k: MeasuredKey) => {
    if (k.letter) {
      onAction({ type: 'char', ch: upper ? k.id.toUpperCase() : k.id });
      setShift(false);
      clearSugg();
      return;
    }
    if (k.punct) {
      onAction({ type: 'text', text: k.id });
      clearSugg();
      return;
    }
    switch (k.id) {
      case 'shift': {
        const now = Date.now();
        if (caps) {
          setCaps(false);
          setShift(false);
        } else if (shift && now - lastShiftAt.current < 380) {
          setCaps(true);
          setShift(false);
        } else {
          setShift(!shift);
        }
        lastShiftAt.current = now;
        return;
      }
      case 'bksp':
        if (lastWord && sugg) {
          onAction({ type: 'deleteWord', word: lastWord });
          clearSugg();
        } else {
          onAction({ type: 'backspace' });
        }
        return;
      case 'space':
        onAction({ type: 'text', text: ' ' });
        clearSugg();
        return;
      case 'enter':
        onAction({ type: 'enter' });
        clearSugg();
        return;
      case 'emoji':
        setMode('emoji');
        clearSugg();
        return;
      case 'more':
        onAction({ type: 'more' });
        return;
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const root = rowsRef.current;
    if (!root) return;
    e.preventDefault();
    try {
      root.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic events in tests */
    }
    measure();
    const { x, y } = local(e);
    const k = keyAt(keys.current, x, y);
    if (!k) return;
    gesture.current = {
      pointerId: e.pointerId,
      key: k,
      x0: x,
      y0: y,
      points: [[x, y]],
      path: k.letter ? [k.id] : [],
      swiping: false,
      long: false,
    };
    const label = k.letter && upper ? k.id.toUpperCase() : k.id;
    const w = Math.max(k.w + 10, 46);
    setPressed(k.id);
    setPop(k.letter || k.punct ? { x: k.x + k.w / 2 - w / 2, y: k.y - 64, w, label } : null);
    fx('key');
    const t = timers.current;
    clearTimeout(t.long);
    clearInterval(t.repeat);
    const digit = cross ? undefined : DIGIT_FOR[k.id];
    if (digit) {
      t.long = setTimeout(() => {
        const g = gesture.current;
        if (!g || g.swiping) return;
        g.long = true;
        onAction({ type: 'char', ch: digit });
        setPop((p) => (p ? { ...p, label: digit } : p));
      }, LONG_PRESS_MS);
    }
    if (k.id === 'bksp') {
      t.long = setTimeout(() => {
        const g = gesture.current;
        if (!g) return;
        g.long = true;
        onAction({ type: 'backspace' });
        t.repeat = setInterval(() => onAction({ type: 'backspace' }), BKSP_REPEAT_MS);
      }, BKSP_REPEAT_DELAY_MS);
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || e.pointerId !== g.pointerId) return;
    const { x, y } = local(e);
    if (!g.swiping) {
      if (!g.key.letter || Math.hypot(x - g.x0, y - g.y0) <= SWIPE_START_PX) return;
      g.swiping = true;
      clearTimeout(timers.current.long);
      setPop(null);
      setPressed(null);
    }
    g.points.push([x, y]);
    const k = keyAt(keys.current, x, y);
    if (k?.letter && g.path[g.path.length - 1] !== k.id) g.path.push(k.id);
    // Draw the trail at most once per frame, straight to the DOM (no React state per move).
    if (!timers.current.raf) {
      timers.current.raf = requestAnimationFrame(() => {
        timers.current.raf = undefined;
        const cur = gesture.current;
        if (!cur) return;
        setTrail(
          cur.points.map(([px, py]) => `${Math.round(px)},${Math.round(py)}`).join(' '),
          0.85,
        );
      });
    }
  };

  const fadeTrail = () => {
    setTrail(trailRef.current?.getAttribute('points') ?? '', 0);
    clearTimeout(timers.current.trail);
    timers.current.trail = setTimeout(() => setTrail('', 0), 320);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || e.pointerId !== g.pointerId) return;
    gesture.current = null;
    clearTimeout(timers.current.long);
    clearInterval(timers.current.repeat);
    setPressed(null);
    setPop(null);
    if (g.swiping) {
      fadeTrail();
      if (g.path.length >= 2) {
        const words = matchSwipe(g.path);
        onAction({ type: 'word', word: words[0]! });
        setSugg(words);
        setLastWord(words[0]!);
        setShift(false);
        fx('swipe');
      } else {
        tapKey(g.key);
      }
      return;
    }
    if (!g.long) tapKey(g.key);
  };

  const onPointerCancel = () => {
    gesture.current = null;
    clearTimeout(timers.current.long);
    clearInterval(timers.current.repeat);
    setPressed(null);
    setPop(null);
    fadeTrail();
  };

  const pickSugg = (w: string) => {
    fx('key');
    if (lastWord && w !== lastWord) {
      onAction({ type: 'replaceWord', from: lastWord, to: w });
      setLastWord(w);
    }
  };

  const mic = () => {
    if (listening) return;
    fx('pop');
    setListening(true);
    clearSugg();
    clearTimeout(timers.current.mic);
    timers.current.mic = setTimeout(() => {
      onAction({ type: 'word', word: pick(MIC_PHRASES) });
      setListening(false);
      fx('swipe');
    }, 1700);
  };

  const cycleTheme = () => {
    fx('pop');
    setPrefs((p) => ({ ...p, theme: (p.theme + 1) % KEYBOARD_THEMES.length }));
  };

  const pickEmoji = useCallback(
    (ch: string) => {
      setPrefs((p) => ({ ...p, recent: [ch, ...p.recent.filter((x) => x !== ch)].slice(0, 32) }));
    },
    [setPrefs],
  );

  const vars = {
    '--kb-bg': theme.bg,
    '--kb-key': theme.key,
    '--kb-special': theme.special,
    '--kb-press': theme.press,
    '--kb-text': theme.text,
    '--kb-sub': theme.sub,
    '--kb-line': theme.line,
    '--kb-shadow': theme.shadow,
    '--kb-accent': theme.accent,
    '--kb-accent-text': theme.accentText,
  } as CSSProperties;

  if (mode !== 'abc') {
    return (
      <div className={styles.root} style={vars}>
        <KeyboardPanel
          mode={mode}
          recent={prefs.recent}
          onMode={(m) => {
            fx('key');
            setMode(m);
          }}
          onAction={onAction}
          onPickEmoji={pickEmoji}
          onFx={fx}
        />
      </div>
    );
  }

  const rows = buildRows({ variant, enter, upper, shift, caps, capNext });
  // Suggestions show best-in-the-middle, like Gboard.
  const shown = sugg ? [sugg[1], sugg[0], sugg[2]].filter((w): w is string => !!w) : [];

  return (
    <div className={styles.root} style={vars}>
      {!cross && (
        <div className={styles.strip}>
          <div className={styles.themeBtn} onClick={cycleTheme}>
            <Icon name="grid_view" size={28} fill />
          </div>
          <div className={styles.suggs}>
            {listening ? (
              <div className={styles.listening}>
                <span>Listening</span>
                <span className={styles.dot} />
                <span className={styles.dot} />
                <span className={styles.dot} />
              </div>
            ) : (
              shown.map((w) => (
                <div
                  key={w}
                  className={w === lastWord ? `${styles.sugg} ${styles.suggPicked}` : styles.sugg}
                  onClick={() => pickSugg(w)}
                >
                  {w}
                </div>
              ))
            )}
          </div>
          <div className={styles.mic} onClick={mic}>
            <Icon name="mic" size={26} fill />
          </div>
        </div>
      )}
      <div
        ref={rowsRef}
        className={styles.rows}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        {rows.map((row, ri) => (
          <div key={ri} className={styles.row} style={{ padding: `0 ${row.pad}` }}>
            {row.keys.map((k) => {
              let cls = styles.key;
              if (k.special) cls += ` ${styles.special}`;
              if (k.accent) cls += ` ${styles.accent}`;
              if (k.active) cls += ` ${styles.active}`;
              if (pressed === k.id) cls += ` ${styles.pressed}`;
              return (
                <div
                  key={k.id}
                  data-k={k.id}
                  className={cls}
                  style={{ flex: k.flex, fontSize: k.fontSize }}
                >
                  {k.icon && <Icon name={k.icon} size={25} fill={k.fill} />}
                  {k.label && <span>{k.label}</span>}
                  {k.sup && <span className={styles.sup}>{k.sup}</span>}
                </div>
              );
            })}
          </div>
        ))}
        <svg className={styles.trail}>
          <polyline ref={trailRef} points="" />
        </svg>
        {pop && (
          <div className={styles.pop} style={{ left: pop.x, top: pop.y, width: pop.w }}>
            {pop.label}
          </div>
        )}
      </div>
    </div>
  );
});
