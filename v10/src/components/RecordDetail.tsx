import { ArrowLeft, ArrowRight, Link2 } from 'lucide-react';
import type { ConnectionEntityType, State } from '../domain/types';

type Props = {
  data: State;
  recordType: ConnectionEntityType;
  recordId: string;
  onBack: () => void;
  onNavigate: (type: ConnectionEntityType, id: string) => void;
};

type RecordInfo = { title: string; kind: string; description: string; metadata: string[]; url?: string };

function resolveRecord(data: State, type: ConnectionEntityType, id: string): RecordInfo | null {
  if (type === 'mission') {
    const item = data.tasks.find(x => x.id === id);
    return item ? { title: item.title, kind: 'Mission', description: item.notes || 'No notes added yet.', metadata: [item.status, item.priority, item.due ? 'Due ' + item.due : 'No due date'] } : null;
  }
  if (type === 'project') {
    const item = data.projects.find(x => x.id === id);
    if (!item) return null;
    const missions = data.tasks.filter(x => x.projectId === id);
    return { title: item.name, kind: 'Project', description: item.description || 'No project description yet.', metadata: [item.status, missions.length + ' linked missions', missions.filter(x => x.status === 'Completed').length + ' completed'] };
  }
  if (type === 'goal') {
    const item = data.goals.find(x => x.id === id);
    return item ? { title: item.title, kind: 'Goal', description: item.description || 'No goal description yet.', metadata: [item.status, item.milestones.length + ' milestones', item.milestones.filter(x => x.done).length + ' completed milestones'] } : null;
  }
  if (type === 'journal') {
    const item = data.entries.find(x => x.id === id);
    return item ? { title: item.title, kind: 'Journal note', description: item.content || 'No journal content yet.', metadata: [item.type, new Date(item.date).toLocaleDateString()] } : null;
  }
  if (type === 'page') {
    const item = data.pages.find(x => x.id === id);
    return item ? { title: item.title, kind: 'Knowledge page', description: item.content || (item.blocks || []).map(x => x.text).join('\n') || 'No page content yet.', metadata: ['Updated ' + new Date(item.updated).toLocaleDateString()] } : null;
  }
  const item = data.sources.find(x => x.id === id);
  return item ? { title: item.title, kind: 'Memory source', description: item.notes || 'No source notes added yet.', url: item.url, metadata: [item.sourceType, 'Captured ' + new Date(item.capturedAt).toLocaleDateString(), ...(item.tags || []).map(tag => '#' + tag)] } : null;
}

function label(type: ConnectionEntityType) {
  return ({ mission: 'Mission', project: 'Project', goal: 'Goal', journal: 'Journal note', page: 'Knowledge page', source: 'Memory source' })[type];
}

export default function RecordDetail({ data, recordType, recordId, onBack, onNavigate }: Props) {
  const record = resolveRecord(data, recordType, recordId);
  const related = data.connections.filter(connection =>
    (connection.fromType === recordType && connection.fromId === recordId) ||
    (connection.toType === recordType && connection.toId === recordId)
  );
  const findName = (type: ConnectionEntityType, id: string) => resolveRecord(data, type, id)?.title || 'Missing record';
  if (!record) return <section className="panel record-detail-empty"><h1>Record unavailable</h1><p>This record may have been deleted or is no longer in this workspace.</p><button className="secondary-btn" onClick={onBack}><ArrowLeft size={15}/>Back</button></section>;

  return <section className="record-detail-page">
    <button className="record-back-btn" onClick={onBack}><ArrowLeft size={15}/>Back to Connections</button>
    <header className="record-detail-header">
      <div className="eyebrow">{record.kind.toUpperCase()} · RECORD</div>
      <h1>{record.title}</h1>
      <p>{record.description}</p>
      {record.url && (record.url.startsWith('https://') || record.url.startsWith('http://')) && <a className="record-original-link" href={record.url} target="_blank" rel="noreferrer">Open original source</a>}
      <div className="record-detail-meta">{record.metadata.map((value, index) => <span key={index}>{value}</span>)}</div>
    </header>
    <section className="panel record-related">
      <div className="section-title"><h3><Link2 size={16}/> Related records</h3><span className="subtle-tag">{related.length} connections</span></div>
      {!related.length ? <div className="empty-state"><Link2 size={23}/><h3>No connections yet</h3><p>Use Connections to link this record to the projects, missions, goals and research around it.</p></div> :
        <div className="record-related-list">{related.map(connection => {
          const isFrom = connection.fromType === recordType && connection.fromId === recordId;
          const otherType = isFrom ? connection.toType : connection.fromType;
          const otherId = isFrom ? connection.toId : connection.fromId;
          return <button className="record-related-item" key={connection.id} onClick={() => onNavigate(otherType, otherId)}>
            <span className="record-related-copy"><small>{label(otherType)}</small><b>{findName(otherType, otherId)}</b></span>
            <span className="record-related-relation">{isFrom ? connection.label : '← ' + connection.label}</span>
            <ArrowRight size={15}/>
          </button>;
        })}</div>}
    </section>
  </section>;
}
