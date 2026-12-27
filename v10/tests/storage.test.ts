import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadWorkspace, saveWorkspace, preserveCorruptLegacyValue } from '../src/lib/storage';
import { validateStoredWorkspace } from '../src/lib/backup';

const DB_NAME = 'mission-os-local';
const STORE = 'workspace';

function readLegacy(key: string) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : { tasks: [], pages: [], source: 'empty' };
}

async function readIndexedDb(key: string): Promise<unknown> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    if (!db.objectStoreNames.contains(STORE)) return undefined;
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

async function deleteTestDatabase() {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Test database deletion was blocked'));
  });
}

beforeEach(async () => {
  localStorage.clear();
  await deleteTestDatabase();


});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Mission OS local workspace storage', () => {
  it('migrates legacy localStorage data into IndexedDB without deleting the legacy copy', async () => {
    const legacy = { tasks: [{ id: 't1', title: 'Legacy task' }], pages: [], source: 'legacy' };
    localStorage.setItem('workspace', JSON.stringify(legacy));

    const result = await loadWorkspace('workspace', () => readLegacy('workspace'));

    expect(result.mode).toBe('indexeddb');
    expect(result.value).toEqual(legacy);
    expect(await readIndexedDb('workspace')).toEqual(legacy);
    expect(JSON.parse(localStorage.getItem('workspace')!)).toEqual(legacy);
  });

  it('prefers the IndexedDB copy when both stores contain data', async () => {
    const legacy = { tasks: [], pages: [], source: 'old' };
    const current = { tasks: [{ id: 'new' }], pages: [], source: 'indexeddb' };
    localStorage.setItem('workspace', JSON.stringify(legacy));
    await saveWorkspace('workspace', current);

    const result = await loadWorkspace('workspace', () => readLegacy('workspace'));

    expect(result.mode).toBe('indexeddb');
    expect(result.value).toEqual(current);
  });

  it('round-trips a saved workspace through IndexedDB and maintains a recovery mirror', async () => {
    const value = { tasks: [{ id: '1' }], pages: [{ id: 'p1' }] };

    await expect(saveWorkspace('workspace', value)).resolves.toBe('indexeddb');
    expect(await readIndexedDb('workspace')).toEqual(value);
    expect(JSON.parse(localStorage.getItem('workspace')!)).toEqual(value);
  });

  it('falls back to localStorage when IndexedDB is unavailable', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const value = { tasks: [{ id: 'fallback' }], pages: [] };

    await expect(saveWorkspace('workspace', value)).resolves.toBe('localStorage');
    expect(JSON.parse(localStorage.getItem('workspace')!)).toEqual(value);

    const result = await loadWorkspace('workspace', () => readLegacy('workspace'));
    expect(result.mode).toBe('localStorage');
    expect(result.value).toEqual(value);
  });
  
  it('recovers from an unreadable IndexedDB store using the localStorage mirror and reports recovery', async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase(DB_NAME);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Database deletion was blocked'));
    });
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('unexpected-store');
      request.onsuccess = () => { request.result.close(); resolve(); };
      request.onerror = () => reject(request.error);
    });

    const mirror = { tasks: [{ id: 'safe-copy' }], pages: [], source: 'local-mirror' };
    localStorage.setItem('workspace', JSON.stringify(mirror));

    const result = await loadWorkspace('workspace', () => readLegacy('workspace'));

    expect(result.mode).toBe('localStorage');
    expect(result.value).toEqual(mirror);
    expect(result.recoveredFromIndexedDbError).toBe(true);
  });

  it('rejects and removes a malformed IndexedDB snapshot while using the local mirror', async () => {
    const malformed = { tasks: {}, pages: [] };
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).put(malformed, 'workspace');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    db.close();

    const mirror = { tasks: [{ id: 'mirror-task' }], pages: [], projects: [], goals: [], entries: [], habits: [], trackers: [], databases: [], xp: 0 };
    localStorage.setItem('workspace', JSON.stringify(mirror));

    const result = await loadWorkspace('workspace', () => readLegacy('workspace'), validateStoredWorkspace);

    expect(result.mode).toBe('indexeddb');
    expect(result.value).toEqual(mirror);
    expect(result.recoveredFromIndexedDbError).toBe(true);
    expect(await readIndexedDb('workspace')).toEqual(mirror);
  });

  it('keeps writes on the localStorage mirror while primary storage is in recovery mode', async () => {
    const original = { tasks: [{ id: 'primary-copy' }], pages: [] };
    await saveWorkspace('workspace', original);
    const next = { tasks: [{ id: 'new-mirror-copy' }], pages: [] };

    await expect(saveWorkspace('workspace', next, { preferLocalStorage: true })).resolves.toBe('localStorage');

    expect(JSON.parse(localStorage.getItem('workspace')!)).toEqual(next);
    expect(await readIndexedDb('workspace')).toEqual(original);
  });

  it('preserves the last known good IndexedDB snapshot if both new writes fail', async () => {
    const original = { tasks: [{ id: 'last-known-good' }], pages: [] };
    await saveWorkspace('workspace', original);

    const putSpy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new Error('Simulated IndexedDB write failure');
    });
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Simulated localStorage quota failure');
    });

    try {
      await expect(saveWorkspace('workspace', { tasks: [{ id: 'unsaved' }], pages: [] }))
        .rejects.toThrow(/Could not save this workspace/i);
    } finally {
      putSpy.mockRestore();
      storageSpy.mockRestore();
    }

    expect(await readIndexedDb('workspace')).toEqual(original);
  });

  it('preserves the first corrupt legacy snapshot without overwriting it', () => {
    const corrupt = '{broken json';
    expect(preserveCorruptLegacyValue('workspace', corrupt)).toBe(true);
    expect(localStorage.getItem('workspace-corrupt-recovery')).toBe(corrupt);

    expect(preserveCorruptLegacyValue('workspace', '{"later":"snapshot"}')).toBe(true);
    expect(localStorage.getItem('workspace-corrupt-recovery')).toBe(corrupt);
  });


  it('prefers the newer localStorage mirror when stale IndexedDB cleanup fails, then repairs IndexedDB', async () => {
    const original = { tasks: [{ id: 'old-primary' }], pages: [] };
    const newer = { tasks: [{ id: 'new-fallback' }], pages: [] };
    await saveWorkspace('workspace', original);

    const putSpy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new Error('Simulated IndexedDB write failure');
    });
    const deleteSpy = vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementation(() => {
      throw new Error('Simulated IndexedDB cleanup failure');
    });

    try {
      await expect(saveWorkspace('workspace', newer)).resolves.toBe('localStorage');
    } finally {
      putSpy.mockRestore();
      deleteSpy.mockRestore();
    }

    expect(JSON.parse(localStorage.getItem('workspace')!)).toEqual(newer);
    expect(localStorage.getItem('workspace-prefer-local-storage')).toBe('1');
    expect(await readIndexedDb('workspace')).toEqual(original);

    const recovered = await loadWorkspace('workspace', () => readLegacy('workspace'));

    expect(recovered.value).toEqual(newer);
    expect(recovered.mode).toBe('indexeddb');
    expect(recovered.recoveredFromIndexedDbError).toBe(true);
    expect(await readIndexedDb('workspace')).toEqual(newer);
    expect(localStorage.getItem('workspace-prefer-local-storage')).toBeNull();
  });

});
