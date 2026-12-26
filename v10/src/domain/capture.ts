import type { Priority } from './types';

export type CaptureKind = 'mission' | 'journal' | 'idea' | 'learning' | 'event' | 'page';

export type CaptureDraft = {
  kind: CaptureKind;
  title: string;
  content: string;
  priority: Priority;
  due: string;
  projectId: string;
  tags: string;
};

export type CaptureCommand =
  | { kind: 'mission'; title: string; notes: string; priority: Priority; due: string; projectId: string }
  | { kind: 'entry'; title: string; content: string; entryType: 'Note' | 'Idea' | 'Learning' | 'Event'; tags: string[] }
  | { kind: 'page'; title: string; content: string };

export function createCaptureCommand(draft: CaptureDraft): CaptureCommand | null {
  const title = draft.title.trim();
  const content = draft.content.trim();
  if (!title && !content) return null;

  if (draft.kind === 'mission') {
    if (!title) return null;
    return {
      kind: 'mission',
      title,
      notes: content,
      priority: draft.priority,
      due: draft.due,
      projectId: draft.projectId,
    };
  }

  if (draft.kind === 'page') {
    if (!title) return null;
    return { kind: 'page', title, content };
  }

  const entryType = draft.kind === 'idea' ? 'Idea'
    : draft.kind === 'learning' ? 'Learning'
    : draft.kind === 'event' ? 'Event'
    : 'Note';

  const tags = [...new Set(draft.tags.split(',').map(tag => tag.trim()).filter(Boolean))];
  return { kind: 'entry', title: title || 'Untitled entry', content, entryType, tags };
}
