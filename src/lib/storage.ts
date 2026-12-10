/**
 * Tiny versioned localStorage stores for "light" persisted state
 * (sent messages, alarms, contacts, Mochi's room...).
 *
 * - Every read/write is wrapped: storage can throw (Safari private mode, quota).
 * - Older values can be migrated before validation. Unrecognized or invalid data
 *   falls back to the defaults.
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
  /** Return the current format for a supported older version, or undefined. */
  migrate?: (value: unknown, fromVersion: number) => unknown;
  /** Optional shape check for data in the current format. */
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
  const write = (value: unknown) => {
    try {
      storage()?.setItem(key, JSON.stringify({ v: opts.version, d: value } satisfies Envelope));
    } catch {
      /* storage full or unavailable: state just won't persist */
    }
  };
  return {
    key,
    get() {
      try {
        const raw = storage()?.getItem(key);
        if (!raw) return fresh();
        const env = JSON.parse(raw) as Envelope;
        if (!env || !Number.isSafeInteger(env.v) || env.v > opts.version) return fresh();
        const migrated = env.v < opts.version;
        const data = migrated ? opts.migrate?.(env.d, env.v) : env.d;
        if (data === undefined || (opts.validate && !opts.validate(data))) return fresh();
        if (migrated) write(data);
        if (isPlainObject(opts.defaults) && isPlainObject(data)) {
          return { ...fresh(), ...data } as T;
        }
        return (data ?? fresh()) as T;
      } catch {
        return fresh();
      }
    },
    set: write,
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
