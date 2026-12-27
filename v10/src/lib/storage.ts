export type PersistenceMode = 'indexeddb' | 'localStorage';

const DATABASE_NAME = 'mission-os-local';
const DATABASE_VERSION = 1;

export type WorkspaceValidator<T> = (value: unknown) => T;
export type SaveWorkspaceOptions = { preferLocalStorage?: boolean };
const STORE_NAME = 'workspace';
const LOCAL_STORAGE_RECOVERY_SUFFIX = '-prefer-local-storage';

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
    let settled = false;
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      resolve(request.result);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(request.error || new Error('Could not open local database.'));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error('Local database upgrade is blocked by another tab.'));
    };
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Local database transaction failed.'));
    transaction.onabort = () => reject(transaction.error || new Error('Local database transaction was interrupted.'));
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
    const done = transactionDone(transaction);
    transaction.objectStore(STORE_NAME).put(value, key);
    await done;
  } finally {
    db.close();
  }
}

export async function loadWorkspace<T>(
  key: string,
  readLegacy: () => T,
  validate?: WorkspaceValidator<T>,
): Promise<{ value: T; mode: PersistenceMode; recoveredFromIndexedDbError?: boolean }> {
  // If fallback cleanup previously failed, the mirror is explicitly newer than
  // the IndexedDB snapshot. Never let that stale primary snapshot win on reload.
  try {
    const recoveryKey = key + LOCAL_STORAGE_RECOVERY_SUFFIX;
    if (localStorage.getItem(recoveryKey) === '1') {
      const rawMirror = localStorage.getItem(key);
      if (rawMirror !== null) {
        const mirror = readLegacy();
        const value = validate ? validate(mirror) : mirror;
        try {
          await writeIndexedDb(key, value);
          localStorage.removeItem(recoveryKey);
          return { value, mode: 'indexeddb', recoveredFromIndexedDbError: true };
        } catch {
          return { value, mode: 'localStorage', recoveredFromIndexedDbError: true };
        }
      }
      localStorage.removeItem(recoveryKey);
    }
  } catch {
    // Continue through the normal recovery path if the marker cannot be read.
  }

  let invalidIndexedDbSnapshot = false;
  try {
    const db = await openDatabase();
    try {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const done = transactionDone(transaction);
      const saved = await idbRequest<T | undefined>(transaction.objectStore(STORE_NAME).get(key));
      await done;
      if (saved !== undefined) {
        try {
          return { value: validate ? validate(saved) : saved, mode: 'indexeddb' };
        } catch (error) {
          invalidIndexedDbSnapshot = true;
          throw error;
        }
      }

      // One-time, non-destructive migration from the previous localStorage workspace.
      const legacy = readLegacy();
      const value = validate ? validate(legacy) : legacy;
      await writeIndexedDb(key, value);
      return { value, mode: 'indexeddb' };
    } finally {
      db.close();
    }
  } catch {
    // Remove only a snapshot that failed content validation. A transient
    // database-open or transaction error must never trigger destructive cleanup.
    if (invalidIndexedDbSnapshot) {
      try { await removeIndexedDbValue(key); } catch { /* Preserve the local mirror and recovery path. */ }
    }
    // Keep the IndexedDB failure visible to the UI so the user knows the
    // workspace was recovered from the localStorage mirror and can export it.
    const legacy = readLegacy();
    const value = validate ? validate(legacy) : legacy;
    if (invalidIndexedDbSnapshot) {
      // The database itself is healthy. Rebuild its workspace record from the
      // validated mirror so the next launch does not repeat recovery.
      try {
        await writeIndexedDb(key, value);
        return { value, mode: 'indexeddb', recoveredFromIndexedDbError: true };
      } catch {
        // Keep using the validated local copy if the database cannot be repaired.
      }
    }
    return {
      value,
      mode: 'localStorage',
      recoveredFromIndexedDbError: true,
    };
  }
}

async function removeIndexedDbValue(key: string): Promise<void> {
  const db = await openDatabase();
  try {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const done = transactionDone(transaction);
    transaction.objectStore(STORE_NAME).delete(key);
    await done;
  } finally {
    db.close();
  }
}

async function saveWorkspaceNow<T>(key: string, value: T, options: SaveWorkspaceOptions = {}): Promise<PersistenceMode> {
  if (options.preferLocalStorage) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return 'localStorage';
    } catch {
      throw new Error('Could not save this workspace in browser storage. Export a backup before continuing.');
    }
  }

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
    // Persist the fallback before removing the last-known-good primary snapshot.
    // If both writes fail, the previous IndexedDB value remains recoverable.
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      throw new Error('Could not save this workspace in browser storage. Export a backup before continuing.');
    }
    try {
      await removeIndexedDbValue(key);
    } catch {
      // Record that the local mirror is newer so it wins on the next launch.
      try {
        localStorage.setItem(key + LOCAL_STORAGE_RECOVERY_SUFFIX, '1');
      } catch {
        throw new Error('Workspace was copied to local storage, but recovery could not be marked safely. Export a backup before continuing.');
      }
    }
    return 'localStorage';
  }
}

// Serialize writes so a slower earlier IndexedDB open cannot overwrite a newer snapshot.
let writeQueue: Promise<void> = Promise.resolve();

export function saveWorkspace<T>(key: string, value: T, options: SaveWorkspaceOptions = {}): Promise<PersistenceMode> {
  const pending = writeQueue.then(() => saveWorkspaceNow(key, value, options));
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
