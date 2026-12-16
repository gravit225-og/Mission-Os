import { migrateWorkspacePayload } from './workspaceMigrations';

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
  if (payload.xp !== undefined && (typeof payload.xp !== 'number' || !Number.isFinite(payload.xp))) {
    throw new Error('Invalid workspace XP value');
  }

  return migrateWorkspacePayload(payload as BackupPayload, sourceSchemaVersion, CURRENT_WORKSPACE_SCHEMA_VERSION);
}
