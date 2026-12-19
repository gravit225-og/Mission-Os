import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link2, Plus, Trash2, ArrowRight, AlertCircle } from 'lucide-react';
import type { Connection, ConnectionEntityType, State } from '../domain/types';

type Props = {
  data: State;
  onAdd: (fromType: ConnectionEntityType, fromId: string, toType: ConnectionEntityType, toId: string, label: string) => void;
  onDelete: (id: string) => void;
  onNavigate: (type: ConnectionEntityType, id: string) => void;
};

type Option = { id: string; title: string; type: ConnectionEntityType; typeLabel: string };

const typeLabels: Record<ConnectionEntityType, string> = {
  mission: 'Mission', project: 'Project', goal: 'Goal', journal: 'Journal note', page: 'Knowledge page', source: 'Memory source',
};

function optionsFor(data: State): Option[] {
  return [
    ...data.tasks.map(x => ({ id:x.id, title:x.title, type:'mission' as const, typeLabel:typeLabels.mission })),
    ...data.projects.map(x => ({ id:x.id, title:x.name, type:'project' as const, typeLabel:typeLabels.project })),
    ...data.goals.map(x => ({ id:x.id, title:x.title, type:'goal' as const, typeLabel:typeLabels.goal })),
    ...data.entries.map(x => ({ id:x.id, title:x.title, type:'journal' as const, typeLabel:typeLabels.journal })),
    ...data.pages.map(x => ({ id:x.id, title:x.title, type:'page' as const, typeLabel:typeLabels.page })),
    ...data.sources.map(x => ({ id:x.id, title:x.title, type:'source' as const, typeLabel:typeLabels.source })),
  ];
}

export default function Connections({ data, onAdd, onDelete, onNavigate }: Props) {
  const options = useMemo(() => optionsFor(data), [data]);
  const [fromKey, setFromKey] = useState('');
  const [toKey, setToKey] = useState('');
  const [label, setLabel] = useState('supports');
  const keyOf = (type: ConnectionEntityType, id: string) => type + ':' + id;
  const byKey = new Map(options.map(item => [keyOf(item.type,item.id),item]));
  const getName = (type: ConnectionEntityType, id: string) => byKey.get(keyOf(type,id));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const from = options.find(x => keyOf(x.type,x.id)===fromKey);
    const to = options.find(x => keyOf(x.type,x.id)===toKey);
    if (!from || !to || fromKey===toKey || !label.trim()) return;
    onAdd(from.type,from.id,to.type,to.id,label);
  };
  const connections = [...data.connections].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));

  return <div className="connections-page">
    <div className="page-heading"><div><div className="eyebrow">CROSS-PILLAR KNOWLEDGE</div><h1>Connections</h1><p>Link the things you're learning, building and doing. Your workspace becomes a connected system.</p></div></div>
    <section className="panel connections-create">
      <div className="section-title"><h3><Link2 size={16}/> Create a connection</h3><span className="subtle-tag">{options.length} connectable records</span></div>
      {options.length < 2 ? <div className="empty-state"><p>Add at least two missions, projects, goals, journal notes, knowledge pages or Memory sources to connect them.</p></div> :
      <form onSubmit={submit} className="connection-form">
        <label>From<select value={fromKey} onChange={e=>setFromKey(e.target.value)} required><option value="">Choose a record</option>{options.map(x=><option key={keyOf(x.type,x.id)} value={keyOf(x.type,x.id)}>{x.typeLabel} · {x.title}</option>)}</select></label>
        <label>Relationship<select value={label} onChange={e=>setLabel(e.target.value)}><option value="supports">supports</option><option value="informs">informs</option><option value="part of">is part of</option><option value="inspired by">was inspired by</option><option value="documents">documents</option><option value="related to">is related to</option></select></label>
        <label>To<select value={toKey} onChange={e=>setToKey(e.target.value)} required><option value="">Choose a record</option>{options.map(x=><option key={keyOf(x.type,x.id)} value={keyOf(x.type,x.id)}>{x.typeLabel} · {x.title}</option>)}</select></label>
        <button className="primary-btn" type="submit" disabled={!fromKey||!toKey||fromKey===toKey}><Plus size={14}/>Connect records</button>
      </form>}
    </section>
    <section className="panel connections-list">
      <div className="section-title"><h3>Your connections</h3><span className="subtle-tag">{connections.length} saved</span></div>
      {!connections.length ? <div className="empty-state"><Link2 size={25}/><h3>Nothing connected yet</h3><p>Start with a project and link the missions, research and goals that support it.</p></div> :
      <div className="connection-items">{connections.map(connection=>{
        const from=getName(connection.fromType,connection.fromId),to=getName(connection.toType,connection.toId);
        return <article className="connection-item" key={connection.id}>
          <div className="connection-record">
            {from ? <button onClick={()=>onNavigate(from.type,from.id)}><small>{from.typeLabel}</small><b>{from.title}</b></button> : <span className="connection-missing"><AlertCircle size={13}/>Missing {typeLabels[connection.fromType]}</span>}
          </div>
          <div className="connection-relation"><span>{connection.label}</span><ArrowRight size={15}/></div>
          <div className="connection-record">
            {to ? <button onClick={()=>onNavigate(to.type,to.id)}><small>{to.typeLabel}</small><b>{to.title}</b></button> : <span className="connection-missing"><AlertCircle size={13}/>Missing {typeLabels[connection.toType]}</span>}
          </div>
          <button className="icon-btn connection-delete" aria-label="Delete connection" onClick={()=>onDelete(connection.id)}><Trash2 size={15}/></button>
        </article>;
      })}</div>}
    </section>
  </div>;
}
