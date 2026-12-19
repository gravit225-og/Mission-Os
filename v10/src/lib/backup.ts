import { migrateWorkspacePayload } from './workspaceMigrations';
import { validateDatabaseGraph, type IntegrityDatabase } from './database';
import { validateConnections } from '../domain/connections';

export type BackupPayload = Record<string, unknown> & {
  tasks: unknown[];
  pages: unknown[];
};

export const CURRENT_WORKSPACE_SCHEMA_VERSION = 1;

const COLLECTION_KEYS = [
  'tasks',
  'projects',
  'goals',
  'entries',
  'pages',
  'habits',
  'trackers',
  'databases',
  'sources',
  'connections',
] as const;

/**
 * Validate the backup envelope and top-level record identities before the
 * caller normalizes or replaces workspace state. Missing optional collections
 * remain valid for older backups; present collections must be well-formed.
 */
export function extractBackupPayload(parsed: unknown): BackupPayload {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup envelope');
  }

  const envelope = parsed as Record<string, unknown>;
  if (envelope.format !== undefined && envelope.format !== 'mission-os-backup') {
    throw new Error('Unrecognized backup format');
  }
  if (envelope.version !== undefined && envelope.version !== 1) {
    throw new Error('Unsupported backup version');
  }
  const sourceSchemaVersion = envelope.schemaVersion === undefined ? 0 : envelope.schemaVersion;
  if (typeof sourceSchemaVersion !== 'number' || !Number.isInteger(sourceSchemaVersion) || sourceSchemaVersion < 0 || sourceSchemaVersion > CURRENT_WORKSPACE_SCHEMA_VERSION) {
    throw new Error('Unsupported workspace schema version');
  }

  const incoming = envelope.data ?? envelope;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    throw new Error('Invalid workspace payload');
  }

  const payload = incoming as Record<string, unknown>;
  for (const key of COLLECTION_KEYS) {
    const collection = payload[key];
    if (collection !== undefined && !Array.isArray(collection)) {
      throw new Error('Invalid workspace collection: ' + key);
    }
    if (Array.isArray(collection)) {
      collection.forEach((record, index) => {
        if (!record || typeof record !== 'object' || Array.isArray(record)) {
          throw new Error('Invalid record in ' + key + ' at position ' + index);
        }
        const id = (record as Record<string, unknown>).id;
        if (typeof id !== 'string' || !id.trim()) {
          throw new Error('Missing or invalid record ID in ' + key + ' at position ' + index);
        }
      });
    }
  }
  if (!Array.isArray(payload.tasks) || !Array.isArray(payload.pages)) {
    throw new Error('Required workspace collections are missing');
  }
  if (payload.connections !== undefined) validateConnections(payload.connections);
  if (payload.xp !== undefined && (typeof payload.xp !== 'number' || !Number.isFinite(payload.xp))) {
    throw new Error('Invalid workspace XP value');
  }

  return migrateWorkspacePayload(payload as BackupPayload, sourceSchemaVersion, CURRENT_WORKSPACE_SCHEMA_VERSION);
}


function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validate data read from the primary browser store before the app trusts it.
 * This is intentionally non-mutating: a rejected IndexedDB snapshot remains
 * untouched so recovery can use the localStorage mirror instead.
 */
export function validateStoredWorkspace<T>(value: unknown): T {
  const payload = extractBackupPayload(value);
  const sources = payload.sources;
  if (Array.isArray(sources)) {
    const sourceTypes = ['conversation', 'article', 'video', 'paper', 'file', 'other'];
    for (const [sourceIndex, source] of sources.entries()) {
      if (!isObjectRecord(source) ||
          typeof source.id !== 'string' || !source.id.trim() ||
          typeof source.title !== 'string' || !source.title.trim() ||
          !sourceTypes.includes(String(source.sourceType)) ||
          typeof source.url !== 'string' ||
          typeof source.notes !== 'string' ||
          typeof source.capturedAt !== 'string' || !Number.isFinite(Date.parse(source.capturedAt)) ||
          !Array.isArray(source.tags) || !source.tags.every(tag => typeof tag === 'string')) {
        throw new Error('Invalid stored Memory source at position ' + sourceIndex);
      }
    }
  }

  const databases = payload.databases;
  if (databases !== undefined) {
    if (!Array.isArray(databases)) {
      throw new Error('Invalid stored workspace databases collection');
    }

    for (const [databaseIndex, database] of databases.entries()) {
      if (!isObjectRecord(database) ||
          typeof database.id !== 'string' || !database.id.trim() ||
          typeof database.name !== 'string' ||
          !Array.isArray(database.properties) ||
          !Array.isArray(database.records)) {
        throw new Error('Invalid stored database at position ' + databaseIndex);
      }

      for (const [propertyIndex, property] of database.properties.entries()) {
        if (!isObjectRecord(property) ||
            typeof property.id !== 'string' || !property.id.trim() ||
            typeof property.name !== 'string' ||
            !['text', 'number', 'date', 'select', 'checkbox', 'relation', 'rollup'].includes(String(property.type))) {
          throw new Error('Invalid stored database property at position ' + propertyIndex);
        }
      }

      for (const [recordIndex, record] of database.records.entries()) {
        if (!isObjectRecord(record) ||
            typeof record.id !== 'string' || !record.id.trim() ||
            !isObjectRecord(record.values)) {
          throw new Error('Invalid stored database record at position ' + recordIndex);
        }
        for (const [propertyId, fieldValue] of Object.entries(record.values)) {
          const validValue =
            typeof fieldValue === 'string' ||
            typeof fieldValue === 'boolean' ||
            (typeof fieldValue === 'number' && Number.isFinite(fieldValue)) ||
            (Array.isArray(fieldValue) && fieldValue.every(item => typeof item === 'string'));
          if (!validValue) {
            throw new Error('Invalid stored database value for property ' + propertyId);
          }
        }
      }
    }

    const issues = validateDatabaseGraph(databases as unknown as IntegrityDatabase[]);
    if (issues.length) {
      throw new Error('Stored workspace database relationships are invalid: ' +
        issues.slice(0, 3).map(issue => issue.message).join(' '));
    }
  }

  return value as T;
}
