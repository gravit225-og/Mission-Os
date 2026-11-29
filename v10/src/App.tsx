import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, Archive, ArrowDownUp, ArrowRight, Bell, BookOpen, CalendarDays,
  Check, CheckCircle2, ChevronDown, ChevronRight, Circle, Command, Compass,
  Download, FileText, Flag, FolderKanban, Goal, Grid2X2, Home, Inbox,
  LayoutDashboard, ListTodo, Menu, MoreHorizontal, Plus, Search, Settings,
  Sparkles, Target, Trash2, TrendingUp, Upload, X, Zap, BookMarked, Clock3,
  PanelLeftClose, Moon, Sun, Filter, Hash, NotebookPen, Layers3, CircleHelp,
  Star, Link2, Heading2, List, ListOrdered, Quote, Code2, ChevronUp, FilePlus2
} from 'lucide-react';

type TaskStatus = 'Inbox' | 'Not started' | 'In progress' | 'Waiting' | 'Completed';
type Priority = 'Low' | 'Medium' | 'High' | 'Critical';
type Task = { id:string; title:string; notes:string; status:TaskStatus; priority:Priority; due:string; projectId:string; created:string; completedAt?:string };
type Project = { id:string; name:string; description:string; status:'Active'|'Paused'|'Completed'; color:string; created:string };
type Entry = { id:string; title:string; content:string; type:string; date:string; tags:string[] };
type BlockType = 'paragraph'|'heading'|'bullet'|'numbered'|'quote'|'code';
type ContentBlock = { id:string; type:BlockType; text:string };
type Page = { id:string; title:string; content:string; updated:string; favorite:boolean; blocks?:ContentBlock[]; parentId?:string|null; linkedPageIds?:string[] };
type Habit = { id:string; name:string; frequency:string; doneDates:string[] };
type Tracker = { id:string; name:string; unit:string; target:number; entries:{date:string;value:number}[] };
type Goal = { id:string; title:string; description:string; targetDate:string; status:'Active'|'Paused'|'Completed'; milestones:{id:string;title:string;done:boolean}[]; created:string };
type State = { tasks:Task[]; projects:Project[]; goals:Goal[]; entries:Entry[]; pages:Page[]; habits:Habit[]; trackers:Tracker[]; xp:number };
const KEY = 'mission-os-v10-workspace';
const today = () => new Date().toISOString().slice(0,10);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
const empty:State = { tasks:[], projects:[], goals:[], entries:[], pages:[], habits:[], trackers:[], xp:0 };
function load():State {
  try { const raw = localStorage.getItem(KEY); if (!raw) return empty; const parsed = JSON.parse(raw); const pages=(parsed.pages||[]).map((p:Page)=>({...p,blocks:p.blocks?.length?p.blocks:[{id:uid(),type:'paragraph' as BlockType,text:p.content||''}],parentId:p.parentId||null,linkedPageIds:p.linkedPageIds||[]})); return {...empty,...parsed,pages}; }
  catch { return empty; }
}
const nav = [
  {label:'Mission Control',icon:LayoutDashboard,group:'COMMAND'},
  {label:'Missions',icon:ListTodo,group:'COMMAND'},
  {label:'Projects',icon:FolderKanban,group:'COMMAND'},
  {label:'Goals',icon:Target,group:'COMMAND'},
  {label:'Calendar',icon:CalendarDays,group:'COMMAND'},
  {label:'Journal',icon:NotebookPen,group:'PERSONAL'},
  {label:'Knowledge',icon:BookOpen,group:'PERSONAL'},
  {label:'Trackers',icon:Activity,group:'PERSONAL'},
  {label:'Reviews',icon:TrendingUp,group:'PERSONAL'},
  {label:'Databases',icon:Grid2X2,group:'SYSTEM'},
];
const priorities:Priority[] = ['Low','Medium','High','Critical'];
const statuses:TaskStatus[] = ['Inbox','Not started','In progress','Waiting','Completed'];
const todayLabel = new Intl.DateTimeFormat('en',{weekday:'long',month:'long',day:'numeric'}).format(new Date());

export default function App() {
  const [data,setData] = useState<State>(load);
  const [active,setActive] = useState('Mission Control');
  const [mobileOpen,setMobileOpen] = useState(false);
  const [query,setQuery] = useState('');
  const [searchOpen,setSearchOpen] = useState(false);
  const [modal,setModal] = useState<'task'|'project'|'entry'|'page'|'habit'|'tracker'|'goal'|null>(null);
  const [selectedPage,setSelectedPage] = useState<string|null>(null);
  const [toast,setToast] = useState('');
  const [showCompleted,setShowCompleted] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(()=>{ localStorage.setItem(KEY,JSON.stringify(data)); },[data]);
  useEffect(()=>{ if(!toast) return; const t=window.setTimeout(()=>setToast(''),2600); return ()=>window.clearTimeout(t); },[toast]);

  const update = (fn:(d:State)=>State) => setData(d=>fn(d));
  const tasks = data.tasks;
  const activeTasks = tasks.filter(t=>t.status!=='Completed');
  const completedTasks = tasks.filter(t=>t.status==='Completed');
  const todayTasks = activeTasks.filter(t=>!t.due || t.due<=today());
  const mainMission = [...activeTasks].sort((a,b)=>priorities.indexOf(b.priority)-priorities.indexOf(a.priority))[0];
  const completion = tasks.length ? Math.round(completedTasks.length/tasks.length*100) : 0;
  const currentPage = data.pages.find(p=>p.id===selectedPage);

  const addTask = (title:string,priority:Priority,due:string,notes:string,projectId:string) => {
    if(!title.trim()) return;
    update(d=>({...d,tasks:[{id:uid(),title:title.trim(),notes,status:'Inbox',priority,due,projectId,created:new Date().toISOString()},...d.tasks]}));
    setModal(null); setToast('Mission added to your inbox');
  };
  const completeTask = (id:string) => update(d=>({...d,xp:d.xp+10,tasks:d.tasks.map(t=>t.id===id?{...t,status:'Completed',completedAt:new Date().toISOString()} as Task:t)}));
  const addProject = (name:string,description:string) => {
    if(!name.trim()) return;
    update(d=>({...d,projects:[{id:uid(),name:name.trim(),description,status:'Active',color:['#d99b87','#83a89a','#8e9cc7','#c5a36d'][d.projects.length%4],created:today()},...d.projects]}));
    setModal(null); setToast('Project created');
  };
  const addEntry = (title:string,content:string,type:string) => {
    if(!title.trim()&&!content.trim()) return;
    update(d=>({...d,entries:[{id:uid(),title:title.trim()||'Untitled entry',content,type,date:new Date().toISOString(),tags:[]},...d.entries]}));
    setModal(null); setToast('Captured in your journal');
  };
  const addPage = (title:string) => {
    if(!title.trim()) return;
    const p:Page={id:uid(),title:title.trim(),content:'',updated:new Date().toISOString(),favorite:false,blocks:[{id:uid(),type:'paragraph',text:''}],parentId:null,linkedPageIds:[]};
    update(d=>({...d,pages:[p,...d.pages]})); setSelectedPage(p.id); setActive('Knowledge'); setModal(null); setToast('Page created');
  };
  const addHabit = (name:string,frequency:string) => {
    if(!name.trim()) return;
    update(d=>({...d,habits:[{id:uid(),name:name.trim(),frequency,doneDates:[]},...d.habits]})); setModal(null); setToast('Habit added');
  };
  const addGoal = (title:string,description:string,targetDate:string) => {
    if(!title.trim()) return;
    update(d=>({...d,goals:[{id:uid(),title:title.trim(),description,targetDate,status:'Active',milestones:[],created:today()},...d.goals]})); setModal(null); setToast('Goal created');
  };
  const addGoalMilestone = (goalId:string,title:string) => {
    if(!title.trim()) return;
    update(d=>({...d,goals:d.goals.map(g=>g.id===goalId?{...g,milestones:[...g.milestones,{id:uid(),title:title.trim(),done:false}]}:g)}));
  };
  const toggleGoalMilestone = (goalId:string,milestoneId:string) => update(d=>({...d,goals:d.goals.map(g=>g.id===goalId?{...g,milestones:g.milestones.map(m=>m.id===milestoneId?{...m,done:!m.done}:m)}:g)}));
  const updateGoalStatus = (goalId:string,status:Goal['status']) => update(d=>({...d,goals:d.goals.map(g=>g.id===goalId?{...g,status}:g)}));
  const deleteGoal = (goalId:string) => update(d=>({...d,goals:d.goals.filter(g=>g.id!==goalId)}));
  const addTracker = (name:string,unit:string,target:number) => {
    if(!name.trim()) return;
    update(d=>({...d,trackers:[{id:uid(),name:name.trim(),unit,target,entries:[]},...d.trackers]})); setModal(null); setToast('Tracker created');
  };
  const toggleHabit = (id:string) => update(d=>({...d,habits:d.habits.map(h=>h.id===id?{...h,doneDates:h.doneDates.includes(today())?h.doneDates.filter(x=>x!==today()):[...h.doneDates,today()]}:h)}));
  const deleteTask = (id:string) => update(d=>({...d,tasks:d.tasks.filter(t=>t.id!==id)}));
  const exportData = () => {
    const blob=new Blob([JSON.stringify({format:'mission-os-backup',version:1,exportedAt:new Date().toISOString(),data},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='mission-os-backup.json'; a.click(); URL.revokeObjectURL(url); setToast('Backup exported');
  };
  const importData = async (file?:File) => {
    if(!file) return;
    try { const parsed=JSON.parse(await file.text()); const incoming=parsed.data??parsed; if(!Array.isArray(incoming.tasks)||!Array.isArray(incoming.pages)) throw new Error('Invalid backup'); if(!confirm('Replace your current workspace with this backup? Export your current data first if you need it.')) return; setData({...empty,...incoming}); setToast('Backup restored'); }
    catch { setToast('That backup file could not be read'); }
    if(importRef.current) importRef.current.value='';
  };
  const searchResults = useMemo(()=>{
    const q=query.trim().toLowerCase(); if(!q) return [];
    return [
      ...data.tasks.filter(x=>x.title.toLowerCase().includes(q)).map(x=>({id:x.id,title:x.title,type:'Mission',action:()=>setActive('Missions')})),
      ...data.projects.filter(x=>x.name.toLowerCase().includes(q)).map(x=>({id:x.id,title:x.name,type:'Project',action:()=>setActive('Projects')})),
      ...data.entries.filter(x=>(x.title+' '+x.content).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.title,type:'Journal',action:()=>setActive('Journal')})),
      ...data.pages.filter(x=>(x.title+' '+x.content+' '+(x.blocks||[]).map(b=>b.text).join(' ')).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.title,type:'Page',action:()=>{setActive('Knowledge');setSelectedPage(x.id);}})),
    ].slice(0,12);
  },[query,data]);

  const openAdd = (kind:'task'|'project'|'entry'|'page'|'habit'|'tracker'|'goal')=>setModal(kind);
  const title = active==='Mission Control'?'Mission Control':active;
  const subtitle = active==='Mission Control'?'A clear view of what matters today.':active==='Missions'?'Turn intention into action.':active==='Knowledge'?'Your connected library of thoughts and information.':'Your workspace, organized around the way you work.';

  return <div className="app-shell">
    <aside className={'sidebar '+(mobileOpen?'mobile-open':'')}>
      <div className="brand"><div className="brand-mark"><Compass size={19}/></div><div><strong>MISSION<span>OS</span></strong><small>PERSONAL OPERATING SYSTEM</small></div><button className="icon-btn sidebar-close" onClick={()=>setMobileOpen(false)}><X size={17}/></button></div>
      <button className="workspace-switch"><div className="workspace-avatar">M</div><span><b>My Workspace</b><small>Personal space</small></span><ChevronDown size={15}/></button>
      <div className="nav-scroll">
        {['COMMAND','PERSONAL','SYSTEM'].map(group=><div className="nav-group" key={group}><div className="nav-label">{group}</div>{nav.filter(n=>n.group===group).map(item=><button key={item.label} className={'nav-item '+(active===item.label?'active':'')} onClick={()=>{setActive(item.label);setMobileOpen(false);setSelectedPage(null);}}><item.icon size={17}/><span>{item.label}</span>{item.label==='Missions'&&activeTasks.length>0&&<em>{activeTasks.length}</em>}</button>)}</div>)}
      </div>
      <div className="sidebar-bottom"><div className="storage-note"><div className="storage-icon"><Zap size={15}/></div><div><b>Local workspace</b><small>Your data stays in this browser</small></div></div><button className={'nav-item '+(active==='Settings'?'active':'')} onClick={()=>{setActive('Settings');setMobileOpen(false);}}><Settings size={17}/><span>Settings & data</span></button><div className="profile"><div className="profile-avatar">U</div><div><b>Your workspace</b><small>Level {Math.floor(data.xp/100)+1} explorer</small></div><MoreHorizontal size={17}/></div></div>
    </aside>
    {mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="icon-btn mobile-menu" onClick={()=>setMobileOpen(true)}><Menu size={19}/></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><b>{title}</b></div></div><div className="top-actions"><div className="search-wrap"><Search size={16}/><input value={query} onFocus={()=>setSearchOpen(true)} onChange={e=>setQuery(e.target.value)} placeholder="Search everything..." onKeyDown={e=>{if(e.key==='Escape'){setSearchOpen(false);setQuery('');}}}/><kbd>⌘ K</kbd>{searchOpen&&query&&<div className="search-popover"><div className="popover-heading">SEARCH RESULTS</div>{searchResults.length?searchResults.map(r=><button key={r.type+r.id} onClick={()=>{r.action();setSearchOpen(false);setQuery('');}}><Search size={14}/><span>{r.title}</span><small>{r.type}</small></button>):<p>No matching records found.</p>}</div>}</div><button className="icon-btn" title="Notifications"><Bell size={17}/></button><div className="top-avatar">U</div></div></header>
      <div className="page-content" onClick={()=>{if(searchOpen&&!query)setSearchOpen(false);}}>
        {active==='Mission Control'&&<Dashboard data={data} mainMission={mainMission} todayTasks={todayTasks} completion={completion} onAdd={openAdd} onComplete={completeTask} onNavigate={setActive} onHabit={toggleHabit}/>}
        {active==='Missions'&&<Missions data={data} onAdd={()=>openAdd('task')} onComplete={completeTask} onDelete={deleteTask} showCompleted={showCompleted} setShowCompleted={setShowCompleted} onUpdate={(id,patch)=>update(d=>({...d,tasks:d.tasks.map(t=>t.id===id?{...t,...patch}:t)}))}/>}
        {active==='Projects'&&<Projects data={data} onAdd={()=>openAdd('project')} onOpenMissions={()=>setActive('Missions')}/>}
        {active==='Goals'&&<Goals data={data} onAdd={()=>openAdd('goal')} onAddMilestone={addGoalMilestone} onToggleMilestone={toggleGoalMilestone} onStatus={updateGoalStatus} onDelete={deleteGoal}/>}
        {active==='Calendar'&&<CalendarView data={data}/>}
        {active==='Journal'&&<Journal data={data} onAdd={()=>openAdd('entry')} onDelete={id=>update(d=>({...d,entries:d.entries.filter(e=>e.id!==id)}))}/>}
        {active==='Knowledge'&&<Knowledge data={data} selectedPage={currentPage} onAdd={()=>openAdd('page')} onSelect={setSelectedPage} onSave={(id,patch)=>update(d=>({...d,pages:d.pages.map(p=>p.id===id?{...p,...patch,updated:new Date().toISOString()}:p)}))} onDelete={id=>{update(d=>({...d,pages:d.pages.filter(p=>p.id!==id),pages:d.pages.map(p=>({...p,parentId:p.parentId===id?null:p.parentId,linkedPageIds:(p.linkedPageIds||[]).filter(x=>x!==id)}))}));setSelectedPage(null);}}/>}
        {active==='Trackers'&&<Trackers data={data} onAddHabit={()=>openAdd('habit')} onAddTracker={()=>openAdd('tracker')} onHabit={toggleHabit} onRecord={(id,value)=>update(d=>({...d,trackers:d.trackers.map(t=>t.id===id?{...t,entries:[...t.entries,{date:today(),value}]}:t)}))}/>}
        {active==='Reviews'&&<Reviews data={data} completion={completion}/>}
        {active==='Databases'&&<Databases data={data} onNavigate={setActive}/>}
        {active==='Settings'&&<SettingsPage data={data} onExport={exportData} onImport={()=>importRef.current?.click()} onReset={()=>{if(confirm('Delete all Mission OS data stored in this browser? This cannot be undone.')){setData(empty);setToast('Workspace cleared');}}}/>}
      </div>
    </main>
    <button className="quick-add" onClick={()=>openAdd('task')}><Plus size={19}/><span>Quick add</span></button>
    <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={e=>importData(e.target.files?.[0])}/>
    {modal&&<Modal kind={modal} projects={data.projects} onClose={()=>setModal(null)} onTask={addTask} onProject={addProject} onEntry={addEntry} onPage={addPage} onHabit={addHabit} onTracker={addTracker} onGoal={addGoal}/>}
    {toast&&<div className="toast"><CheckCircle2 size={16}/>{toast}</div>}
  </div>;
}

function PageHeader({eyebrow,title,description,action,actionLabel}:{eyebrow?:string;title:string;description:string;action?:()=>void;actionLabel?:string}) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow||'YOUR WORKSPACE'}</div><h1>{title}</h1><p>{description}</p></div>{action&&<button className="primary-btn" onClick={action}><Plus size={16}/>{actionLabel||'Create new'}</button>}</div>;
}
function SectionTitle({children,aside}:{children:React.ReactNode;aside?:React.ReactNode}) { return <div className="section-title"><h3>{children}</h3>{aside}</div>; }
function Empty({icon:Icon=Inbox,title,description,action,actionLabel}:{icon?:any;title:string;description:string;action?:()=>void;actionLabel?:string}) { return <div className="empty-state"><div className="empty-icon"><Icon size={22}/></div><b>{title}</b><p>{description}</p>{action&&<button className="text-action" onClick={action}><Plus size={15}/>{actionLabel||'Create one'}</button>}</div>; }
function Dashboard({data,mainMission,todayTasks,completion,onAdd,onComplete,onNavigate,onHabit}:{data:State;mainMission?:Task;todayTasks:Task[];completion:number;onAdd:(k:any)=>void;onComplete:(id:string)=>void;onNavigate:(s:string)=>void;onHabit:(id:string)=>void}) {
  return <><div className="welcome-row"><div><div className="eyebrow">{todayLabel.toUpperCase()}</div><h1>Make room for <span>what matters.</span></h1><p>Your command center is ready. Start wherever you are.</p></div><div className="level-card"><div className="level-top"><span>YOUR PROGRESS</span><Zap size={16}/></div><div className="level-number">LVL {Math.floor(data.xp/100)+1}<small>Explorer</small></div><div className="xp-track"><i style={{width:(data.xp%100)+'%'}}/></div><small>{data.xp%100} / 100 XP to next level</small></div></div>
    <div className="stats-grid"><Stat icon={ListTodo} label="Open missions" value={data.tasks.filter(t=>t.status!=='Completed').length} note="Ready when you are"/><Stat icon={FolderKanban} label="Active projects" value={data.projects.filter(p=>p.status==='Active').length} note="Things in motion"/><Stat icon={BookMarked} label="Journal entries" value={data.entries.length} note="Thoughts captured"/><Stat icon={CheckCircle2} label="Completed" value={data.tasks.filter(t=>t.status==='Completed').length} note={completion+'% of all missions'}/></div>
    <div className="dashboard-grid"><div className="panel main-mission-panel"><SectionTitle aside={<span className="subtle-tag">HIGHEST PRIORITY</span>}>Main mission</SectionTitle>{mainMission?<div className="featured-mission"><div className="mission-icon"><Flag size={20}/></div><div className="mission-copy"><span className={'priority '+mainMission.priority.toLowerCase()}>{mainMission.priority} priority</span><h2>{mainMission.title}</h2><p>{mainMission.notes||'Your next meaningful action starts here.'}</p><div className="mission-meta"><span><Clock3 size={13}/>{mainMission.due||'No deadline'}</span><span>{mainMission.status}</span></div></div><button className="complete-round" onClick={()=>onComplete(mainMission.id)} title="Complete mission"><Check size={18}/></button></div>:<Empty icon={Flag} title="Choose your main mission" description="Create a task and it will appear here as your highest-priority mission." action={()=>onAdd('task')} actionLabel="Create a mission"/>}</div>
      <div className="panel briefing-panel"><SectionTitle>Today's briefing</SectionTitle><div className="briefing-number">{todayTasks.length}<small> items to focus on</small></div><div className="briefing-line"><span>Tasks completed</span><b>{data.tasks.filter(t=>t.status==='Completed'&&t.completedAt?.slice(0,10)===today()).length}</b></div><div className="briefing-line"><span>Habits checked</span><b>{data.habits.filter(h=>h.doneDates.includes(today())).length}/{data.habits.length}</b></div><div className="briefing-line"><span>Upcoming projects</span><b>{data.projects.length}</b></div><button className="inline-link" onClick={()=>onNavigate('Reviews')}>View your progress <ArrowRight size={14}/></button></div>
      <div className="panel priorities-panel"><SectionTitle aside={<button className="inline-link" onClick={()=>onNavigate('Missions')}>All missions <ArrowRight size={14}/></button>}>Today's priorities</SectionTitle>{todayTasks.length?todayTasks.slice(0,5).map(t=><TaskRow key={t.id} task={t} onComplete={onComplete}/>):<Empty icon={CheckCircle2} title="Clear runway" description="No urgent missions. Add something when you're ready." action={()=>onAdd('task')}/>}</div>
      <div className="panel habits-panel"><SectionTitle aside={<button className="inline-link" onClick={()=>onNavigate('Trackers')}>Manage <ArrowRight size={14}/></button>}>Habits due today</SectionTitle>{data.habits.length?data.habits.slice(0,5).map(h=><button className="habit-row" key={h.id} onClick={()=>onHabit(h.id)}><span className={'habit-check '+(h.doneDates.includes(today())?'checked':'')}>{h.doneDates.includes(today())&&<Check size={13}/>}</span><span>{h.name}<small>{h.frequency}</small></span><span className="habit-state">{h.doneDates.includes(today())?'Done':'Mark done'}</span></button>):<Empty icon={Activity} title="No habits yet" description="Create a gentle reminder for something you want to practice." action={()=>onAdd('habit')} actionLabel="Add a habit"/>}</div>
    </div>
    <div className="quick-actions"><div><div className="eyebrow">GET IT OUT OF YOUR HEAD</div><h3>Quick capture</h3></div><button onClick={()=>onAdd('task')}><ListTodo size={17}/>Task</button><button onClick={()=>onAdd('entry')}><NotebookPen size={17}/>Journal</button><button onClick={()=>onAdd('page')}><FileText size={17}/>Page</button><button onClick={()=>onAdd('project')}><FolderKanban size={17}/>Project</button></div>
    <div className="bottom-grid"><div className="panel"><SectionTitle aside={<button className="inline-link" onClick={()=>onNavigate('Projects')}>View all <ArrowRight size={14}/></button>}>Active projects</SectionTitle>{data.projects.filter(p=>p.status==='Active').length?data.projects.filter(p=>p.status==='Active').slice(0,3).map(p=><div className="project-mini" key={p.id}><span className="project-dot" style={{background:p.color}}/><div><b>{p.name}</b><small>{data.tasks.filter(t=>t.projectId===p.id&&t.status==='Completed').length} completed missions</small></div><ChevronRight size={16}/></div>):<Empty icon={FolderKanban} title="Your next big thing" description="Projects give your missions a shared direction." action={()=>onAdd('project')} actionLabel="Create a project"/>}</div><div className="panel"><SectionTitle>Recent journal</SectionTitle>{data.entries.length?data.entries.slice(0,3).map(e=><div className="recent-entry" key={e.id}><span className="entry-type-dot"/><div><b>{e.title}</b><small>{e.type} · {new Date(e.date).toLocaleDateString()}</small></div></div>):<Empty icon={BookOpen} title="A space for your thoughts" description="Capture ideas, decisions and discoveries as they happen." action={()=>onAdd('entry')} actionLabel="Write an entry"/>}</div></div>
  </>;
}
function Stat({icon:Icon,label,value,note}:{icon:any;label:string;value:number;note:string}) { return <div className="stat-card"><div className="stat-icon"><Icon size={17}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>; }
function TaskRow({task,onComplete}:{task:Task;onComplete:(id:string)=>void}) { return <div className="task-row"><button className="task-check" onClick={()=>onComplete(task.id)} title="Complete"><Circle size={18}/></button><div className="task-row-copy"><b>{task.title}</b><small>{task.due?'Due '+task.due:'No due date'}</small></div><span className={'priority '+task.priority.toLowerCase()}>{task.priority}</span></div>; }

function Missions({data,onAdd,onComplete,onDelete,showCompleted,setShowCompleted,onUpdate}:{data:State;onAdd:()=>void;onComplete:(id:string)=>void;onDelete:(id:string)=>void;showCompleted:boolean;setShowCompleted:(v:boolean)=>void;onUpdate:(id:string,p:Partial<Task>)=>void}) {
 const list=data.tasks.filter(t=>showCompleted?t.status==='Completed':t.status!=='Completed');
 return <><PageHeader eyebrow="MISSION ENGINE" title="Missions" description="A home for the next actions that move things forward." action={onAdd} actionLabel="New mission"/><div className="toolbar"><div className="view-tabs"><button className={!showCompleted?'selected':''} onClick={()=>setShowCompleted(false)}>Open <span>{data.tasks.filter(t=>t.status!=='Completed').length}</span></button><button className={showCompleted?'selected':''} onClick={()=>setShowCompleted(true)}>Completed <span>{data.tasks.filter(t=>t.status==='Completed').length}</span></button></div><span className="toolbar-note">One list, one source of truth</span></div>{list.length?<div className="panel task-list">{list.map(t=><div className="mission-list-row" key={t.id}><button className="task-check" onClick={()=>t.status==='Completed'?onUpdate(t.id,{status:'Inbox',completedAt:undefined}):onComplete(t.id)}>{t.status==='Completed'?<CheckCircle2 size={19}/>:<Circle size={19}/>}</button><div className="mission-list-main"><b>{t.title}</b>{t.notes&&<small>{t.notes}</small>}<div className="row-meta">{t.due&&<span><CalendarDays size={12}/>{t.due}</span>}<span className={'priority '+t.priority.toLowerCase()}>{t.priority}</span></div></div><select value={t.status} onChange={e=>onUpdate(t.id,{status:e.target.value as TaskStatus})}>{statuses.map(s=><option key={s}>{s}</option>)}</select><button className="icon-btn danger-hover" onClick={()=>onDelete(t.id)} title="Delete mission"><Trash2 size={16}/></button></div>)}</div>:<div className="panel"><Empty icon={ListTodo} title={showCompleted?'No completed missions yet':'A fresh start'} description={showCompleted?'Completed work will collect here.':'Create a mission, give it a priority and take the first step.'} action={onAdd} actionLabel="Create a mission"/></div>}</>;
}
function Projects({data,onAdd,onOpenMissions}:{data:State;onAdd:()=>void;onOpenMissions:()=>void}) {
 return <><PageHeader eyebrow="BUILD SOMETHING" title="Projects" description="Longer journeys, broken into smaller missions." action={onAdd} actionLabel="New project"/>{data.projects.length?<div className="project-grid">{data.projects.map(p=>{const ts=data.tasks.filter(t=>t.projectId===p.id);const done=ts.filter(t=>t.status==='Completed').length;const pct=ts.length?Math.round(done/ts.length*100):0;return <div className="panel project-card" key={p.id}><div className="project-card-top"><span className="project-dot large" style={{background:p.color}}/><span className="status-pill">{p.status}</span><button className="icon-btn"><MoreHorizontal size={17}/></button></div><h2>{p.name}</h2><p>{p.description||'A space for the work behind this idea.'}</p><div className="project-progress"><div><span>Mission progress</span><b>{pct}%</b></div><div className="progress-track"><i style={{width:pct+'%',background:p.color}}/></div></div><div className="project-footer"><span>{done}/{ts.length} missions</span><button className="inline-link" onClick={onOpenMissions}>View missions <ArrowRight size={13}/></button></div></div>})}</div>:<div className="panel"><Empty icon={FolderKanban} title="Nothing in the workshop yet" description="Create a project to give related missions, notes and milestones a shared home." action={onAdd} actionLabel="Create your first project"/></div>}</>;
}
function Goals({data,onAdd,onAddMilestone,onToggleMilestone,onStatus,onDelete}:{data:State;onAdd:()=>void;onAddMilestone:(goalId:string,title:string)=>void;onToggleMilestone:(goalId:string,milestoneId:string)=>void;onStatus:(goalId:string,status:Goal['status'])=>void;onDelete:(goalId:string)=>void}) {
 const active=data.goals.filter(g=>g.status==='Active').length;
 return <><PageHeader eyebrow="DIRECTION & DESTINATION" title="Goals" description="Turn long-term direction into milestones you can actually move." action={onAdd} actionLabel="New goal"/>
 <div className="stats-grid"><Stat icon={Target} label="Total goals" value={data.goals.length} note="Destinations defined"/><Stat icon={Flag} label="Active goals" value={active} note="Currently in motion"/><Stat icon={CheckCircle2} label="Milestones done" value={data.goals.reduce((n,g)=>n+g.milestones.filter(m=>m.done).length,0)} note="Steps completed"/><Stat icon={TrendingUp} label="Milestones left" value={data.goals.reduce((n,g)=>n+g.milestones.filter(m=>!m.done).length,0)} note="Next steps ahead"/></div>
 {data.goals.length?<div className="goal-grid">{data.goals.map(g=>{const done=g.milestones.filter(m=>m.done).length;const pct=g.milestones.length?Math.round(done/g.milestones.length*100):0;return <article className="panel goal-card" key={g.id}><div className="goal-card-head"><span className="goal-icon"><Target size={18}/></span><select aria-label="Goal status" value={g.status} onChange={e=>onStatus(g.id,e.target.value as Goal['status'])}><option>Active</option><option>Paused</option><option>Completed</option></select><button className="icon-btn danger-hover" title="Delete goal" onClick={()=>{if(confirm('Delete this goal and its milestones?'))onDelete(g.id);}}><Trash2 size={15}/></button></div><h2>{g.title}</h2><p>{g.description||'A destination worth making progress toward.'}</p><div className="goal-progress-label"><span>Milestone progress</span><b>{pct}%</b></div><div className="progress-track"><i style={{width:pct+'%'}}/></div><div className="goal-meta"><span>{done} of {g.milestones.length} milestones</span><span>{g.targetDate?'Target '+g.targetDate:'No target date'}</span></div><div className="goal-milestones"><div className="goal-milestone-heading">MILESTONES</div>{g.milestones.map(m=><label className="goal-milestone" key={m.id}><input type="checkbox" checked={m.done} onChange={()=>onToggleMilestone(g.id,m.id)}/><span className={m.done?'done':''}>{m.title}</span></label>)}<GoalMilestoneInput onAdd={title=>onAddMilestone(g.id,title)}/></div></article>})}</div>:<div className="panel"><Empty icon={Goal} title="Give your next chapter a destination" description="Create a goal, add milestones and track progress as you complete each step." action={onAdd} actionLabel="Create your first goal"/></div>}</>;
}
function GoalMilestoneInput({onAdd}:{onAdd:(title:string)=>void}) {
 const [value,setValue]=useState('');
 return <form className="goal-milestone-add" onSubmit={e=>{e.preventDefault();if(value.trim()){onAdd(value);setValue('');}}}><input value={value} onChange={e=>setValue(e.target.value)} placeholder="Add a milestone..."/><button type="submit" disabled={!value.trim()} aria-label="Add milestone"><Plus size={15}/></button></form>;
}
function CalendarView({data}:{data:State}) {
 const [month,setMonth]=useState(new Date()); const first=new Date(month.getFullYear(),month.getMonth(),1); const start=(first.getDay()+6)%7; const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate(); const cells=Array.from({length:Math.ceil((start+count)/7)*7},(_,i)=>i-start+1);
 return <><PageHeader eyebrow="TIME SYSTEM" title="Calendar" description="A simple view of dated missions and captured moments."/><div className="panel calendar-panel"><div className="calendar-head"><button className="icon-btn" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronRight className="flip" size={18}/></button><h2>{month.toLocaleDateString('en',{month:'long',year:'numeric'})}</h2><button className="icon-btn" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight size={18}/></button></div><div className="calendar-grid">{['MON','TUE','WED','THU','FRI','SAT','SUN'].map(x=><div className="calendar-weekday" key={x}>{x}</div>)}{cells.map((n,i)=>{const date=n>0&&n<=count?new Date(month.getFullYear(),month.getMonth(),n).toISOString().slice(0,10):'';const items=data.tasks.filter(t=>t.due===date);return <div className={'calendar-cell '+(!date?'muted':'')+(date===today()?' today':'')} key={i}><span>{date?n:''}</span>{items.slice(0,2).map(t=><small key={t.id} title={t.title}>{t.title}</small>)}</div>})}</div></div></>;
}
function Journal({data,onAdd,onDelete}:{data:State;onAdd:()=>void;onDelete:(id:string)=>void}) {
 const [filter,setFilter]=useState('All'); const entries=data.entries.filter(e=>filter==='All'||e.type===filter);
 return <><PageHeader eyebrow="PERSONAL MEMORY" title="Journal" description="A searchable history of ideas, learning, decisions and everyday moments." action={onAdd} actionLabel="Capture entry"/><div className="toolbar"><div className="view-tabs">{['All','Note','Idea','Learning','Decision','Reflection','Event'].map(x=><button key={x} className={filter===x?'selected':''} onClick={()=>setFilter(x)}>{x}</button>)}</div></div>{entries.length?<div className="timeline">{entries.map(e=><article className="panel journal-card" key={e.id}><div className="journal-date"><span>{new Date(e.date).toLocaleDateString('en',{day:'2-digit'})}</span><small>{new Date(e.date).toLocaleDateString('en',{month:'short',year:'numeric'})}</small></div><div className="journal-body"><div className="entry-kicker">{e.type.toUpperCase()}</div><h2>{e.title}</h2><p>{e.content}</p></div><button className="icon-btn danger-hover" onClick={()=>onDelete(e.id)}><Trash2 size={16}/></button></article>)}</div>:<div className="panel"><Empty icon={NotebookPen} title="Your story starts here" description="Capture a thought, a discovery or a decision. Organize it later." action={onAdd} actionLabel="Write your first entry"/></div>}</>;
}
function Knowledge({data,selectedPage,onAdd,onSelect,onSave,onDelete}:{data:State;selectedPage?:Page;onAdd:()=>void;onSelect:(id:string)=>void;onSave:(id:string,p:Partial<Page>)=>void;onDelete:(id:string)=>void}) {
 const ordered=[...data.pages].sort((a,b)=>Number(b.favorite)-Number(a.favorite));
 const depth=(p:Page)=>{let n=0,parent=p.parentId,seen=new Set<string>();while(parent&&!seen.has(parent)){seen.add(parent);const next=data.pages.find(x=>x.id===parent);if(!next)break;n++;parent=next.parentId;}return Math.min(n,4);};
 return <><PageHeader eyebrow="KNOWLEDGE UNIVERSE" title="Knowledge" description="A connected library for research, plans, ideas and everything worth keeping." action={onAdd} actionLabel="New page"/><div className="knowledge-layout"><div className="panel page-list"><div className="knowledge-list-head"><span>YOUR LIBRARY</span><b>{data.pages.length} pages</b></div>{ordered.length?ordered.map(p=><button key={p.id} style={{paddingLeft:12+depth(p)*15}} className={'page-list-item '+(selectedPage?.id===p.id?'selected':'')} onClick={()=>onSelect(p.id)}><FileText size={15}/><span>{p.title}<small>{p.favorite?'★ Favorite · ':''}{new Date(p.updated).toLocaleDateString()}</small></span>{p.favorite&&<Star size={12} className="favorite-star"/>}<ChevronRight size={14}/></button>):<Empty icon={FileText} title="An empty library" description="Create a page to start building your knowledge base." action={onAdd} actionLabel="Create a page"/>}</div>{selectedPage?<PageEditor key={selectedPage.id} page={selectedPage} pages={data.pages} onSave={p=>onSave(selectedPage.id,p)} onDelete={()=>onDelete(selectedPage.id)}/>:<div className="panel editor-placeholder"><BookOpen size={28}/><h3>Choose a page</h3><p>Select a page from your library or create a new one.</p></div>}</div></>;
}
function PageEditor({page,pages,onSave,onDelete}:{page:Page;pages:Page[];onSave:(p:Partial<Page>)=>void;onDelete:()=>void}) {
 const [title,setTitle]=useState(page.title);
 const [blocks,setBlocks]=useState<ContentBlock[]>(page.blocks?.length?page.blocks:[{id:uid(),type:'paragraph',text:page.content||''}]);
 const [parentId,setParentId]=useState(page.parentId||'');
 const [linkedPageIds,setLinkedPageIds]=useState<string[]>(page.linkedPageIds||[]);
 const [favorite,setFavorite]=useState(page.favorite);
 useEffect(()=>{setTitle(page.title);setBlocks(page.blocks?.length?page.blocks:[{id:uid(),type:'paragraph',text:page.content||''}]);setParentId(page.parentId||'');setLinkedPageIds(page.linkedPageIds||[]);setFavorite(page.favorite);},[page.id]);
 useEffect(()=>{const content=blocks.map(b=>b.text).join('\n\n');const t=window.setTimeout(()=>onSave({title,blocks,content,parentId:parentId||null,linkedPageIds,favorite}),500);return()=>window.clearTimeout(t);},[title,blocks,parentId,linkedPageIds,favorite]);
 const addBlock=(type:BlockType)=>setBlocks(b=>[...b,{id:uid(),type,text:''}]);
 const patchBlock=(id:string,text:string)=>setBlocks(b=>b.map(x=>x.id===id?{...x,text}:x));
 const moveBlock=(i:number,delta:number)=>setBlocks(b=>{const j=i+delta;if(j<0||j>=b.length)return b;const a=[...b];[a[i],a[j]]=[a[j],a[i]];return a;});
 const removeBlock=(id:string)=>setBlocks(b=>b.length>1?b.filter(x=>x.id!==id):[{id:uid(),type:'paragraph',text:''}]);
 const linkOptions=pages.filter(p=>p.id!==page.id);
 return <div className="panel page-editor"><div className="editor-toolbar"><span><CheckCircle2 size={14}/> Autosaved locally</span><div className="editor-actions"><button className={'icon-btn '+(favorite?'is-favorite':'')} title="Toggle favorite" onClick={()=>setFavorite(v=>!v)}><Star size={16}/></button><button className="icon-btn danger-hover" title="Delete page" onClick={onDelete}><Trash2 size={16}/></button></div></div><input className="page-title-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Untitled page"/><div className="page-organization"><label>Parent page<select value={parentId} onChange={e=>setParentId(e.target.value)}><option value="">No parent · Top level</option>{pages.filter(p=>p.id!==page.id).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>Related pages<select value="" onChange={e=>{const v=e.target.value;if(v&&!linkedPageIds.includes(v))setLinkedPageIds(x=>[...x,v]);}}><option value="">Link another page…</option>{linkOptions.filter(p=>!linkedPageIds.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label></div>{linkedPageIds.length>0&&<div className="linked-pages"><Link2 size={13}/>{linkedPageIds.map(id=>{const p=pages.find(x=>x.id===id);return p?<button key={id} onClick={()=>{const el=document.querySelector('[data-page-id="'+id+'"]');el?.scrollIntoView({behavior:'smooth',block:'center'});}}>{p.title}<X size={11} onClick={e=>{e.stopPropagation();setLinkedPageIds(x=>x.filter(v=>v!==id));}}/></button>:null;})}</div>}<div className="block-toolbar"><span>ADD BLOCK</span><button onClick={()=>addBlock('paragraph')}>Text</button><button onClick={()=>addBlock('heading')}><Heading2 size={14}/>Heading</button><button onClick={()=>addBlock('bullet')}><List size={14}/>Bullet</button><button onClick={()=>addBlock('numbered')}><ListOrdered size={14}/>Number</button><button onClick={()=>addBlock('quote')}><Quote size={14}/>Quote</button><button onClick={()=>addBlock('code')}><Code2 size={14}/>Code</button></div><div className="block-canvas" data-page-id={page.id}>{blocks.map((b,i)=><div className={'content-block block-'+b.type} key={b.id}><div className="block-controls"><select aria-label="Block type" value={b.type} onChange={e=>setBlocks(x=>x.map(v=>v.id===b.id?{...v,type:e.target.value as BlockType}:v))}><option value="paragraph">Text</option><option value="heading">Heading</option><option value="bullet">Bullet</option><option value="numbered">Numbered</option><option value="quote">Quote</option><option value="code">Code</option></select><button title="Move up" disabled={i===0} onClick={()=>moveBlock(i,-1)}><ChevronUp size={13}/></button><button title="Move down" disabled={i===blocks.length-1} onClick={()=>moveBlock(i,1)}><ChevronDown size={13}/></button><button title="Remove block" onClick={()=>removeBlock(b.id)}><X size={13}/></button></div><div className="block-input-wrap">{b.type==='bullet'&&<span>•</span>}{b.type==='numbered'&&<span>{i+1}.</span>}<textarea className={'block-input '+b.type} value={b.text} onChange={e=>patchBlock(b.id,e.target.value)} rows={b.type==='heading'?1:b.type==='code'?4:2} placeholder={b.type==='heading'?'Heading':b.type==='quote'?'Quote':b.type==='code'?'Write code or a snippet…':'Start writing…'}/></div></div>)}</div><div className="editor-footnote">Structured blocks · Local autosave · Page links · Nested organization</div></div>;
}
function Trackers({data,onAddHabit,onAddTracker,onHabit,onRecord}:{data:State;onAddHabit:()=>void;onAddTracker:()=>void;onHabit:(id:string)=>void;onRecord:(id:string,v:number)=>void}) {
 return <><PageHeader eyebrow="PROGRESS LAB" title="Trackers" description="Notice patterns and measure what matters, without turning life into a scoreboard."/><div className="tracker-columns"><section><div className="subsection-head"><div><h2>Habits</h2><p>Small practices, flexible rhythm.</p></div><button className="secondary-btn" onClick={onAddHabit}><Plus size={15}/>Add habit</button></div><div className="panel">{data.habits.length?data.habits.map(h=><button className="habit-row tracker-habit" key={h.id} onClick={()=>onHabit(h.id)}><span className={'habit-check '+(h.doneDates.includes(today())?'checked':'')}>{h.doneDates.includes(today())&&<Check size={13}/>}</span><span>{h.name}<small>{h.frequency} · {h.doneDates.length} total check-ins</small></span><span className="habit-state">{h.doneDates.includes(today())?'Done':'Mark done'}</span></button>):<Empty icon={Activity} title="No habits yet" description="Choose a practice you want to make room for." action={onAddHabit} actionLabel="Add a habit"/>}</div></section><section><div className="subsection-head"><div><h2>Custom measurements</h2><p>Build trackers around your own questions.</p></div><button className="secondary-btn" onClick={onAddTracker}><Plus size={15}/>New tracker</button></div><div className="tracker-card-list">{data.trackers.length?data.trackers.map(t=><TrackerCard key={t.id} tracker={t} onRecord={v=>onRecord(t.id,v)}/>):<div className="panel"><Empty icon={Target} title="Your metrics, your rules" description="Create a tracker for reading, learning, practice or any number you want to follow." action={onAddTracker} actionLabel="Create tracker"/></div>}</div></section></div></>;
}
function TrackerCard({tracker,onRecord}:{tracker:Tracker;onRecord:(v:number)=>void}) {
 const [value,setValue]=useState(''); const latest=tracker.entries[tracker.entries.length-1];
 return <div className="panel tracker-card"><div className="tracker-card-title"><div><b>{tracker.name}</b><small>Target: {tracker.target} {tracker.unit}</small></div><span className="tracker-value">{latest?latest.value+' '+tracker.unit:'—'}</span></div><div className="tracker-entry"><input type="number" value={value} onChange={e=>setValue(e.target.value)} placeholder={'Value ('+tracker.unit+')'}/><button className="secondary-btn" onClick={()=>{if(value!==''&&Number.isFinite(Number(value))){onRecord(Number(value));setValue('');}}}>Record</button></div><small className="muted-text">{tracker.entries.length} recorded entries</small></div>;
}
function Reviews({data,completion}:{data:State;completion:number}) {
 const doneToday=data.tasks.filter(t=>t.status==='Completed'&&t.completedAt?.slice(0,10)===today()).length;
 const bars=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const key=d.toISOString().slice(0,10);return {label:d.toLocaleDateString('en',{weekday:'short'}),count:data.tasks.filter(t=>t.completedAt?.slice(0,10)===key).length};});
 const max=Math.max(1,...bars.map(b=>b.count));
 return <><PageHeader eyebrow="REFLECT & ADJUST" title="Reviews" description="A factual snapshot of your activity. No invented insights, no pressure."/><div className="stats-grid"><Stat icon={CheckCircle2} label="Completed today" value={doneToday} note="Missions finished today"/><Stat icon={TrendingUp} label="Overall completion" value={completion} note="Percent of created missions"/><Stat icon={BookOpen} label="Knowledge captured" value={data.pages.length+data.entries.length} note="Pages and journal entries"/><Stat icon={Activity} label="Habit check-ins" value={data.habits.reduce((n,h)=>n+h.doneDates.length,0)} note="All recorded check-ins"/></div><div className="panel review-chart"><SectionTitle>Completed missions · last 7 days</SectionTitle><div className="bar-chart">{bars.map(b=><div className="bar-column" key={b.label}><span>{b.count||''}</span><div className="bar-track"><i style={{height:(b.count/max*100)+'%'}}/></div><small>{b.label}</small></div>)}</div></div><div className="panel review-note"><div className="review-note-icon"><Sparkles size={18}/></div><div><b>Reflection prompt</b><p>What moved forward this week? What did you learn? What deserves your attention next?</p><small>Write your reflection in the journal when you're ready.</small></div></div></>;
}
function Databases({data,onNavigate}:{data:State;onNavigate:(s:string)=>void}) {
 return <><PageHeader eyebrow="FLEXIBLE STRUCTURE" title="Databases" description="A flexible database studio is part of the V10 architecture."/><div className="panel"><Empty icon={Layers3} title="Database Studio is a planned build stage" description="The current foundation uses typed records for missions, projects, journal entries, pages, habits and trackers. Custom property schemas, saved views and relations need a dedicated implementation pass." action={()=>onNavigate('Missions')} actionLabel="Explore existing records"/></div></>;
}
function SettingsPage({data,onExport,onImport,onReset}:{data:State;onExport:()=>void;onImport:()=>void;onReset:()=>void}) {
 return <><PageHeader eyebrow="CONTROL & OWNERSHIP" title="Settings & data" description="Your workspace, your records. Understand where data lives and keep a portable backup."/><div className="settings-grid"><div className="panel settings-card"><div className="settings-icon"><Download size={19}/></div><h3>Export workspace</h3><p>Download all current Mission OS records as a JSON backup.</p><button className="secondary-btn" onClick={onExport}><Download size={15}/>Export JSON</button></div><div className="panel settings-card"><div className="settings-icon"><Upload size={19}/></div><h3>Restore workspace</h3><p>Restore a compatible backup. This replaces the data currently stored in this browser.</p><button className="secondary-btn" onClick={onImport}><Upload size={15}/>Choose backup</button></div><div className="panel settings-card"><div className="settings-icon"><Activity size={19}/></div><h3>Local storage</h3><p>Current browser workspace record counts.</p><div className="storage-counts"><span>{data.tasks.length} missions</span><span>{data.projects.length} projects</span><span>{data.entries.length} journal entries</span><span>{data.pages.length} pages</span></div></div><div className="panel settings-card warning-card"><div className="settings-icon"><Trash2 size={19}/></div><h3>Clear local workspace</h3><p>Permanently remove all Mission OS data from this browser.</p><button className="danger-btn" onClick={onReset}><Trash2 size={15}/>Delete local data</button></div></div><div className="notice"><CircleHelp size={17}/><div><b>Prototype data notice</b><p>This V10 foundation currently stores data in this browser's localStorage. It does not yet provide accounts, encrypted cloud storage, multi-device sync or production-grade offline conflict resolution. Avoid storing sensitive information here.</p></div></div></>;
}
function Modal({kind,projects,onClose,onTask,onProject,onEntry,onPage,onHabit,onTracker,onGoal}:{kind:string;projects:Project[];onClose:()=>void;onTask:(t:string,p:Priority,d:string,n:string,projectId:string)=>void;onProject:(n:string,d:string)=>void;onEntry:(t:string,c:string,type:string)=>void;onPage:(t:string)=>void;onHabit:(n:string,f:string)=>void;onTracker:(n:string,u:string,t:number)=>void;onGoal:(t:string,d:string,date:string)=>void}) {
 const [title,setTitle]=useState('');const [description,setDescription]=useState('');const [priority,setPriority]=useState<Priority>('Medium');const [due,setDue]=useState('');const [projectId,setProjectId]=useState('');const [type,setType]=useState('Note');const [frequency,setFrequency]=useState('Daily');const [unit,setUnit]=useState('sessions');const [target,setTarget]=useState('1');const [targetDate,setTargetDate]=useState('');
 const labels:any={task:'New mission',project:'New project',entry:'Quick capture',page:'New knowledge page',habit:'Add a habit',tracker:'Create tracker',goal:'Create a goal'};
 const submit=()=>{if(kind==='task')onTask(title,priority,due,description,projectId);if(kind==='project')onProject(title,description);if(kind==='entry')onEntry(title,description,type);if(kind==='page')onPage(title);if(kind==='habit')onHabit(title,frequency);if(kind==='tracker')onTracker(title,unit,Number(target)||1);if(kind==='goal')onGoal(title,description,targetDate);};
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal"><div className="modal-head"><div><div className="eyebrow">MISSION OS</div><h2>{labels[kind]}</h2></div><button className="icon-btn" onClick={onClose}><X size={18}/></button></div><form onSubmit={e=>{e.preventDefault();submit();}}><label>{kind==='entry'?'Title':'Name'}<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder={kind==='task'?'What needs to happen?':'Give it a name'} required={kind!=='entry'}/></label>{(kind==='task'||kind==='project'||kind==='entry'||kind==='goal')&&<label>{kind==='entry'?'Your thoughts': 'Description / notes'}<textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Add context (optional)"/></label>}{kind==='goal'&&<label>Target date (optional)<input type="date" value={targetDate} onChange={e=>setTargetDate(e.target.value)}/></label>}{kind==='task'&&<div className="form-row"><label>Priority<select value={priority} onChange={e=>setPriority(e.target.value as Priority)}>{priorities.map(p=><option key={p}>{p}</option>)}</select></label><label>Due date<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label></div>}{kind==='task'&&projects.length>0&&<label>Project<select value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="">No project</option>{projects.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>}{kind==='entry'&&<label>Entry type<select value={type} onChange={e=>setType(e.target.value)}>{['Note','Idea','Learning','Decision','Reflection','Event','Project update'].map(x=><option key={x}>{x}</option>)}</select></label>}{kind==='habit'&&<label>Frequency<select value={frequency} onChange={e=>setFrequency(e.target.value)}>{['Daily','Weekdays','Weekly','Flexible'].map(x=><option key={x}>{x}</option>)}</select></label>}{kind==='tracker'&&<div className="form-row"><label>Unit<input value={unit} onChange={e=>setUnit(e.target.value)} placeholder="pages, hours, sessions"/></label><label>Target<input type="number" min="1" value={target} onChange={e=>setTarget(e.target.value)}/></label></div>}<div className="modal-actions"><button type="button" className="secondary-btn" onClick={onClose}>Cancel</button><button type="submit" className="primary-btn"><Plus size={15}/>Create</button></div></form></div></div>;
}
