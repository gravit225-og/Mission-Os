import { useState, type FormEvent } from 'react';
import { X, Plus } from 'lucide-react';
import type { Project, Priority } from '../domain/types';
import { createCaptureCommand, type CaptureKind } from '../domain/capture';

type Props = {
  projects: Project[];
  onClose: () => void;
  onCapture: (command: NonNullable<ReturnType<typeof createCaptureCommand>>) => void;
};

const kinds: { value: CaptureKind; label: string; description: string }[] = [
  { value: 'journal', label: 'Journal note', description: 'A thought, reflection or something worth remembering.' },
  { value: 'idea', label: 'Idea', description: 'A new possibility you want to explore.' },
  { value: 'learning', label: 'Learning', description: 'Something you discovered or understood.' },
  { value: 'event', label: 'Life event', description: 'A moment to place in your personal history.' },
  { value: 'mission', label: 'Mission', description: 'An action you want to move forward.' },
  { value: 'page', label: 'Knowledge page', description: 'A longer note to develop over time.' },
  { value: 'source', label: 'Source material', description: 'Save where an idea, fact or decision came from.' },
];

export default function QuickCaptureModal({ projects, onClose, onCapture }: Props) {
  const [kind, setKind] = useState<CaptureKind>('journal');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [due, setDue] = useState('');
  const [projectId, setProjectId] = useState('');
  const [tags, setTags] = useState('');
  const [sourceType, setSourceType] = useState<'conversation'|'article'|'video'|'paper'|'file'|'other'>('article');
  const [url, setUrl] = useState('');
  const selected = kinds.find(item => item.value === kind)!;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const command = createCaptureCommand({ kind, title, content, priority, due, projectId, tags, sourceType, url });
    if (command) onCapture(command);
  };

  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal quick-capture-modal" role="dialog" aria-modal="true" aria-label="Quick capture">
      <div className="modal-head">
        <div><div className="eyebrow">ONE INBOX · MANY DIRECTIONS</div><h2>Quick capture</h2></div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close capture"><X size={18}/></button>
      </div>
      <form onSubmit={submit}>
        <label>Capture as
          <select value={kind} onChange={event => setKind(event.target.value as CaptureKind)}>
            {kinds.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <p className="muted-text">{selected.description}</p>
        <label>{kind === 'mission' ? 'Mission title' : kind === 'page' ? 'Page title' : 'Title (optional)'}
          <input autoFocus value={title} onChange={event => setTitle(event.target.value)} placeholder={kind === 'mission' ? 'What needs to happen?' : 'Give this a title…'} required={kind === 'mission' || kind === 'page' || kind === 'source'}/>
        </label>
        <label>{kind === 'mission' ? 'Notes' : 'Your content'}
          <textarea value={content} onChange={event => setContent(event.target.value)} placeholder="Capture the details while they're fresh…" rows={4}/>
        </label>
        {kind === 'source' && <>
          <label>Source type<select value={sourceType} onChange={event => setSourceType(event.target.value as typeof sourceType)}>{['conversation','article','video','paper','file','other'].map(value=><option key={value} value={value}>{value[0].toUpperCase()+value.slice(1)}</option>)}</select></label>
          <label>URL or reference<input value={url} onChange={event=>setUrl(event.target.value)} placeholder="https://… (optional)"/></label>
        </>}
        {kind === 'mission' && <>
          <div className="form-row">
            <label>Priority<select value={priority} onChange={event => setPriority(event.target.value as Priority)}>{['Low','Medium','High','Critical'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label>Due date<input type="date" value={due} onChange={event => setDue(event.target.value)}/></label>
          </div>
          {projects.length > 0 && <label>Project<select value={projectId} onChange={event => setProjectId(event.target.value)}><option value="">No project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
        </>}
        {kind !== 'mission' && kind !== 'page' && <label>Tags (comma separated)<input value={tags} onChange={event => setTags(event.target.value)} placeholder="space, research, personal"/></label>}
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn"><Plus size={15}/>Capture</button>
        </div>
      </form>
    </div>
  </div>;
}
