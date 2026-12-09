/**
 * Tiny versioned localStorage stores for "light" persisted state
 * (sent messages, alarms, contacts, Mochi's room...).
 *
 * - Every read/write is wrapped: storage can throw (Safari private mode, quota).
 * - A stored value is only used if its version matches and it validates;
 *   otherwise the defaults are returned, so a bad or old value can never crash an app.
 * - Plain-object defaults are shallow-merged under the stored value, so adding a
 *   field doesn't require a version bump.
 */

const PREFIX = 'phoney:';

export interface Store<T> {
  readonly key: string;
  get(): T;
  set(value: T): void;
  reset(): void;
}

export interface StoreOptions<T> {
  version: number;
  defaults: T;
  /** Optional shape check for the stored value (after the version check). */
  validate?: (value: unknown) => boolean;
}

interface Envelope {
  v: number;
  d: unknown;
}

function isPlainObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function createStore<T>(name: string, opts: StoreOptions<T>): Store<T> {
  const key = PREFIX + name;
  const fresh = (): T => structuredClone(opts.defaults);
  return {
    key,
    get() {
      try {
        const raw = storage()?.getItem(key);
        if (!raw) return fresh();
        const env = JSON.parse(raw) as Envelope;
        if (!env || env.v !== opts.version) return fresh();
        if (opts.validate && !opts.validate(env.d)) return fresh();
        if (isPlainObject(opts.defaults) && isPlainObject(env.d)) {
          return { ...fresh(), ...env.d } as T;
        }
        return (env.d ?? fresh()) as T;
      } catch {
        return fresh();
      }
    },
    set(value) {
      try {
        storage()?.setItem(key, JSON.stringify({ v: opts.version, d: value } satisfies Envelope));
      } catch {
        /* storage full or unavailable: state just won't persist */
      }
    },
    reset() {
      try {
        storage()?.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

/** Removes every Phoney key (parental "reset phone"). */
export function clearAllPhoneyData(): void {
  const s = storage();
  if (!s) return;
  try {
    for (let i = s.length - 1; i >= 0; i--) {
      const k = s.key(i);
      if (k?.startsWith(PREFIX)) s.removeItem(k);
    }
  } catch {
    /* ignore */
  }
}
