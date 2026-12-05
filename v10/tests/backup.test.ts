import { describe, expect, it } from 'vitest';
import { extractBackupPayload } from '../src/lib/backup';

describe('Mission OS backup validation', () => {
  it('accepts a version 1 backup envelope and returns its workspace payload', () => {
    const payload = { tasks: [{ id: 't1' }], pages: [{ id: 'p1' }], xp: 12 };
    expect(extractBackupPayload({ format: 'mission-os-backup', version: 1, data: payload })).toEqual(payload);
  });

  it('accepts the legacy raw workspace shape', () => {
    const payload = { tasks: [], pages: [] };
    expect(extractBackupPayload(payload)).toEqual(payload);
  });

  it.each([null, undefined, [], 'not-json-object', 42])('rejects invalid backup envelopes: %s', value => {
    expect(() => extractBackupPayload(value)).toThrow();
  });

  it('rejects an unknown backup format', () => {
    expect(() => extractBackupPayload({ format: 'other-app', version: 1, data: { tasks: [], pages: [] } })).toThrow(/format/i);
  });

  it('rejects unsupported backup versions', () => {
    expect(() => extractBackupPayload({ format: 'mission-os-backup', version: 99, data: { tasks: [], pages: [] } })).toThrow(/version/i);
  });

  it('rejects a non-array collection before restore', () => {
    expect(() => extractBackupPayload({ tasks: [], pages: [], entries: {} })).toThrow(/entries/i);
  });

  it('requires tasks and pages collections', () => {
    expect(() => extractBackupPayload({ tasks: [] })).toThrow(/required/i);
    expect(() => extractBackupPayload({ pages: [] })).toThrow(/required/i);
  });

  it('does not mutate the supplied backup object', () => {
    const payload = { tasks: [], pages: [] };
    const envelope = { format: 'mission-os-backup', version: 1, data: payload };
    extractBackupPayload(envelope);
    expect(envelope).toEqual({ format: 'mission-os-backup', version: 1, data: payload });
  });
});
