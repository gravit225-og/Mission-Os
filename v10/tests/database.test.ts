import { describe, expect, it } from 'vitest';
import { calculateRollup, validateDatabaseGraph, type IntegrityDatabase } from '../src/lib/database';
import { extractBackupPayload } from '../src/lib/backup';

const projects: IntegrityDatabase = {
  id: 'projects',
  name: 'Projects',
  properties: [
    { id: 'name', name: 'Name', type: 'text' },
    { id: 'estimate', name: 'Estimate', type: 'number' },
  ],
  records: [
    { id: 'p1', values: { name: 'Celestscape', estimate: 12 } },
    { id: 'p2', values: { name: 'Drawlex', estimate: 8 } },
  ],
};
const tasks: IntegrityDatabase = {
  id: 'tasks',
  name: 'Tasks',
  properties: [
    { id: 'project', name: 'Project', type: 'relation', relationDatabaseId: 'projects' },
    { id: 'estimate', name: 'Estimate', type: 'number' },
    { id: 'total', name: 'Total estimate', type: 'rollup', relationDatabaseId: 'projects', relationPropertyId: 'project', rollupTargetPropertyId: 'estimate', aggregate: 'sum' },
  ],
  records: [
    { id: 't1', values: { project: ['p1'], estimate: 3, total: 0 } },
    { id: 't2', values: { project: ['p1', 'p2'], estimate: 5, total: 0 } },
  ],
};

describe('database relations and rollups', () => {
  it('counts only related records that still exist', () => {
    expect(calculateRollup(tasks, tasks.records[1], { id: 'count', name: 'Count', type: 'rollup', relationDatabaseId: 'projects', relationPropertyId: 'project', aggregate: 'count' }, [tasks, projects])).toBe(2);
  });

  it('sums numeric values from related records', () => {
    const related: IntegrityDatabase = { ...projects, properties: [{ id: 'estimate', name: 'Estimate', type: 'number' }], records: [{ id: 'p1', values: { estimate: 12 } }, { id: 'p2', values: { estimate: 8 } }] };
    expect(calculateRollup(tasks, tasks.records[1], tasks.properties[2], [tasks, related])).toBe(20);
  });

  it('averages numeric values and rounds to two decimal places', () => {
    const related: IntegrityDatabase = { ...projects, properties: [{ id: 'estimate', name: 'Estimate', type: 'number' }], records: [{ id: 'p1', values: { estimate: 2 } }, { id: 'p2', values: { estimate: 3 } }, { id: 'p3', values: { estimate: 4 } }] };
    const record = { id: 't3', values: { project: ['p1', 'p2', 'p3'] } };
    expect(calculateRollup(tasks, record, { ...tasks.properties[2], aggregate: 'average' }, [tasks, related])).toBe(3);
  });

  it('ignores missing or non-numeric values rather than converting them to zero', () => {
    const related: IntegrityDatabase = { ...projects, properties: [{ id: 'estimate', name: 'Estimate', type: 'number' }], records: [{ id: 'p1', values: { estimate: 7 } }, { id: 'p2', values: { estimate: '' } }] };
    expect(calculateRollup(tasks, tasks.records[1], tasks.properties[2], [tasks, related])).toBe(7);
  });

  it('returns a clear state for missing relation configuration', () => {
    expect(calculateRollup(tasks, tasks.records[0], { id: 'r', name: 'R', type: 'rollup', relationPropertyId: 'absent' }, [tasks, projects])).toBe('Configure relation');
  });

  it('returns zero for an empty average', () => {
    expect(calculateRollup(tasks, { id: 'empty', values: { project: [] } }, { ...tasks.properties[2], aggregate: 'average' }, [tasks, projects])).toBe(0);
  });

  it('detects missing databases and malformed rollup targets', () => {
    const broken = { ...tasks, properties: [
      ...tasks.properties,
      { id: 'orphan', name: 'Orphan', type: 'relation' as const, relationDatabaseId: 'missing' },
      { id: 'bad-rollup', name: 'Bad rollup', type: 'rollup' as const, relationDatabaseId: 'projects', relationPropertyId: 'missing', aggregate: 'sum' as const, rollupTargetPropertyId: 'nope' },
    ] };
    const codes = validateDatabaseGraph([broken, projects]).map(issue => issue.code);
    expect(codes).toContain('missing-relation-target');
    expect(codes).toContain('missing-relation-property');
    expect(codes).toContain('invalid-rollup-target');
  });

  it('detects dangling relation IDs after a related record is deleted', () => {
    const broken = { ...tasks, records: [{ id: 't9', values: { project: ['deleted-project'] } }] };
    expect(validateDatabaseGraph([broken, projects]).some(issue => issue.code === 'dangling-relation-record')).toBe(true);
  });

  it('detects duplicate database, property and record IDs', () => {
    const duplicate = { ...projects, properties: [...projects.properties, projects.properties[0]], records: [...projects.records, projects.records[0]] };
    const codes = validateDatabaseGraph([projects, duplicate]).map(issue => issue.code);
    expect(codes).toContain('duplicate-database-id');
    expect(codes).toContain('duplicate-property-id');
    expect(codes).toContain('duplicate-record-id');
  });

  it('accepts a healthy related database graph', () => {
    expect(validateDatabaseGraph([tasks, projects])).toEqual([]);
  });

  it('runs a full relation, rollup, export, restore and deleted-record integrity scenario', () => {
    const workspace = {
      tasks: [],
      pages: [],
      databases: [tasks, projects],
    };
    const exported = JSON.stringify({
      format: 'mission-os-backup',
      version: 1,
      data: workspace,
    });
    const restored = extractBackupPayload(JSON.parse(exported));
    const restoredDatabases = restored.databases as IntegrityDatabase[];
    const restoredTasks = restoredDatabases.find(database => database.id === 'tasks')!;
    const restoredProjects = restoredDatabases.find(database => database.id === 'projects')!;

    expect(validateDatabaseGraph(restoredDatabases)).toEqual([]);
    expect(calculateRollup(restoredTasks, restoredTasks.records[1], restoredTasks.properties[2], restoredDatabases)).toBe(20);

    const afterDelete = restoredDatabases.map(database =>
      database.id === 'projects'
        ? { ...database, records: database.records.filter(record => record.id !== 'p1') }
        : database
    );
    expect(validateDatabaseGraph(afterDelete).some(issue =>
      issue.code === 'dangling-relation-record' &&
      issue.databaseId === 'tasks' &&
      issue.recordId === 't1'
    )).toBe(true);
  });

});
