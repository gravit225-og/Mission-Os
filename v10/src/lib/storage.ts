export type PersistenceMode = 'indexeddb' | 'localStorage';

const DATABASE_NAME = 'mission-os-local';
const DATABASE_VERSION = 1;
const STORE_NAME = 'workspace';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open local database.'));
    request.onblocked = () => reject(new Error('Local database upgrade is blocked by another tab.'));
  });
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Local database request failed.'));
  });
}

async function writeIndexedDb<T>(key: string, value: T): Promise<void> {
  const db = await openDatabase();
  try {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(value, key);
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Local save failed.'));
      transaction.onabort = () => reject(transaction.error || new Error('Local save was interrupted.'));
    });
  } finally {
    db.close();
  }
}

export async function loadWorkspace<T>(
  key: string,
  readLegacy: () => T,
): Promise<{ value: T; mode: PersistenceMode; recoveredFromIndexedDbError?: boolean }> {
  try {
    const db = await openDatabase();
    try {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const saved = await idbRequest<T | undefined>(transaction.objectStore(STORE_NAME).get(key));
      if (saved !== undefined) return { value: saved, mode: 'indexeddb' };

      // One-time, non-destructive migration from the previous localStorage workspace.
      const legacy = readLegacy();
      await writeIndexedDb(key, legacy);
      return { value: legacy, mode: 'indexeddb' };
    } finally {
      db.close();
    }
  } catch {
    // Keep the IndexedDB failure visible to the UI so the user knows the
    // workspace was recovered from the localStorage mirror and can export it.
    return { value: readLegacy(), mode: 'localStorage', recoveredFromIndexedDbError: true };
  }
}

async function removeIndexedDbValue(key: string): Promise<void> {
  const db = await openDatabase();
  try {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(key);
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Could not clear stale local copy.'));
      transaction.onabort = () => reject(transaction.error || new Error('Could not clear stale local copy.'));
    });
  } finally {
    db.close();
  }
}

async function saveWorkspaceNow<T>(key: string, value: T): Promise<PersistenceMode> {
  try {
    await writeIndexedDb(key, value);
    // Keep a best-effort recovery mirror for browsers with storage eviction or DB trouble.
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // IndexedDB remains the primary durable store if the localStorage quota is full.
    }
    return 'indexeddb';
  } catch {
    // Avoid loading an older IndexedDB snapshot if the latest write had to fall back.
    try { await removeIndexedDbValue(key); } catch { /* Best effort; local fallback still works. */ }
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return 'localStorage';
    } catch {
      throw new Error('Could not save this workspace in browser storage. Export a backup before continuing.');
    }
  }
}

// Serialize writes so a slower earlier IndexedDB open cannot overwrite a newer snapshot.
let writeQueue: Promise<void> = Promise.resolve();

export function saveWorkspace<T>(key: string, value: T): Promise<PersistenceMode> {
  const pending = writeQueue.then(() => saveWorkspaceNow(key, value));
  writeQueue = pending.then(() => undefined, () => undefined);
  return pending;
}

/** Preserve the first unreadable legacy snapshot instead of silently losing it. */
export function preserveCorruptLegacyValue(key: string, raw: string): boolean {
  try {
    const recoveryKey = key + '-corrupt-recovery';
    if (!localStorage.getItem(recoveryKey)) localStorage.setItem(recoveryKey, raw);
    return true;
  } catch {
    return false;
  }
}
