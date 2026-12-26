export type DatabaseValue = string | number | boolean | string[];
export type IntegrityProperty = {
  id: string;
  name: string;
  type: 'text' | 'number' | 'date' | 'select' | 'checkbox' | 'relation' | 'rollup';
  relationDatabaseId?: string;
  relationPropertyId?: string;
  aggregate?: 'count' | 'sum' | 'average';
  rollupTargetPropertyId?: string;
};
export type IntegrityRecord = { id: string; values: Record<string, DatabaseValue> };
export type IntegrityDatabase = {
  id: string;
  name: string;
  properties: IntegrityProperty[];
  records: IntegrityRecord[];
};

export type IntegrityIssue = {
  code: 'duplicate-database-id' | 'duplicate-property-id' | 'duplicate-record-id' |
    'missing-relation-target' | 'missing-relation-property' | 'invalid-rollup-target' |
    'dangling-relation-record';
  databaseId: string;
  recordId?: string;
  propertyId?: string;
  message: string;
};

export function calculateRollup(
  source: IntegrityDatabase,
  record: IntegrityRecord,
  rollup: IntegrityProperty,
  databases: IntegrityDatabase[],
): number | string {
  const relation = source.properties.find(property =>
    property.id === rollup.relationPropertyId && property.type === 'relation'
  );
  if (!relation) return 'Configure relation';

  const target = databases.find(database => database.id === relation.relationDatabaseId);
  if (!target) return 'Missing database';

  const selected = record.values[relation.id];
  const selectedIds = Array.isArray(selected) ? new Set(selected) : new Set<string>();
  const related = target.records.filter(item => selectedIds.has(item.id));

  if (rollup.aggregate === 'count') return related.length;

  const targetProperty = target.properties.find(property =>
    property.id === rollup.rollupTargetPropertyId && property.type === 'number'
  );
  if (!targetProperty) return 'Choose numeric property';

  const numericValues = related
    .map(item => item.values[targetProperty.id])
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));

  if (rollup.aggregate === 'sum') {
    return numericValues.reduce((total, value) => total + value, 0);
  }
  if (rollup.aggregate === 'average') {
    return numericValues.length
      ? Math.round(numericValues.reduce((total, value) => total + value, 0) / numericValues.length * 100) / 100
      : 0;
  }
  return 'Invalid aggregate';
}

export function validateDatabaseGraph(databases: IntegrityDatabase[]): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];
  const databaseIds = new Set<string>();

  for (const database of databases) {
    if (databaseIds.has(database.id)) {
      issues.push({ code: 'duplicate-database-id', databaseId: database.id, message: 'Database IDs must be unique.' });
    }
    databaseIds.add(database.id);

    const propertyIds = new Set<string>();
    for (const property of database.properties) {
      if (propertyIds.has(property.id)) {
        issues.push({ code: 'duplicate-property-id', databaseId: database.id, propertyId: property.id, message: 'Property IDs must be unique within a database.' });
      }
      propertyIds.add(property.id);

      if (property.type === 'relation' || property.type === 'rollup') {
        const target = databases.find(candidate => candidate.id === property.relationDatabaseId);
        if (!target) {
          issues.push({ code: 'missing-relation-target', databaseId: database.id, propertyId: property.id, message: 'Relation points to a database that does not exist.' });
          continue;
        }
        if (property.type === 'rollup') {
          const relation = database.properties.find(candidate => candidate.id === property.relationPropertyId && candidate.type === 'relation');
          if (!relation || relation.relationDatabaseId !== target.id) {
            issues.push({ code: 'missing-relation-property', databaseId: database.id, propertyId: property.id, message: 'Rollup must reference a relation property targeting the selected database.' });
          }
          if (property.aggregate !== 'count' && !target.properties.some(candidate => candidate.id === property.rollupTargetPropertyId && candidate.type === 'number')) {
            issues.push({ code: 'invalid-rollup-target', databaseId: database.id, propertyId: property.id, message: 'Sum and average rollups require a numeric property in the related database.' });
          }
        }
      }
    }

    const recordIds = new Set<string>();
    for (const record of database.records) {
      if (recordIds.has(record.id)) {
        issues.push({ code: 'duplicate-record-id', databaseId: database.id, recordId: record.id, message: 'Record IDs must be unique within a database.' });
      }
      recordIds.add(record.id);

      for (const property of database.properties.filter(candidate => candidate.type === 'relation')) {
        const target = databases.find(candidate => candidate.id === property.relationDatabaseId);
        const value = record.values[property.id];
        if (!target || !Array.isArray(value)) continue;
        const targetIds = new Set(target.records.map(item => item.id));
        for (const relatedId of value) {
          if (!targetIds.has(relatedId)) {
            issues.push({ code: 'dangling-relation-record', databaseId: database.id, recordId: record.id, propertyId: property.id, message: 'Relation contains a record ID that no longer exists.' });
          }
        }
      }
    }
  }

  return issues;
}
