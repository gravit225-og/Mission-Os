import { useMemo, useState } from 'react';
import { BookOpen, CalendarDays, CheckCircle2, NotebookPen, Search, Sparkles, X } from 'lucide-react';
import { buildLifeTimeline, type TimelineKind } from '../domain/timeline';
import type { State } from '../domain/types';

const labels: Record<TimelineKind, string> = {
  milestone: 'Goal milestone',
  source: 'Source saved',
  journal: 'Journal',
  'life-event': 'Life event',
  'mission-completed': 'Mission completed',
  habit: 'Habit',
};

const icons = {
  milestone: CheckCircle2,
  source: BookOpen,
  journal: NotebookPen,
  'life-event': CalendarDays,
  'mission-completed': CheckCircle2,
  habit: Sparkles,
};

const filters: { label: string; value: TimelineKind | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Journal', value: 'journal' },
  { label: 'Life events', value: 'life-event' },
  { label: 'Missions', value: 'mission-completed' },
  { label: 'Habits', value: 'habit' },
  { label: 'Milestones', value: 'milestone' },
  { label: 'Sources', value: 'source' },
];

export default function LifeTimeline({ data }: { data: State }) {
  const [kind, setKind] = useState<TimelineKind | 'all'>('all');
  const [query, setQuery] = useState('');
  const items = useMemo(() => buildLifeTimeline(data), [data]);
  const visibleItems = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return items.filter(item => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (!needle) return true;
      return [item.title, item.detail, labels[item.kind]].some(value => value.toLocaleLowerCase().includes(needle));
    });
  }, [items, kind, query]);
  const grouped = visibleItems.reduce<Record<string, typeof visibleItems>>((result, item) => {
    const key = new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    (result[key] ||= []).push(item);
    return result;
  }, {});
  const hasFilters = kind !== 'all' || query.trim().length > 0;

  return <section className="life-timeline">
    <div className="page-heading">
      <div><div className="eyebrow">YOUR STORY, IN ORDER</div><h1>Life timeline</h1><p>A chronological view of things you captured, completed and practiced.</p></div>
      <div className="timeline-count">{visibleItems.length}{hasFilters ? ` of ${items.length}` : ''} moments</div>
    </div>
    <div className="timeline-tools">
      <label className="timeline-search"><Search size={16}/><input aria-label="Search timeline" placeholder="Search moments..." value={query} onChange={event => setQuery(event.target.value)}/>{query && <button type="button" aria-label="Clear timeline search" onClick={() => setQuery('')}><X size={14}/></button>}</label>
      <div className="timeline-filters" role="group" aria-label="Filter timeline by type">
        {filters.map(filter => <button type="button" key={filter.value} aria-pressed={kind === filter.value} className={kind === filter.value ? 'selected' : ''} onClick={() => setKind(filter.value)}>{filter.label}</button>)}
      </div>
    </div>
    {visibleItems.length ? <div className="timeline-list">
      {Object.entries(grouped).map(([day, dayItems]) => <section className="timeline-day" key={day}>
        <h2>{day}</h2>
        <div className="timeline-day-items">
          {dayItems.map(item => {
            const Icon = icons[item.kind];
            return <article className="timeline-item" key={item.id}>
              <div className={`timeline-marker timeline-${item.kind}`}><Icon size={16}/></div>
              <div className="timeline-card">
                <div className="timeline-card-top"><span>{labels[item.kind]}</span><time>{new Date(item.date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</time></div>
                <h3>{item.title}</h3>
                {item.detail && <p>{item.detail}</p>}
              </div>
            </article>;
          })}
        </div>
      </section>)}
    </div> : <div className="panel timeline-empty"><CalendarDays size={25}/><h2>{items.length ? 'No matching moments' : 'Your story starts here'}</h2><p>{items.length ? 'Try another search or filter to see more of your timeline.' : 'Journal entries, life events, completed missions, milestones, saved sources and habit check-ins appear here automatically.'}{items.length > 0 && hasFilters && <button className="timeline-reset" onClick={() => { setKind('all'); setQuery(''); }}>Clear filters</button>}</p></div>}
    <p className="timeline-note">This timeline is a view of existing records. Editing or deleting a source record in its original section changes what appears here. Milestones only appear after you mark them complete, using the actual completion time.</p>
  </section>;
}
