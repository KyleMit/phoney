import { memo, useState } from 'react';
import type { AppProps } from '@/shell/phone/types';
import { useBackHandler } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { createStore } from '@/lib/storage';
import { usePersistentState } from '@/lib/usePersistentState';
import {
  DEFAULT_CONVERTER,
  EMPTY_CALC,
  MAX_HISTORY,
  UNITS,
  backspace,
  convert,
  converterKey,
  exprFontSize,
  livePreview,
  pressEquals,
  pressKey,
  recall,
  type CalcKey,
  type HistoryEntry,
  type SciKey,
} from './engine';
import styles from './Calculator.module.css';

const historyStore = createStore<HistoryEntry[]>('calculator.history', {
  version: 1,
  defaults: [],
  validate: (v) =>
    Array.isArray(v) && v.every((h) => typeof h?.expr === 'string' && typeof h?.res === 'string'),
});

type KeyKind = 'num' | 'op' | 'eq';
interface PadKey {
  label: string;
  kind: KeyKind;
}

const PAD: readonly PadKey[] = (
  [
    ['C', 'num'],
    ['⌫', 'num'],
    ['%', 'num'],
    ['÷', 'op'],
    ['7', 'num'],
    ['8', 'num'],
    ['9', 'num'],
    ['×', 'op'],
    ['4', 'num'],
    ['5', 'num'],
    ['6', 'num'],
    ['−', 'op'],
    ['1', 'num'],
    ['2', 'num'],
    ['3', 'num'],
    ['+', 'op'],
    ['( )', 'num'],
    ['0', 'num'],
    ['.', 'num'],
    ['=', 'eq'],
  ] as const
).map(([label, kind]) => ({ label, kind }));

const SCI: readonly { key: SciKey; label: string }[] = [
  { key: '√', label: '√' },
  { key: 'π', label: 'π' },
  { key: '²', label: 'x²' },
  { key: '^', label: 'xʸ' },
  { key: '!', label: 'x!' },
];

const padClass: Record<KeyKind, string> = {
  num: `${styles.key}`,
  op: `${styles.key} ${styles.op}`,
  eq: `${styles.key} ${styles.eq}`,
};

/** Calculator + length converter. Ported from Calculator.dc.html. */
function Calculator({ phone, sb }: AppProps) {
  const [calc, setCalc] = useState(EMPTY_CALC);
  const [shake, setShake] = useState(0);
  const [history, setHistory] = usePersistentState(historyStore);
  const [histOpen, setHistOpen] = useState(false);
  const [sci, setSci] = useState(false);
  const [conv, setConv] = useState(false);
  const [converter, setConverter] = useState(DEFAULT_CONVERTER);

  useBackHandler('calculator', () => {
    if (histOpen) setHistOpen(false);
    else if (conv) setConv(false);
    else if (sci) setSci(false);
    else return false;
    return true;
  });

  const tick = () => {
    phone.sound('key');
    phone.vibrate(6);
  };
  const bad = () => {
    phone.sound('error');
    setShake((n) => n + 1);
  };

  const input = (k: CalcKey) => {
    const next = conv ? converterKey(converter.value, k) : pressKey(calc, k);
    if (next === null) return bad();
    tick();
    if (typeof next === 'string') setConverter((c) => ({ ...c, value: next }));
    else setCalc(next);
  };

  const clear = () => {
    tick();
    if (conv) setConverter((c) => ({ ...c, value: '0' }));
    else setCalc(EMPTY_CALC);
  };

  const erase = () => {
    tick();
    if (conv) setConverter((c) => ({ ...c, value: c.value.slice(0, -1) || '0' }));
    else setCalc(backspace);
  };

  const equals = () => {
    if (conv) return;
    const r = pressEquals(calc);
    if (r.kind === 'divideByZero') {
      phone.sound('error');
      phone.toast('Can’t divide by 0');
    } else if (r.kind === 'invalid') {
      bad();
    } else {
      phone.sound('pop');
      phone.vibrate(12);
      setCalc(r.calc);
      setHistory((h) => [r.entry, ...h].slice(0, MAX_HISTORY));
    }
  };

  const pad = (label: string) => {
    if (label === 'C') clear();
    else if (label === '⌫') erase();
    else if (label === '=') equals();
    else input(label === '( )' ? '()' : (label as CalcKey));
  };

  const tap = (fn: () => void) => () => {
    phone.sound('tap');
    fn();
  };
  const toggleHistory = tap(() => setHistOpen((o) => !o));
  const toggleSci = tap(() => {
    setSci((s) => !s);
    setConv(false);
  });
  const toggleConv = tap(() => {
    setConv((c) => !c);
    setSci(false);
  });
  const cycle = (end: 'from' | 'to') =>
    tap(() => setConverter((c) => ({ ...c, [end]: (c[end] + 1) % UNITS.length })));
  const swapUnits = () => {
    phone.sound('whoosh');
    setConverter((c) => ({ ...c, from: c.to, to: c.from }));
  };
  const clearHistory = () => {
    phone.sound('swipe');
    setHistory([]);
  };
  const pickHistory = (h: HistoryEntry) => {
    phone.sound('tap');
    setCalc(recall(h));
    setHistOpen(false);
  };

  const fs = exprFontSize(calc.expr);
  const preview = livePreview(calc);

  return (
    <div className={styles.root} style={{ paddingTop: sb }}>
      <div className={styles.top}>
        <div
          className={histOpen ? `${styles.tool} ${styles.on}` : styles.tool}
          onClick={toggleHistory}
          aria-label="History"
        >
          <Icon name="history" size={32} />
        </div>
        <div className={styles.title}>{conv ? 'Length' : ''}</div>
        <div
          className={conv ? `${styles.tool} ${styles.on}` : styles.tool}
          onClick={toggleConv}
          aria-label="Length converter"
        >
          <Icon name="straighten" size={30} className={styles.ruler} />
        </div>
        <div
          className={sci ? `${styles.tool} ${styles.on}` : styles.tool}
          onClick={toggleSci}
          aria-label="Scientific keys"
        >
          <div className={styles.sqrtIcon}>√</div>
        </div>
      </div>

      <div className={styles.display}>
        {conv ? (
          <div className={styles.conv}>
            <div className={styles.convRow}>
              <div className={styles.unit} onClick={cycle('from')}>
                {UNITS[converter.from]![0]}
                <Icon name="expand_more" size={22} />
              </div>
              <div className={styles.convIn}>{converter.value}</div>
            </div>
            <div className={styles.swapRow}>
              <div className={styles.swap} onClick={swapUnits}>
                <Icon name="swap_vert" size={26} />
              </div>
            </div>
            <div className={styles.convRow}>
              <div className={styles.unit} onClick={cycle('to')}>
                {UNITS[converter.to]![0]}
                <Icon name="expand_more" size={22} />
              </div>
              <div className={styles.convOut}>{convert(converter)}</div>
            </div>
          </div>
        ) : (
          <>
            {calc.justEq && calc.prev && <div className={styles.prev}>{calc.prev}</div>}
            {/* Re-keyed per rejected key so the shake replays every time. */}
            <div
              key={shake}
              className={shake ? `${styles.exprRow} ${styles.shake}` : styles.exprRow}
            >
              <div className={styles.expr} style={{ fontSize: fs }} data-testid="calc-expr">
                {calc.expr || '0'}
              </div>
              <div className={styles.caret} style={{ height: Math.round(fs * 1.05) }} />
            </div>
            <div className={styles.preview} data-testid="calc-preview">
              {preview}
            </div>
          </>
        )}
      </div>

      {sci && (
        <div className={styles.sci}>
          {SCI.map((k) => (
            <div key={k.key} className={styles.sciKey} onClick={() => input(k.key)}>
              {k.label}
            </div>
          ))}
        </div>
      )}

      <div className={styles.pad}>
        {PAD.map((k) => (
          <div
            key={k.label}
            className={padClass[k.kind]}
            style={{ fontSize: k.kind !== 'num' ? 40 : k.label.length > 1 ? 30 : 38 }}
            onClick={() => pad(k.label)}
            aria-label={k.label === '⌫' ? 'backspace' : k.label}
          >
            {k.label === '⌫' ? <Icon name="backspace" size={32} /> : k.label}
          </div>
        ))}
      </div>

      {histOpen && (
        <>
          <div className={styles.scrim} onClick={toggleHistory} />
          <div className={styles.sheet} style={{ paddingTop: sb + 16 }} data-testid="calc-history">
            <div className={styles.sheetHead}>
              <div className={styles.sheetTitle}>History</div>
              {history.length > 0 && (
                <div className={styles.clear} onClick={clearHistory}>
                  Clear
                </div>
              )}
            </div>
            {history.length === 0 && <div className={styles.empty}>No history yet</div>}
            {history.map((h, i) => (
              <div key={i} className={styles.entry} onClick={() => pickHistory(h)}>
                <div className={styles.entryExpr}>{h.expr}</div>
                <div className={styles.entryRes}>= {h.res}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default memo(Calculator);
