import type { BackupPayload } from './backup';

type WorkspaceRecord = Record<string, unknown>;
type WorkspaceMigration = (payload: WorkspaceRecord) => WorkspaceRecord;

/**
 * Schema 0 represents backups created before schemaVersion metadata existed.
 * Its data shape is already compatible with schema 1, so this transition is
 * intentionally a non-destructive copy. Future shape changes belong in the
 * registry as a migration from the previous version to the next one.
 */
const WORKSPACE_MIGRATIONS: Record<number, WorkspaceMigration> = {
  0: payload => ({ ...payload }),
};

export function migrateWorkspacePayload(
  payload: BackupPayload,
  sourceVersion: number,
  targetVersion: number,
): BackupPayload {
  if (!Number.isInteger(sourceVersion) || sourceVersion < 0) {
    throw new Error('Invalid workspace schema version');
  }
  if (!Number.isInteger(targetVersion) || targetVersion < 0 || sourceVersion > targetVersion) {
    throw new Error('Unsupported workspace schema version');
  }

  let migrated: WorkspaceRecord = { ...payload };
  for (let version = sourceVersion; version < targetVersion; version += 1) {
    const migration = WORKSPACE_MIGRATIONS[version];
    if (!migration) {
      throw new Error('No workspace migration registered from schema version ' + version + ' to ' + (version + 1));
    }
    migrated = migration(migrated);
  }

  return migrated as BackupPayload;
}
