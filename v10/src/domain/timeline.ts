import type { State } from './types';

export type TimelineKind = 'journal' | 'life-event' | 'mission-completed' | 'habit';
export type TimelineItem = {
  id: string;
  kind: TimelineKind;
  title: string;
  detail: string;
  date: string;
};

function validDate(value: string | undefined): boolean {
  return Boolean(value && Number.isFinite(Date.parse(value)));
}

/** Builds a read-only chronological projection. Original workspace records remain the source of truth. */
export function buildLifeTimeline(data: Pick<State, 'entries' | 'tasks' | 'habits'>): TimelineItem[] {
  const items: TimelineItem[] = [];

  for (const entry of data.entries) {
    if (!validDate(entry.date)) continue;
    const isEvent = entry.type.toLowerCase() === 'event';
    items.push({
      id: `entry:${entry.id}`,
      kind: isEvent ? 'life-event' : 'journal',
      title: entry.title || (isEvent ? 'Untitled life event' : 'Untitled journal entry'),
      detail: entry.content,
      date: entry.date,
    });
  }

  for (const task of data.tasks) {
    if (task.status !== 'Completed' || !validDate(task.completedAt)) continue;
    items.push({
      id: `mission:${task.id}`,
      kind: 'mission-completed',
      title: task.title,
      detail: task.notes,
      date: task.completedAt!,
    });
  }

  for (const habit of data.habits) {
    for (const day of new Set(habit.doneDates)) {
      if (!validDate(day)) continue;
      items.push({
        id: `habit:${habit.id}:${day}`,
        kind: 'habit',
        title: habit.name,
        detail: 'Habit completed',
        date: day.length === 10 ? `${day}T12:00:00` : day,
      });
    }
  }

  return items.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.id.localeCompare(b.id));
}
