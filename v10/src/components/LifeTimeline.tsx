import { BookOpen, CalendarDays, CheckCircle2, NotebookPen, Sparkles } from 'lucide-react';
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

export default function LifeTimeline({ data }: { data: State }) {
  const items = buildLifeTimeline(data);
  const grouped = items.reduce<Record<string, typeof items>>((result, item) => {
    const key = new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    (result[key] ||= []).push(item);
    return result;
  }, {});

  return <section className="life-timeline">
    <div className="page-heading">
      <div><div className="eyebrow">YOUR STORY, IN ORDER</div><h1>Life timeline</h1><p>A chronological view of things you captured, completed and practiced.</p></div>
      <div className="timeline-count">{items.length} moments</div>
    </div>
    {items.length ? <div className="timeline-list">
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
    </div> : <div className="panel timeline-empty"><CalendarDays size={25}/><h2>Your story starts here</h2><p>Journal entries, life events, completed missions, milestones, saved sources and habit check-ins appear here automatically.</p></div>}
    <p className="timeline-note">This timeline is a view of existing records. Editing or deleting a source record in its original section changes what appears here. Milestones only appear after you mark them complete, using the actual completion time.</p>
  </section>;
}
