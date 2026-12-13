// In-memory stand-ins for window.localStorage, for data-layer tests. Test-only.

export type MemoryStorage = {
  map: Map<string, string>;
  failWrites(on: boolean): void;
};

/** Install a working localStorage backed by a Map. `failWrites(true)` makes setItem throw like a full disk. */
export function installMemoryStorage(): MemoryStorage {
  const map = new Map<string, string>();
  let failing = false;
  const storage = {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => {
      if (failing) {
        const e = new Error('The quota has been exceeded.');
        e.name = 'QuotaExceededError';
        throw e;
      }
      map.set(k, String(v));
    },
    removeItem: (k: string) => { map.delete(k); },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  return { map, failWrites: on => { failing = on; } };
}

/** Make merely touching localStorage throw, as some browsers do when site data is blocked. */
export function installThrowingStorage(): void {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('SecurityError: access to localStorage is denied'); },
  });
}
