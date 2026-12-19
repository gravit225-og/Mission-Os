import { describe, expect, it } from 'vitest';
import { buildLifeTimeline } from '../src/domain/timeline';
import type { State } from '../src/domain/types';

const empty = {
  entries: [], tasks: [], habits: [], goals: [], sources: [],
} as Pick<State, 'entries' | 'tasks' | 'habits'>;

describe('buildLifeTimeline', () => {
  it('combines journal entries, life events, completed missions and habit check-ins', () => {
    const items = buildLifeTimeline({
      entries: [
        { id: 'j1', title: 'A thought', content: 'Note body', type: 'Note', date: '2026-12-18T09:00:00Z', tags: [] },
        { id: 'e1', title: 'A day out', content: 'Went somewhere', type: 'Event', date: '2026-12-17T10:00:00Z', tags: [] },
      ],
      tasks: [
        { id: 't1', title: 'Finished project setup', notes: 'Done', status: 'Completed', priority: 'High', due: '', projectId: '', created: '2026-12-16T08:00:00Z', completedAt: '2026-12-18T12:00:00Z' },
        { id: 't2', title: 'Still open', notes: '', status: 'In progress', priority: 'Medium', due: '', projectId: '', created: '2026-12-18T08:00:00Z' },
      ],
      habits: [{ id: 'h1', name: 'Read', frequency: 'Daily', doneDates: ['2026-12-18', '2026-12-17', '2026-12-18'] }],\n      goals: [{ id: 'g1', title: 'Learn', description: '', targetDate: '', status: 'Active', created: '2026-12-01', milestones: [{ id: 'm1', title: 'Finish lesson', done: true, completedAt: '2026-12-18T13:00:00Z' }] }],\n      sources: [{ id: 's1', title: 'Research source', sourceType: 'paper', url: 'https://example.org', notes: '', capturedAt: '2026-12-18T14:00:00Z', tags: [] }],
    });
    expect(items.map(x => x.kind)).toEqual(['source', 'milestone', 'habit', 'mission-completed', 'journal', 'habit', 'life-event']);
    expect(items.map(x => x.title)).toContain('Finished project setup');
    expect(items.filter(x => x.kind === 'habit')).toHaveLength(2);\n    expect(items.find(x => x.kind === 'milestone')?.detail).toBe('Goal: Learn');
  });

  it('ignores invalid dates and does not invent completion dates for open missions', () => {
    const items = buildLifeTimeline({
      ...empty,
      entries: [{ id: 'bad', title: 'Bad date', content: '', type: 'Note', date: 'not-a-date', tags: [] }],
      tasks: [
        { id: 'open', title: 'Open mission', notes: '', status: 'In progress', priority: 'Low', due: '', projectId: '', created: '2026-12-18' },
        { id: 'undated', title: 'Completed but undated', notes: '', status: 'Completed', priority: 'Low', due: '', projectId: '', created: '2026-12-18' },
      ],
      habits: [{ id: 'h', name: 'Walk', frequency: 'Daily', doneDates: ['invalid'] }],
    });
    expect(items).toEqual([]);
  });

  it('does not mutate source records and sorts newest first', () => {
    const entries = [
      { id: 'old', title: 'Old', content: '', type: 'Note', date: '2026-01-01T00:00:00Z', tags: [] },
      { id: 'new', title: 'New', content: '', type: 'Note', date: '2026-12-01T00:00:00Z', tags: [] },
    ];
    const before = structuredClone(entries);
    const items = buildLifeTimeline({ ...empty, entries });
    expect(items.map(x => x.title)).toEqual(['New', 'Old']);
    expect(entries).toEqual(before);
  });
});
