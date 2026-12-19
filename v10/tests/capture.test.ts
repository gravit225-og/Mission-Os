import { describe, expect, it } from 'vitest';
import { createCaptureCommand } from '../src/domain/capture';

const base = { kind: 'journal' as const, title: '', content: '', priority: 'Medium' as const, due: '', projectId: '', tags: '', sourceType: 'article' as const, url: '' };

describe('createCaptureCommand', () => {
  it('rejects an empty capture', () => expect(createCaptureCommand(base)).toBeNull());
  it('creates a journal note and defaults an empty title', () => {
    expect(createCaptureCommand({ ...base, content: 'A useful thought' })).toEqual({
      kind: 'entry', title: 'Untitled entry', content: 'A useful thought', entryType: 'Note', tags: [],
    });
  });
  it('maps idea, learning and event to the existing journal entry types', () => {
    for (const [kind, entryType] of [['idea','Idea'],['learning','Learning'],['event','Event']] as const) {
      expect(createCaptureCommand({ ...base, kind, title: 'Captured' })).toMatchObject({ kind: 'entry', title: 'Captured', entryType });
    }
  });
  it('normalizes and deduplicates tags', () => {
    expect(createCaptureCommand({ ...base, title: 'Idea', tags: 'space, research, space, , AI ' })).toMatchObject({ tags: ['space','research','AI'] });
  });
  it('creates a source record with provenance fields', () => {\n    expect(createCaptureCommand({ ...base, kind: 'source', title: 'Research paper', url: ' https://example.org/paper ', tags: 'space, science' })).toEqual({ kind: 'source', title: 'Research paper', sourceType: 'article', url: 'https://example.org/paper', notes: '', tags: ['space', 'science'] });\n  });\n  it('requires a title for a mission and preserves its execution fields', () => {
    expect(createCaptureCommand({ ...base, kind: 'mission', content: 'Notes only' })).toBeNull();
    expect(createCaptureCommand({ ...base, kind: 'mission', title: 'Build prototype', priority: 'High', due: '2026-12-22', projectId: 'p1' })).toEqual({
      kind: 'mission', title: 'Build prototype', notes: '', priority: 'High', due: '2026-12-22', projectId: 'p1',
    });
  });
  it('creates a knowledge page with initial content', () => {
    expect(createCaptureCommand({ ...base, kind: 'page', title: 'Orbital mechanics', content: 'Notes' })).toEqual({ kind: 'page', title: 'Orbital mechanics', content: 'Notes' });
  });
});
