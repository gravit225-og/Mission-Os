import { BookOpen, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Source } from '../domain/types';

const isSafeExternalUrl = (value: string) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const labels: Record<Source['sourceType'], string> = {
  conversation: 'Conversation', article: 'Article', video: 'Video', paper: 'Research paper', file: 'File', other: 'Other',
};

export default function MemoryLibrary({ sources, onAdd, onDelete }: { sources: Source[]; onAdd: () => void; onDelete: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...sources].filter(source => !q || [source.title, source.notes, source.url, source.sourceType, ...source.tags].join(' ').toLowerCase().includes(q))
      .sort((a, b) => Date.parse(b.capturedAt) - Date.parse(a.capturedAt));
  }, [sources, query]);

  return <section className="memory-library">
    <div className="page-heading">
      <div><div className="eyebrow">MEMORY OS · SOURCE OF CONTEXT</div><h1>Memory library</h1><p>Keep useful sources, conversations and research with their origin attached.</p></div>
      <button className="primary-btn" onClick={onAdd}><Plus size={16}/>Save a source</button>
    </div>
    <label className="memory-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search sources, notes and tags…"/></label>
    <div className="memory-summary"><span>{sources.length} saved sources</span><span>{filtered.length} shown</span></div>
    {filtered.length ? <div className="memory-grid">{filtered.map(source => <article className="panel memory-card" key={source.id}>
      <div className="memory-card-top"><span className="memory-kind">{labels[source.sourceType]}</span><time>{new Date(source.capturedAt).toLocaleDateString()}</time></div>
      <h2>{source.title}</h2>
      {source.notes && <p>{source.notes}</p>}
      {source.url && (isSafeExternalUrl(source.url) ? <a href={source.url} target="_blank" rel="noreferrer"><ExternalLink size={13}/>Open original source</a> : <span className="memory-source-reference">Saved reference: {source.url}</span>)}
      {!!(source.tags || []).length && <div className="memory-tags">{(source.tags || []).map(tag => <span key={tag}>#{tag}</span>)}</div>}
      <button className="icon-btn danger-hover memory-delete" aria-label={`Delete ${source.title}`} onClick={() => { if (confirm('Delete this saved source from Memory?')) onDelete(source.id); }}><Trash2 size={14}/></button>
    </article>)}</div> : <div className="panel timeline-empty"><BookOpen size={25}/><h2>{query ? 'No matching sources' : 'Your memory library is empty'}</h2><p>Save articles, videos, papers, conversations and files. Keep a note of why each source matters.</p>{!query && <button className="primary-btn" onClick={onAdd}><Plus size={15}/>Save your first source</button>}</div>}
  </section>;
}
