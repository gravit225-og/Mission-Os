import { useState } from 'react';
import { ArrowLeft, ArrowRight, Link2, Plus, CheckCircle2, Circle, FolderKanban, Target, BookOpen, FileText } from 'lucide-react';
import type { ConnectionEntityType, State } from '../domain/types';

type Props = {
  data: State;
  recordType: ConnectionEntityType;
  recordId: string;
  onBack: () => void;
  onNavigate: (type: ConnectionEntityType, id: string) => void;
  onToggleMission: (id: string) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onAddMilestone: (goalId: string, title: string) => void;
  onAddProjectMission: (projectId: string) => void;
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
    return { title: item.name, kind: 'Project workspace', description: item.description || 'A home for the missions, research and decisions behind this project.', metadata: [item.status, missions.length + ' missions', missions.filter(x => x.status === 'Completed').length + ' completed'] };
  }
  if (type === 'goal') {
    const item = data.goals.find(x => x.id === id);
    return item ? { title: item.title, kind: 'Goal workspace', description: item.description || 'A destination broken into measurable milestones.', metadata: [item.status, item.milestones.length + ' milestones', item.milestones.filter(x => x.done).length + ' completed'] } : null;
  }
  if (type === 'journal') {
    const item = data.entries.find(x => x.id === id);
    return item ? { title: item.title, kind: 'Journal note', description: item.content || 'No journal content yet.', metadata: [item.type, new Date(item.date).toLocaleDateString()] } : null;
  }
  if (type === 'page') {
    const item = data.pages.find(x => x.id === id);
    return item ? { title: item.title, kind: 'Knowledge page', description: item.content || (item.blocks || []).map(x => x.text).join('\\n') || 'No page content yet.', metadata: ['Updated ' + new Date(item.updated).toLocaleDateString()] } : null;
  }
  const item = data.sources.find(x => x.id === id);
  return item ? { title: item.title, kind: 'Memory source', description: item.notes || 'No source notes added yet.', url: item.url, metadata: [item.sourceType, 'Captured ' + new Date(item.capturedAt).toLocaleDateString(), ...(item.tags || []).map(tag => '#' + tag)] } : null;
}

function label(type: ConnectionEntityType) {
  return ({ mission: 'Mission', project: 'Project', goal: 'Goal', journal: 'Journal note', page: 'Knowledge page', source: 'Memory source' })[type];
}

export default function RecordDetail({ data, recordType, recordId, onBack, onNavigate, onToggleMission, onToggleMilestone, onAddMilestone, onAddProjectMission }: Props) {
  const record = resolveRecord(data, recordType, recordId);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const related = data.connections.filter(connection =>
    (connection.fromType === recordType && connection.fromId === recordId) ||
    (connection.toType === recordType && connection.toId === recordId)
  );
  const findName = (type: ConnectionEntityType, id: string) => resolveRecord(data, type, id)?.title || 'Missing record';
  if (!record) return <section className="panel record-detail-empty"><h1>Record unavailable</h1><p>This record may have been deleted or is no longer in this workspace.</p><button className="secondary-btn" onClick={onBack}><ArrowLeft size={15}/>Back</button></section>;

  const project = recordType === 'project' ? data.projects.find(x => x.id === recordId) : null;
  const projectMissions = project ? data.tasks.filter(x => x.projectId === project.id).sort((a,b)=>a.created.localeCompare(b.created)) : [];
  const goal = recordType === 'goal' ? data.goals.find(x => x.id === recordId) : null;
  const page = recordType === 'page' ? data.pages.find(x => x.id === recordId) : null;
  const linkedPages = page ? (page.linkedPageIds || []).map(id => data.pages.find(x => x.id === id)).filter(Boolean) : [];

  return <section className="record-detail-page">
    <button className="record-back-btn" onClick={onBack}><ArrowLeft size={15}/>Back to Connections</button>
    <header className="record-detail-header">
      <div className="eyebrow">{record.kind.toUpperCase()} · WORKSPACE</div>
      <h1>{record.title}</h1>
      <p>{record.description}</p>
      {record.url && (record.url.startsWith('https://') || record.url.startsWith('http://')) && <a className="record-original-link" href={record.url} target="_blank" rel="noreferrer">Open original source</a>}
      <div className="record-detail-meta">{record.metadata.map((value, index) => <span key={index}>{value}</span>)}</div>
    </header>

    {project && <section className="panel workspace-section">
      <div className="section-title"><h3><FolderKanban size={16}/> Project missions</h3><span className="subtle-tag">{projectMissions.length} total</span></div>
      {projectMissions.length ? <div className="workspace-record-list">{projectMissions.map(task=><div className="workspace-record-row" key={task.id}>
        <button className="workspace-record-open" onClick={()=>onNavigate('mission',task.id)}><span>{task.status==='Completed'?<CheckCircle2 size={16}/>:<Circle size={16}/>}</span><b>{task.title}</b><small>{task.priority} · {task.status}</small></button>
        <button className="workspace-record-action" onClick={()=>onToggleMission(task.id)}>{task.status==='Completed'?'Reopen':'Complete'}</button>
      </div>)}</div> : <div className="empty-state"><p>No missions belong to this project yet. Add the first step when you're ready.</p></div>}
      <button className="workspace-add-button" onClick={()=>onAddProjectMission(project.id)}><Plus size={14}/> Add mission to project</button>
    </section>}

    {goal && <section className="panel workspace-section">
      <div className="section-title"><h3><Target size={16}/> Goal milestones</h3><span className="subtle-tag">{goal.milestones.filter(x=>x.done).length}/{goal.milestones.length} complete</span></div>
      {goal.milestones.length ? <div className="workspace-record-list">{goal.milestones.map(m=><label className="workspace-milestone-row" key={m.id}><input type="checkbox" checked={m.done} onChange={()=>onToggleMilestone(goal.id,m.id)}/><span className={m.done?'done':''}>{m.title}</span></label>)}</div> : <div className="empty-state"><p>This goal has no milestones yet. Break it into the first concrete step.</p></div>}
      <form className="workspace-add-form" onSubmit={e=>{e.preventDefault();if(milestoneTitle.trim()){onAddMilestone(goal.id,milestoneTitle.trim());setMilestoneTitle('');}}}><input value={milestoneTitle} onChange={e=>setMilestoneTitle(e.target.value)} placeholder="Add a milestone..."/><button type="submit" disabled={!milestoneTitle.trim()}><Plus size={14}/> Add milestone</button></form>
    </section>}

    {page && <section className="panel workspace-section">
      <div className="section-title"><h3><BookOpen size={16}/> Page contents</h3><span className="subtle-tag">{page.blocks?.length || 0} blocks</span></div>
      <div className="knowledge-content-preview">{(page.blocks?.length ? page.blocks : [{id:'content',type:'paragraph',text:page.content}]).map(block=><div className={'knowledge-preview-block preview-'+block.type} key={block.id}>{block.text}</div>)}</div>
      {linkedPages.length>0 && <div className="workspace-linked-pages"><h4>Linked knowledge pages</h4>{linkedPages.map(item=>item&&<button key={item.id} onClick={()=>onNavigate('page',item.id)}><FileText size={14}/>{item.title}<ArrowRight size={14}/></button>)}</div>}
    </section>}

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
