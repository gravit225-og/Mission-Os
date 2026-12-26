import { describe, expect, it } from 'vitest';
import { extractBackupPayload, validateStoredWorkspace, CURRENT_WORKSPACE_SCHEMA_VERSION } from '../src/lib/backup';
import { migrateWorkspacePayload } from '../src/lib/workspaceMigrations';

const completeWorkspace = {
  tasks: [{ id: 'task-1', title: 'Review backup', projectId: 'project-1' }],
  projects: [{ id: 'project-1', name: 'Starlift' }],
  goals: [{ id: 'goal-1', title: 'Build foundations', milestones: [{ id: 'milestone-1', title: 'Protect data', done: false }] }],
  entries: [{ id: 'entry-1', title: 'Learning note', content: 'Keep source material.' }],
  pages: [{ id: 'page-1', title: 'Aerospace notes', linkedPageIds: ['page-2'] }, { id: 'page-2', title: 'Orbital mechanics' }],
  habits: [{ id: 'habit-1', name: 'Study', doneDates: [] }],
  trackers: [{ id: 'tracker-1', name: 'Reading', entries: [{ date: '2026-01-01', value: 2 }] }],
  connections: [{ id: 'connection-1', fromType: 'project', fromId: 'project-1', toType: 'source', toId: 'source-1', label: 'informed by', createdAt: '2026-12-19T10:00:00.000Z' }],
  sources: [{ id: 'source-1', title: 'Orbital mechanics paper', sourceType: 'paper', url: 'https://example.org/paper', notes: 'Primary reference', capturedAt: '2026-12-19T10:00:00.000Z', tags: ['research'] }],
  databases: [{
    id: 'database-1',
    name: 'Experiments',
    properties: [{ id: 'relation-1', name: 'Related project', type: 'relation', relationDatabaseId: 'database-2', options: [] }],
    records: [{ id: 'record-1', values: { 'relation-1': ['record-2'] } }],
  }, {
    id: 'database-2',
    name: 'Projects',
    properties: [{ id: 'name-1', name: 'Name', type: 'text', options: [] }],
    records: [{ id: 'record-2', values: { 'name-1': 'Starlift' } }],
  }],
  xp: 120,
};

describe('Mission OS backup validation', () => {
  it('accepts a version 1 backup containing all supported collections and preserves relationships', () => {
    const payload = extractBackupPayload({
      format: 'mission-os-backup',
      version: 1,
      schemaVersion: CURRENT_WORKSPACE_SCHEMA_VERSION,
      data: completeWorkspace,
    });
    expect(payload).toEqual(completeWorkspace);
    expect(payload.databases).toEqual(completeWorkspace.databases);
    expect(payload.goals).toEqual(completeWorkspace.goals);
    expect(payload.sources).toEqual(completeWorkspace.sources);
    expect(payload.connections).toEqual(completeWorkspace.connections);
  });

  it('accepts a version 1 backup envelope and returns its workspace payload', () => {
    const payload = { tasks: [{ id: 't1' }], pages: [{ id: 'p1' }], xp: 12 };
    expect(extractBackupPayload({ format: 'mission-os-backup', version: 1, data: payload })).toEqual(payload);
  });

  it('accepts the legacy raw workspace shape', () => {
    const payload = { tasks: [], pages: [] };
    expect(extractBackupPayload(payload)).toEqual(payload);
  });

  it('migrates unversioned legacy backups through the schema 0 to 1 registry entry', () => {
    const payload = { tasks: [{ id: 'legacy-task' }], pages: [], xp: 4 };
    const migrated = extractBackupPayload(payload);
    expect(migrated).toEqual(payload);
    expect(migrated).not.toBe(payload);
  });

  it('rejects a migration path that has not been registered', () => {
    const payload = { tasks: [], pages: [] };
    expect(() => migrateWorkspacePayload(payload, 0, 2)).toThrow(/migration registered/i);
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

  it('rejects unsupported workspace schema versions', () => {
    expect(() => extractBackupPayload({ format: 'mission-os-backup', version: 1, schemaVersion: 99, data: { tasks: [], pages: [] } })).toThrow(/schema/i);
  });

  it('rejects a non-array collection before restore', () => {
    expect(() => extractBackupPayload({ tasks: [], pages: [], entries: {} })).toThrow(/entries/i);
  });

  it('rejects malformed records before restore', () => {
    expect(() => extractBackupPayload({ tasks: [{ title: 'Missing ID' }], pages: [] })).toThrow(/record ID/i);
    expect(() => extractBackupPayload({ tasks: [null], pages: [] })).toThrow(/record/i);
  });

  it('requires tasks and pages collections', () => {
    expect(() => extractBackupPayload({ tasks: [] })).toThrow(/required/i);
    expect(() => extractBackupPayload({ pages: [] })).toThrow(/required/i);
  });

  it('rejects non-finite XP values', () => {
    expect(() => extractBackupPayload({ tasks: [], pages: [], xp: Number.NaN })).toThrow(/XP/i);
  });

  it('accepts legacy backups that predate the Connections collection', () => {
    expect(extractBackupPayload({ tasks: [], pages: [] }).connections).toBeUndefined();
  });

  it('rejects malformed or duplicate connection records', () => {
    const malformed = { tasks: [], pages: [], connections: [
      { id: 'c1', fromType: 'unknown', fromId: 'a', toType: 'source', toId: 'b', label: 'related', createdAt: '2026-12-19T10:00:00.000Z' },
    ] };
    expect(() => extractBackupPayload(malformed)).toThrow(/connection/i);
    const duplicate = { tasks: [], pages: [], connections: [
      { id: 'c1', fromType: 'project', fromId: 'a', toType: 'source', toId: 'b', label: 'related', createdAt: '2026-12-19T10:00:00.000Z' },
      { id: 'c1', fromType: 'project', fromId: 'c', toType: 'source', toId: 'd', label: 'supports', createdAt: '2026-12-19T10:00:00.000Z' },
    ] };
    expect(() => extractBackupPayload(duplicate)).toThrow(/connection/i);
  });

  it('accepts legacy backups that predate the Memory sources collection', () => {
    expect(extractBackupPayload({ tasks: [], pages: [] }).sources).toBeUndefined();
  });

  it('rejects malformed stored Memory source records', () => {
    const malformed = {
      tasks: [], pages: [],
      sources: [{ id: 'source-1', title: 'Broken source', sourceType: 'unknown', url: '', notes: '', capturedAt: 'not-a-date', tags: [] }],
    };
    expect(() => validateStoredWorkspace(malformed)).toThrow(/Memory source/i);
  });

  it('rejects duplicate Memory source IDs in persisted workspaces', () => {
    const source = { id: 'source-1', title: 'Research source', sourceType: 'paper', url: 'https://example.org', notes: '', capturedAt: '2026-12-19T10:00:00.000Z', tags: [] };
    expect(() => validateStoredWorkspace({ tasks: [], pages: [], sources: [source, { ...source, title: 'Duplicate source' }] })).toThrow(/Duplicate Memory source ID/i);
  });

  it('rejects malformed Memory sources after extracting a backup envelope', () => {
    const extracted = extractBackupPayload({
      format: 'mission-os-backup',
      version: 1,
      data: {
        tasks: [],
        pages: [],
        sources: [{ id: 'source-bad', title: '', sourceType: 'unknown', url: '', notes: '', capturedAt: 'not-a-date', tags: [] }],
      },
    });
    expect(() => validateStoredWorkspace(extracted)).toThrow(/Invalid stored Memory source/i);
  });

  it('rejects readable but malformed stored database structures', () => {
    const malformed = {
      tasks: [], pages: [], databases: [{
        id: 'db-1',
        name: 'Experiments',
        properties: [{ id: 'p-1', name: 'Value', type: 'number' }],
        records: [{ id: 'r-1', values: null }],
      }],
    };
    expect(() => validateStoredWorkspace(malformed)).toThrow(/stored database record/i);
  });

  it('rejects invalid relation graphs in stored workspace snapshots', () => {
    const malformed = {
      tasks: [], pages: [], databases: [{
        id: 'db-1',
        name: 'Experiments',
        properties: [{ id: 'relation-1', name: 'Related', type: 'relation', relationDatabaseId: 'missing-db' }],
        records: [],
      }],
    };
    expect(() => validateStoredWorkspace(malformed)).toThrow(/relationships are invalid/i);
  });

  it('rejects malformed fields in persisted workspace records', () => {
    expect(() => validateStoredWorkspace({ tasks: [{ id: 't1', title: 42 }], pages: [] })).toThrow(/tasks field "title"/i);
    expect(() => validateStoredWorkspace({ tasks: [], pages: [{ id: 'p1', favorite: 'yes' }] })).toThrow(/pages field "favorite"/i);
    expect(() => validateStoredWorkspace({ tasks: [], pages: [], goals: [{ id: 'g1', milestones: [{ id: 'm1', title: 'Broken', done: 'no' }] }] })).toThrow(/goals field "milestones"/i);
    expect(() => validateStoredWorkspace({ tasks: [{ id: 't1' }, { id: 't1' }], pages: [] })).toThrow(/duplicate record ID/i);
  });

  it('accepts older records when newly introduced optional fields are absent', () => {
    expect(() => validateStoredWorkspace({ tasks: [{ id: 'legacy-task' }], pages: [{ id: 'legacy-page' }] })).not.toThrow();
  });

  it('does not mutate the supplied backup object', () => {
    const payload = { tasks: [], pages: [] };
    const envelope = { format: 'mission-os-backup', version: 1, data: payload };
    extractBackupPayload(envelope);
    expect(envelope).toEqual({ format: 'mission-os-backup', version: 1, data: payload });
  });
});
