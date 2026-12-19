import type { Connection } from './types';

const ENTITY_TYPES = ['mission', 'project', 'goal', 'journal', 'page', 'source'] as const;

export function validateConnections(value: unknown): asserts value is Connection[] {
  if (!Array.isArray(value)) throw new Error('Invalid workspace connections collection');
  const ids = new Set<string>();
  for (const [index, item] of value.entries()) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid connection at position ' + index);
    }
    const connection = item as Record<string, unknown>;
    if (typeof connection.id !== 'string' || !connection.id.trim() ||
        ids.has(connection.id) ||
        !ENTITY_TYPES.includes(connection.fromType as typeof ENTITY_TYPES[number]) ||
        !ENTITY_TYPES.includes(connection.toType as typeof ENTITY_TYPES[number]) ||
        typeof connection.fromId !== 'string' || !connection.fromId.trim() ||
        typeof connection.toId !== 'string' || !connection.toId.trim() ||
        (connection.fromType === connection.toType && connection.fromId === connection.toId) ||
        typeof connection.label !== 'string' || !connection.label.trim() ||
        typeof connection.createdAt !== 'string' || !Number.isFinite(Date.parse(connection.createdAt))) {
      throw new Error('Invalid connection at position ' + index);
    }
    ids.add(connection.id);
  }
}
