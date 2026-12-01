export type BackupPayload = Record<string, unknown> & {
  tasks: unknown[];
  pages: unknown[];
};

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

/** Validate the backup envelope before the caller normalizes or replaces workspace state. */
export function extractBackupPayload(parsed: unknown): BackupPayload {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup envelope');
  }

  const envelope = parsed as Record<string, unknown>;
  if (envelope.format && envelope.format !== 'mission-os-backup') {
    throw new Error('Unrecognized backup format');
  }
  if (envelope.version !== undefined && envelope.version !== 1) {
    throw new Error('Unsupported backup version');
  }

  const incoming = envelope.data ?? envelope;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    throw new Error('Invalid workspace payload');
  }

  const payload = incoming as Record<string, unknown>;
  for (const key of COLLECTION_KEYS) {
    if (payload[key] !== undefined && !Array.isArray(payload[key])) {
      throw new Error('Invalid workspace collection: ' + key);
    }
  }
  if (!Array.isArray(payload.tasks) || !Array.isArray(payload.pages)) {
    throw new Error('Required workspace collections are missing');
  }

  return payload as BackupPayload;
}
