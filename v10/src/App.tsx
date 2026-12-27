import QuickCaptureModal from './components/QuickCaptureModal';
import LifeTimeline from './components/LifeTimeline';
import MemoryLibrary from './components/MemoryLibrary';
import Connections from './components/Connections';
import RecordDetail from './components/RecordDetail';
import type { CaptureCommand } from './domain/capture';
import { localDateKey, localDateKeyFromValue } from './domain/dates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { loadWorkspace, saveWorkspace, preserveCorruptLegacyValue, type PersistenceMode } from './lib/storage';
import { extractBackupPayload, validateStoredWorkspace, CURRENT_WORKSPACE_SCHEMA_VERSION } from './lib/backup';
import { calculateRollup, validateDatabaseGraph, type IntegrityDatabase } from './lib/database';
import CloudSettings from './components/CloudSettings';
import {
  Activity, Archive, ArrowDownUp, ArrowRight, Bell, BookOpen, CalendarDays,
  Check, CheckCircle2, ChevronDown, ChevronRight, Circle, Command, Compass,
  Download, FileText, Flag, FolderKanban, Goal, Grid2X2, Home, Inbox,
  LayoutDashboard, ListTodo, Menu, MoreHorizontal, Plus, Search, Settings,
  Sparkles, Target, Trash2, TrendingUp, Upload, X, Zap, BookMarked, Clock3,
  PanelLeftClose, Moon, Sun, Filter, Hash, NotebookPen, Layers3, CircleHelp, SlidersHorizontal,
  Star, Link2, Heading2, List, ListOrdered, Quote, Code2, ChevronUp, FilePlus2
} from 'lucide-react';

import type { TaskStatus, Priority, Task, Project, Entry, BlockType, ContentBlock, Page, Habit, Tracker, Goal as GoalRecord, DbPropertyType, DbProperty, DbRecord, DbSavedView, Database, State, Source, ConnectionEntityType } from './domain/types';
const KEY = 'mission-os-v10-workspace';
const today = () => localDateKey();
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
const empty:State = { tasks:[], projects:[], goals:[], entries:[], pages:[], habits:[], trackers:[], databases:[], sources:[], connections:[], xp:0 };
function load():State {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    const pages=(parsed.pages||[]).map((p:Page)=>({...p,blocks:p.blocks?.length?p.blocks:[{id:uid(),type:'paragraph' as BlockType,text:p.content||''}],parentId:p.parentId||null,linkedPageIds:p.linkedPageIds||[]}));
    const databases=(parsed.databases||[]).map((d:Database)=>({...d,savedViews:d.savedViews||[],properties:(d.properties||[]).map(p=>({...p,options:p.options||[]}))}));
    return validateStoredWorkspace<State>({...empty,...parsed,pages,databases});
  } catch {
    if (raw) preserveCorruptLegacyValue(KEY, raw);
    return empty;
  }
}
const nav = [
  {label:'Mission Control',icon:LayoutDashboard,group:'COMMAND'},
  {label:'Missions',icon:ListTodo,group:'COMMAND'},
  {label:'Projects',icon:FolderKanban,group:'COMMAND'},
  {label:'Goals',icon:Target,group:'COMMAND'},
  {label:'Calendar',icon:CalendarDays,group:'COMMAND'},
  {label:'Journal',icon:NotebookPen,group:'PERSONAL'},
  {label:'Life timeline',icon:Clock3,group:'PERSONAL'},
  {label:'Memory',icon:Archive,group:'PERSONAL'},
  {label:'Connections',icon:Link2,group:'PERSONAL'},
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
  const [storageReady,setStorageReady] = useState(false);
  const [storageMode,setStorageMode] = useState<PersistenceMode>('localStorage');
  const [persistenceStatus,setPersistenceStatus] = useState<'loading'|'saving'|'saved'|'error'>('loading');
  const [active,setActive] = useState('Mission Control');
  const [mobileOpen,setMobileOpen] = useState(false);
  const [workspaceInfoOpen,setWorkspaceInfoOpen] = useState(false);
  const [notificationsOpen,setNotificationsOpen] = useState(false);
  const [query,setQuery] = useState('');
  const [searchOpen,setSearchOpen] = useState(false);
  const [activeSearchIndex,setActiveSearchIndex] = useState(0);
  const [modal,setModal] = useState<'task'|'project'|'entry'|'page'|'habit'|'tracker'|'goal'|null>(null);
  const [modalProjectId,setModalProjectId] = useState('');
  const [selectedPage,setSelectedPage] = useState<string|null>(null);
  const [selectedRecord,setSelectedRecord] = useState<{type:ConnectionEntityType;id:string}|null>(null);
  const [toast,setToast] = useState('');
  const [recoveryNotice,setRecoveryNotice] = useState<string|null>(null);
  const [showCompleted,setShowCompleted] = useState(false);
  const [captureOpen,setCaptureOpen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(()=>{let cancelled=false;loadWorkspace<State>(KEY,load,validateStoredWorkspace).then(result=>{if(cancelled)return;setData({...empty,...result.value,sources:result.value.sources??[],connections:result.value.connections??[]});setStorageMode(result.mode);setStorageReady(true);if(result.recoveredFromIndexedDbError)setRecoveryNotice(current=>current?current+' The primary browser database could not be read, so the local backup was loaded.':'The primary browser database could not be read, so Mission OS loaded the local backup instead. Export a backup and check your storage before continuing.');});return()=>{cancelled=true;};},[]);
  useEffect(()=>{try{if(localStorage.getItem(KEY+'-corrupt-recovery'))setRecoveryNotice(current=>current?current+' The local workspace copy was also unreadable, so Mission OS started with an empty workspace. The original unreadable data was preserved separately. Use Restore from backup to import a known-good JSON backup.':'The local workspace copy was unreadable, so Mission OS started with an empty workspace. The original unreadable data was preserved separately. Use Restore from backup to import a known-good JSON backup.');}catch{}},[]);
  useEffect(()=>{if(!storageReady)return;let cancelled=false;setPersistenceStatus('saving');saveWorkspace(KEY,data,{preferLocalStorage:storageMode==='localStorage'}).then(mode=>{if(cancelled)return;setStorageMode(mode);setPersistenceStatus('saved');}).catch(()=>{if(cancelled)return;setPersistenceStatus('error');setToast('Storage is full. Export a backup before continuing.');});return()=>{cancelled=true;};},[data,storageReady,storageMode]);
  useEffect(()=>{ if(!toast) return; const t=window.setTimeout(()=>setToast(''),2600); return ()=>window.clearTimeout(t); },[toast]);
  useEffect(()=>{const handleKeyDown=(event:KeyboardEvent)=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setSearchOpen(true);searchInputRef.current?.focus();}if(event.key==='Escape'){setSearchOpen(false);setQuery('');setActiveSearchIndex(0);}};window.addEventListener('keydown',handleKeyDown);return()=>window.removeEventListener('keydown',handleKeyDown);},[]);
  useEffect(()=>{setActiveSearchIndex(0);},[query]);

  const update = (fn:(d:State)=>State) => setData(d=>fn(d));
  const tasks = data.tasks;
  const activeTasks = tasks.filter(t=>t.status!=='Completed');
  const completedTasks = tasks.filter(t=>t.status==='Completed');
  const todayTasks = activeTasks.filter(t=>!t.due || t.due<=today());
  const dueNotifications = activeTasks.filter(t=>t.due && t.due<=today()).sort((a,b)=>a.due.localeCompare(b.due));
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
  const addEntry = (title:string,content:string,type:string,tags:string[] = []) => {
    if(!title.trim()&&!content.trim()) return;
    update(d=>({...d,entries:[{id:uid(),title:title.trim()||'Untitled entry',content,type,date:new Date().toISOString(),tags},...d.entries]}));
    setModal(null); setToast('Captured in your journal');
  };
  const addPage = (title:string,content:string = '') => {
    if(!title.trim()) return;
    const p:Page={id:uid(),title:title.trim(),content,updated:new Date().toISOString(),favorite:false,blocks:[{id:uid(),type:'paragraph',text:content}],parentId:null,linkedPageIds:[]};
    update(d=>({...d,pages:[p,...d.pages]})); setSelectedPage(p.id); setActive('Knowledge'); setModal(null); setToast('Page created');
  };
  const addConnection = (fromType:ConnectionEntityType,fromId:string,toType:ConnectionEntityType,toId:string,label:string) => {
    if(!fromId || !toId || fromId===toId && fromType===toType || !label.trim()) return;
    update(d=>{
      const duplicate=d.connections.some(c=>c.fromType===fromType&&c.fromId===fromId&&c.toType===toType&&c.toId===toId&&c.label.toLowerCase()===label.trim().toLowerCase());
      if(duplicate) return d;
      return {...d,connections:[{id:uid(),fromType,fromId,toType,toId,label:label.trim(),createdAt:new Date().toISOString()},...d.connections]};
    });
    setToast('Connection saved');
  };
  const deleteConnection = (id:string) => update(d=>({...d,connections:d.connections.filter(c=>c.id!==id)}));
  const addSource = (title:string,sourceType:Source['sourceType'],url:string,notes:string,tags:string[]) => {
    if(!title.trim()) return;
    update(d=>({...d,sources:[{id:uid(),title:title.trim(),sourceType,url:url.trim(),notes,capturedAt:new Date().toISOString(),tags},...d.sources]}));
    setToast('Source saved to Memory');
  };
  const handleCapture = (command:CaptureCommand) => {
    if(command.kind==='mission') addTask(command.title,command.priority,command.due,command.notes,command.projectId);
    else if(command.kind==='entry') addEntry(command.title,command.content,command.entryType,command.tags);
    else if(command.kind==='source') addSource(command.title,command.sourceType,command.url,command.notes,command.tags);
    else addPage(command.title,command.content);
    setCaptureOpen(false);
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
  const toggleGoalMilestone = (goalId:string,milestoneId:string) => update(d=>({...d,goals:d.goals.map(g=>g.id===goalId?{...g,milestones:g.milestones.map(m=>m.id===milestoneId?{...m,done:!m.done,completedAt:!m.done?new Date().toISOString():undefined}:m)}:g)}));
  const updateGoalStatus = (goalId:string,status:GoalRecord['status']) => update(d=>({...d,goals:d.goals.map(g=>g.id===goalId?{...g,status}:g)}));
  const deleteGoal = (goalId:string) => update(d=>({...d,goals:d.goals.filter(g=>g.id!==goalId)}));
  const addTracker = (name:string,unit:string,target:number) => {
    if(!name.trim()) return;
    update(d=>({...d,trackers:[{id:uid(),name:name.trim(),unit,target,entries:[]},...d.trackers]})); setModal(null); setToast('Tracker created');
  };
  const toggleHabit = (id:string) => update(d=>({...d,habits:d.habits.map(h=>h.id===id?{...h,doneDates:h.doneDates.includes(today())?h.doneDates.filter(x=>x!==today()):[...h.doneDates,today()]}:h)}));
  const deleteTask = (id:string) => update(d=>({...d,tasks:d.tasks.filter(t=>t.id!==id)}));
  const exportData = () => {
    const blob=new Blob([JSON.stringify({format:'mission-os-backup',version:1,schemaVersion:CURRENT_WORKSPACE_SCHEMA_VERSION,exportedAt:new Date().toISOString(),data},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='mission-os-backup.json'; a.click(); URL.revokeObjectURL(url); setToast('Backup exported');
  };
  const importData = async (file?:File) => {
    if(!file) return;
    try {
      const incoming = validateStoredWorkspace(extractBackupPayload(JSON.parse(await file.text()))) as Partial<State> & Pick<State, 'tasks' | 'pages'>;
      const normalized: State = {
        ...empty,
        ...incoming,
        tasks: incoming.tasks,
        projects: incoming.projects ?? [],
        goals: incoming.goals ?? [],
        sources: incoming.sources ?? [],
        connections: incoming.connections ?? [],
        entries: incoming.entries ?? [],
        pages: incoming.pages.map((page: Page) => ({
          ...page,
          blocks: Array.isArray(page.blocks) && page.blocks.length ? page.blocks : [{ id: uid(), type: 'paragraph' as BlockType, text: page.content || '' }],
          parentId: page.parentId ?? null,
          linkedPageIds: Array.isArray(page.linkedPageIds) ? page.linkedPageIds : [],
        })),
        habits: incoming.habits ?? [],
        trackers: incoming.trackers ?? [],
        databases: (incoming.databases ?? []).map((database: Database) => ({
          ...database,
          records: Array.isArray(database.records) ? database.records : [],
          savedViews: Array.isArray(database.savedViews) ? database.savedViews : [],
          properties: Array.isArray(database.properties) ? database.properties.map(property => ({ ...property, options: Array.isArray(property.options) ? property.options : [] })) : [],
        })),
        xp: typeof incoming.xp === 'number' && Number.isFinite(incoming.xp) ? incoming.xp : 0,
      };
      const databaseIssues = validateDatabaseGraph(normalized.databases as unknown as IntegrityDatabase[]);
      if (databaseIssues.length) {
        throw new Error('Backup database relationships are invalid: ' + databaseIssues.slice(0, 3).map(issue => issue.message).join(' '));
      }
      if (!confirm('Replace your current workspace with this backup? Export your current data first if you need it.')) return;
      setData(normalized);
      setToast('Backup restored');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The backup could not be restored.';
      setToast(message + ' Your current workspace was not changed.');
    }
    if(importRef.current) importRef.current.value='';
  };
  const openRecord = (type:ConnectionEntityType,id:string) => { setSelectedRecord({type,id}); setActive('Record detail'); setMobileOpen(false); };
  const searchResults = useMemo(()=>{
    const q=query.trim().toLowerCase(); if(!q) return [];
    return [
      ...data.tasks.filter(x=>(x.title+' '+x.notes+' '+x.status+' '+x.priority).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.title,type:'Mission',action:()=>openRecord('mission',x.id)})),
      ...data.projects.filter(x=>(x.name+' '+x.description+' '+x.status).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.name,type:'Project',action:()=>openRecord('project',x.id)})),
      ...data.sources.filter(x=>(x.title+' '+x.url+' '+x.notes+' '+(x.tags||[]).join(' ')).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.title,type:'Source',action:()=>openRecord('source',x.id)})),
      ...data.entries.filter(x=>(x.title+' '+x.content+' '+(x.tags||[]).join(' ')).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.title,type:'Journal',action:()=>openRecord('journal',x.id)})),
      ...data.goals.filter(x=>(x.title+' '+x.description+' '+x.milestones.map(m=>m.title).join(' ')).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.title,type:'Goal',action:()=>openRecord('goal',x.id)})),
      ...data.habits.filter(x=>(x.name+' '+x.frequency).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.name,type:'Habit',action:()=>setActive('Trackers')})),
      ...data.trackers.filter(x=>(x.name+' '+x.unit+' '+x.entries.map(entry=>String(entry.value)).join(' ')).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.name,type:'Tracker',action:()=>setActive('Trackers')})),
      ...data.pages.filter(x=>(x.title+' '+x.content+' '+(x.blocks||[]).map(b=>b.text).join(' ')).toLowerCase().includes(q)).map(x=>({id:x.id,title:x.title,type:'Page',action:()=>{setActive('Knowledge');setSelectedPage(x.id);}})),
      ...data.databases.flatMap(db=>db.records.filter(r=>db.properties.some(p=>String(r.values[p.id]??'').toLowerCase().includes(q))).map(r=>({id:r.id,title:String(r.values[db.properties[0]?.id]??'Untitled record')+' · '+db.name,type:'Database record',action:()=>setActive('Databases')}))),
    ].slice(0,12);
  },[query,data]);

  const openAdd = (kind:'task'|'project'|'entry'|'page'|'habit'|'tracker'|'goal')=>{setModalProjectId('');setModal(kind);};
  const addProjectMission = (projectId:string)=>{setModalProjectId(projectId);setModal('task');};
  const toggleMissionStatus = (id:string)=>update(d=>({...d,tasks:d.tasks.map(t=>t.id===id?{...t,status:t.status==='Completed'?'In progress':'Completed',completedAt:t.status==='Completed'?undefined:new Date().toISOString()}:t)}));
  const title = active==='Mission Control'?'Mission Control':active;
  const subtitle = active==='Mission Control'?'A clear view of what matters today.':active==='Missions'?'Turn intention into action.':active==='Knowledge'?'Your connected library of thoughts and information.':'Your workspace, organized around the way you work.';

  return <div className="app-shell">
    <aside className={'sidebar '+(mobileOpen?'mobile-open':'')}>
      <div className="brand"><div className="brand-mark"><Compass size={19}/></div><div><strong>MISSION<span>OS</span></strong><small>PERSONAL OPERATING SYSTEM</small></div><button className="icon-btn sidebar-close" onClick={()=>setMobileOpen(false)}><X size={17}/></button></div>
      <div className="workspace-switch-wrap"><button className="workspace-switch" aria-expanded={workspaceInfoOpen} aria-controls="workspace-info-panel" onClick={()=>setWorkspaceInfoOpen(value=>!value)}><div className="workspace-avatar">M</div><span><b>My Workspace</b><small>Personal space</small></span><ChevronDown size={15}/></button>{workspaceInfoOpen&&<div className="workspace-info-panel" id="workspace-info-panel"><b>My Workspace</b><p>Your personal Mission OS workspace is stored locally on this device.</p><small>V1 supports one local workspace. Multiple workspaces are not enabled yet.</small><button className="inline-link" onClick={()=>{setActive('Settings');setWorkspaceInfoOpen(false);setMobileOpen(false);}}>Open settings & data <ArrowRight size={13}/></button></div>}</div>
      <div className="nav-scroll">
        {['COMMAND','PERSONAL','SYSTEM'].map(group=><div className="nav-group" key={group}><div className="nav-label">{group}</div>{nav.filter(n=>n.group===group).map(item=><button key={item.label} className={'nav-item '+(active===item.label?'active':'')} onClick={()=>{setActive(item.label);setMobileOpen(false);setSelectedPage(null);}}><item.icon size={17}/><span>{item.label}</span>{item.label==='Missions'&&activeTasks.length>0&&<em>{activeTasks.length}</em>}</button>)}</div>)}
      </div>
      <div className="sidebar-bottom"><div className="storage-note"><div className="storage-icon"><Zap size={15}/></div><div><b>Local workspace</b><small>{persistenceStatus==='loading'?'Loading local workspace':persistenceStatus==='saving'?'Saving changes…':persistenceStatus==='saved'?'Saved locally':'Save failed'}</small></div></div><button className={'nav-item '+(active==='Settings'?'active':'')} onClick={()=>{setActive('Settings');setMobileOpen(false);}}><Settings size={17}/><span>Settings & data</span></button><div className="profile"><div className="profile-avatar">U</div><div><b>Your workspace</b><small>Level {Math.floor(data.xp/100)+1} explorer</small></div><MoreHorizontal size={17}/></div></div>
    </aside>
    {mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="icon-btn mobile-menu" aria-label="Open navigation" onClick={()=>setMobileOpen(true)}><Menu size={19}/></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><b>{title}</b></div></div><div className="top-actions"><div className="search-wrap"><Search size={16}/><input ref={searchInputRef} aria-label="Search everything" aria-controls="global-search-results" value={query} onFocus={()=>setSearchOpen(true)} onChange={e=>setQuery(e.target.value)} placeholder="Search everything..." onKeyDown={e=>{if(e.key==="Escape"){setSearchOpen(false);setQuery("");setActiveSearchIndex(0);}else if(e.key==="ArrowDown"&&searchResults.length){e.preventDefault();setActiveSearchIndex(index=>Math.min(index+1,searchResults.length-1));}else if(e.key==="ArrowUp"&&searchResults.length){e.preventDefault();setActiveSearchIndex(index=>Math.max(index-1,0));}else if(e.key==="Enter"&&searchResults[activeSearchIndex]){e.preventDefault();searchResults[activeSearchIndex].action();setSearchOpen(false);setQuery("");setActiveSearchIndex(0);}}}/><kbd>Ctrl / ⌘ K</kbd>{searchOpen&&query&&<div className="search-popover" id="global-search-results" role="listbox" aria-label="Search results"><div className="popover-heading">SEARCH RESULTS · ↑ ↓ TO NAVIGATE · ENTER TO OPEN</div>{searchResults.length?searchResults.map((r,index)=><button id={"global-search-result-"+r.type+"-"+r.id} role="option" aria-selected={activeSearchIndex===index} className={activeSearchIndex===index?"search-result-active":""} key={r.type+r.id} onMouseEnter={()=>setActiveSearchIndex(index)} onClick={()=>{r.action();setSearchOpen(false);setQuery("");setActiveSearchIndex(0);}}><Search size={14}/><span>{r.title}</span><small>{r.type}</small></button>):<p>No matching records found.</p>}</div>}</div><div className="notification-wrap"><button className="icon-btn notification-trigger" title="Due missions" aria-label={`Due missions: ${dueNotifications.length}`} aria-expanded={notificationsOpen} aria-controls="notifications-panel" onClick={()=>setNotificationsOpen(value=>!value)}><Bell size={17}/>{dueNotifications.length>0&&<span className="notification-count">{dueNotifications.length>9?'9+':dueNotifications.length}</span>}</button>{notificationsOpen&&<div className="notification-panel" id="notifications-panel"><div className="notification-panel-head"><b>Due missions</b><button className="icon-btn" aria-label="Close notifications" onClick={()=>setNotificationsOpen(false)}><X size={15}/></button></div>{dueNotifications.length?dueNotifications.slice(0,6).map(task=><button className="notification-item" key={task.id} onClick={()=>{openRecord('mission',task.id);setNotificationsOpen(false);}}><span>{task.title}</span><small>{task.due<today()?'Overdue':'Due today'} · {task.due}</small></button>):<p className="notification-empty">You're clear. No open missions are due today or overdue.</p>}{dueNotifications.length>6&&<small className="notification-more">And {dueNotifications.length-6} more due missions.</small>}</div>}</div><div className="top-avatar">U</div></div></header>
      <div className="page-content" onClick={()=>{if(searchOpen&&!query)setSearchOpen(false);}}>
        {active==='Mission Control'&&<Dashboard data={data} mainMission={mainMission} todayTasks={todayTasks} completion={completion} onAdd={openAdd} onComplete={completeTask} onNavigate={setActive} onHabit={toggleHabit}/>}
        {active==='Missions'&&<Missions data={data} onAdd={()=>openAdd('task')} onComplete={completeTask} onDelete={deleteTask} onOpenRecord={id=>openRecord('mission',id)} showCompleted={showCompleted} setShowCompleted={setShowCompleted} onUpdate={(id,patch)=>update(d=>({...d,tasks:d.tasks.map(t=>t.id===id?{...t,...patch}:t)}))}/>}
        {active==='Projects'&&<Projects data={data} onAdd={()=>openAdd('project')} onOpenMissions={()=>setActive('Missions')} onOpenProject={id=>openRecord('project',id)}/>}
        {active==='Goals'&&<Goals data={data} onAdd={()=>openAdd('goal')} onAddMilestone={addGoalMilestone} onToggleMilestone={toggleGoalMilestone} onStatus={updateGoalStatus} onDelete={deleteGoal} onOpenGoal={id=>openRecord('goal',id)}/>}
        {active==='Calendar'&&<CalendarView data={data}/>}
        {active==='Journal'&&<Journal data={data} onAdd={()=>openAdd('entry')} onDelete={id=>update(d=>({...d,entries:d.entries.filter(e=>e.id!==id)}))}/>}
        {active==='Life timeline'&&<LifeTimeline data={data}/> }
        {active==='Connections'&&<Connections data={data} onAdd={addConnection} onDelete={deleteConnection} onNavigate={openRecord}/>}
        {active==='Record detail'&&selectedRecord&&<RecordDetail data={data} recordType={selectedRecord.type} recordId={selectedRecord.id} onBack={()=>setActive('Connections')} onNavigate={openRecord} onToggleMission={toggleMissionStatus} onToggleMilestone={toggleGoalMilestone} onAddMilestone={addGoalMilestone} onAddProjectMission={addProjectMission}/ >}
        {active==='Memory'&&<MemoryLibrary sources={data.sources} onAdd={()=>setCaptureOpen(true)} onDelete={id=>update(d=>({...d,sources:d.sources.filter(source=>source.id!==id)}))}/>}
        {active==='Knowledge'&&<Knowledge data={data} selectedPage={currentPage} onAdd={()=>openAdd('page')} onSelect={setSelectedPage} onSave={(id,patch)=>update(d=>({...d,pages:d.pages.map(p=>p.id===id?{...p,...patch,updated:new Date().toISOString()}:p)}))} onDelete={id=>{update(d=>({...d,pages:d.pages.filter(p=>p.id!==id).map(p=>({...p,parentId:p.parentId===id?null:p.parentId,linkedPageIds:(p.linkedPageIds||[]).filter(x=>x!==id)}))}));setSelectedPage(null);}} onOpenWorkspace={id=>openRecord('page',id)}/>}
        {active==='Trackers'&&<Trackers data={data} onAddHabit={()=>openAdd('habit')} onAddTracker={()=>openAdd('tracker')} onHabit={toggleHabit} onRecord={(id,value)=>update(d=>({...d,trackers:d.trackers.map(t=>t.id===id?{...t,entries:[...t.entries,{date:today(),value}]}:t)}))}/>}
        {active==='Reviews'&&<Reviews data={data} completion={completion}/>}
        {active==='Databases'&&<Databases data={data} onCreate={db=>update(d=>({...d,databases:[db,...d.databases]}))} onUpdate={db=>update(d=>({...d,databases:d.databases.map(x=>x.id===db.id?db:x)}))} onDelete={id=>update(d=>({...d,databases:d.databases.filter(x=>x.id!==id)}))}/>}
        {active==='Settings'&&<SettingsPage data={data} storageMode={storageMode} recoveryNotice={recoveryNotice} onDismissRecovery={()=>setRecoveryNotice(null)} onExport={exportData} onImport={()=>importRef.current?.click()} onReplace={value=>{if(value&&typeof value==='object')setData({...empty,...value as Partial<State>});}} onReset={()=>{if(confirm('Delete all Mission OS data stored in this browser? This cannot be undone.')){setData(empty);setToast('Workspace cleared');}}}/> }
      </div>
    </main>
    <button className="quick-add" onClick={()=>setCaptureOpen(true)}><Plus size={19}/><span>Quick add</span></button>
    <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={e=>importData(e.target.files?.[0])}/>
    {captureOpen&&<QuickCaptureModal projects={data.projects} onClose={()=>setCaptureOpen(false)} onCapture={handleCapture}/>}
    {modal&&<Modal kind={modal} projects={data.projects} initialProjectId={modalProjectId} onClose={()=>setModal(null)} onTask={addTask} onProject={addProject} onEntry={addEntry} onPage={addPage} onHabit={addHabit} onTracker={addTracker} onGoal={addGoal}/>}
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

function Missions({data,onAdd,onComplete,onDelete,onOpenRecord,showCompleted,setShowCompleted,onUpdate}:{data:State;onAdd:()=>void;onComplete:(id:string)=>void;onDelete:(id:string)=>void;onOpenRecord:(id:string)=>void;showCompleted:boolean;setShowCompleted:(v:boolean)=>void;onUpdate:(id:string,p:Partial<Task>)=>void}) {
 const list=data.tasks.filter(t=>showCompleted?t.status==='Completed':t.status!=='Completed');
 return <><PageHeader eyebrow="MISSION ENGINE" title="Missions" description="A home for the next actions that move things forward." action={onAdd} actionLabel="New mission"/><div className="toolbar"><div className="view-tabs"><button className={!showCompleted?'selected':''} onClick={()=>setShowCompleted(false)}>Open <span>{data.tasks.filter(t=>t.status!=='Completed').length}</span></button><button className={showCompleted?'selected':''} onClick={()=>setShowCompleted(true)}>Completed <span>{data.tasks.filter(t=>t.status==='Completed').length}</span></button></div><span className="toolbar-note">One list, one source of truth</span></div>{list.length?<div className="panel task-list">{list.map(t=><div className="mission-list-row" key={t.id}><button className="task-check" onClick={()=>t.status==='Completed'?onUpdate(t.id,{status:'Inbox',completedAt:undefined}):onComplete(t.id)}>{t.status==='Completed'?<CheckCircle2 size={19}/>:<Circle size={19}/>}</button><div className="mission-list-main"><button className="record-inline-title" onClick={()=>onOpenRecord(t.id)}>{t.title}</button>{t.notes&&<small>{t.notes}</small>}<div className="row-meta">{t.due&&<span><CalendarDays size={12}/>{t.due}</span>}<span className={'priority '+t.priority.toLowerCase()}>{t.priority}</span></div></div><select value={t.status} onChange={e=>onUpdate(t.id,{status:e.target.value as TaskStatus})}>{statuses.map(s=><option key={s}>{s}</option>)}</select><button className="icon-btn danger-hover" onClick={()=>onDelete(t.id)} title="Delete mission"><Trash2 size={16}/></button></div>)}</div>:<div className="panel"><Empty icon={ListTodo} title={showCompleted?'No completed missions yet':'A fresh start'} description={showCompleted?'Completed work will collect here.':'Create a mission, give it a priority and take the first step.'} action={onAdd} actionLabel="Create a mission"/></div>}</>;
}
function Projects({data,onAdd,onOpenMissions,onOpenProject}:{data:State;onAdd:()=>void;onOpenMissions:()=>void;onOpenProject:(id:string)=>void}) {
 return <><PageHeader eyebrow="BUILD SOMETHING" title="Projects" description="Longer journeys, broken into smaller missions." action={onAdd} actionLabel="New project"/>{data.projects.length?<div className="project-grid">{data.projects.map(p=>{const ts=data.tasks.filter(t=>t.projectId===p.id);const done=ts.filter(t=>t.status==='Completed').length;const pct=ts.length?Math.round(done/ts.length*100):0;return <div className="panel project-card" key={p.id}><div className="project-card-top"><span className="project-dot large" style={{background:p.color}}/><span className="status-pill">{p.status}</span><button className="icon-btn" title="Open project details" aria-label={`Open ${p.name} project details`} onClick={()=>onOpenProject(p.id)}><ArrowRight size={17}/></button></div><h2>{p.name}</h2><p>{p.description||'A space for the work behind this idea.'}</p><div className="project-progress"><div><span>Mission progress</span><b>{pct}%</b></div><div className="progress-track"><i style={{width:pct+'%',background:p.color}}/></div></div><div className="project-footer"><span>{done}/{ts.length} missions</span><button className="inline-link" onClick={()=>onOpenProject(p.id)}>Open project <ArrowRight size={13}/></button><button className="inline-link" onClick={onOpenMissions}>View missions</button></div></div>})}</div>:<div className="panel"><Empty icon={FolderKanban} title="Nothing in the workshop yet" description="Create a project to give related missions, notes and milestones a shared home." action={onAdd} actionLabel="Create your first project"/></div>}</>;
}
function Goals({data,onAdd,onAddMilestone,onToggleMilestone,onStatus,onDelete,onOpenGoal}:{data:State;onAdd:()=>void;onAddMilestone:(goalId:string,title:string)=>void;onToggleMilestone:(goalId:string,milestoneId:string)=>void;onStatus:(goalId:string,status:GoalRecord['status'])=>void;onDelete:(goalId:string)=>void;onOpenGoal:(id:string)=>void}) {
 const active=data.goals.filter(g=>g.status==='Active').length;
 return <><PageHeader eyebrow="DIRECTION & DESTINATION" title="Goals" description="Turn long-term direction into milestones you can actually move." action={onAdd} actionLabel="New goal"/>
 <div className="stats-grid"><Stat icon={Target} label="Total goals" value={data.goals.length} note="Destinations defined"/><Stat icon={Flag} label="Active goals" value={active} note="Currently in motion"/><Stat icon={CheckCircle2} label="Milestones done" value={data.goals.reduce((n,g)=>n+g.milestones.filter(m=>m.done).length,0)} note="Steps completed"/><Stat icon={TrendingUp} label="Milestones left" value={data.goals.reduce((n,g)=>n+g.milestones.filter(m=>!m.done).length,0)} note="Next steps ahead"/></div>
 {data.goals.length?<div className="goal-grid">{data.goals.map(g=>{const done=g.milestones.filter(m=>m.done).length;const pct=g.milestones.length?Math.round(done/g.milestones.length*100):0;return <article className="panel goal-card" key={g.id}><div className="goal-card-head"><span className="goal-icon"><Target size={18}/></span><select aria-label="Goal status" value={g.status} onChange={e=>onStatus(g.id,e.target.value as GoalRecord['status'])}><option>Active</option><option>Paused</option><option>Completed</option></select><button className="icon-btn danger-hover" title="Delete goal" onClick={()=>{if(confirm('Delete this goal and its milestones?'))onDelete(g.id);}}><Trash2 size={15}/></button></div><button className="goal-title-link" onClick={()=>onOpenGoal(g.id)}>{g.title}</button><p>{g.description||'A destination worth making progress toward.'}</p><div className="goal-progress-label"><span>Milestone progress</span><b>{pct}%</b></div><div className="progress-track"><i style={{width:pct+'%'}}/></div><div className="goal-meta"><span>{done} of {g.milestones.length} milestones</span><span>{g.targetDate?'Target '+g.targetDate:'No target date'}</span></div><div className="goal-milestones"><div className="goal-milestone-heading">MILESTONES</div>{g.milestones.map(m=><label className="goal-milestone" key={m.id}><input type="checkbox" checked={m.done} onChange={()=>onToggleMilestone(g.id,m.id)}/><span className={m.done?'done':''}>{m.title}</span></label>)}<GoalMilestoneInput onAdd={title=>onAddMilestone(g.id,title)}/></div></article>})}</div>:<div className="panel"><Empty icon={Goal} title="Give your next chapter a destination" description="Create a goal, add milestones and track progress as you complete each step." action={onAdd} actionLabel="Create your first goal"/></div>}</>;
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
function Knowledge({data,selectedPage,onAdd,onSelect,onSave,onDelete,onOpenWorkspace}:{data:State;selectedPage?:Page;onAdd:()=>void;onSelect:(id:string)=>void;onSave:(id:string,p:Partial<Page>)=>void;onDelete:(id:string)=>void;onOpenWorkspace:(id:string)=>void}) {
 const ordered=[...data.pages].sort((a,b)=>Number(b.favorite)-Number(a.favorite));
 const depth=(p:Page)=>{let n=0,parent=p.parentId,seen=new Set<string>();while(parent&&!seen.has(parent)){seen.add(parent);const next=data.pages.find(x=>x.id===parent);if(!next)break;n++;parent=next.parentId;}return Math.min(n,4);};
 return <><PageHeader eyebrow="KNOWLEDGE UNIVERSE" title="Knowledge" description="A connected library for research, plans, ideas and everything worth keeping." action={onAdd} actionLabel="New page"/><div className="knowledge-layout"><div className="panel page-list"><div className="knowledge-list-head"><span>YOUR LIBRARY</span><b>{data.pages.length} pages</b></div>{ordered.length?ordered.map(p=><button key={p.id} style={{paddingLeft:12+depth(p)*15}} className={'page-list-item '+(selectedPage?.id===p.id?'selected':'')} onClick={()=>onSelect(p.id)}><FileText size={15}/><span>{p.title}<small>{p.favorite?'★ Favorite · ':''}{new Date(p.updated).toLocaleDateString()}</small></span>{p.favorite&&<Star size={12} className="favorite-star"/>}<ChevronRight size={14}/></button>):<Empty icon={FileText} title="An empty library" description="Create a page to start building your knowledge base." action={onAdd} actionLabel="Create a page"/>}</div>{selectedPage?<PageEditor key={selectedPage.id} page={selectedPage} pages={data.pages} onSelect={onSelect} onSave={p=>onSave(selectedPage.id,p)} onDelete={()=>onDelete(selectedPage.id)} onOpenWorkspace={()=>onOpenWorkspace(selectedPage.id)}/>:<div className="panel editor-placeholder"><BookOpen size={28}/><h3>Choose a page</h3><p>Select a page from your library or create a new one.</p></div>}</div></>;
}
function PageEditor({page,pages,onSelect,onSave,onDelete,onOpenWorkspace}:{page:Page;pages:Page[];onSelect:(id:string)=>void;onSave:(p:Partial<Page>)=>void;onDelete:()=>void;onOpenWorkspace:()=>void}) {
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
 return <div className="panel page-editor"><div className="editor-toolbar"><span><CheckCircle2 size={14}/> Autosaved locally</span><div className="editor-actions"><button className="inline-link" onClick={onOpenWorkspace}>Open page workspace <ArrowRight size={13}/></button><button className={'icon-btn '+(favorite?'is-favorite':'')} title="Toggle favorite" onClick={()=>setFavorite(v=>!v)}><Star size={16}/></button><button className="icon-btn danger-hover" title="Delete page" onClick={onDelete}><Trash2 size={16}/></button></div></div><input className="page-title-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Untitled page"/><div className="page-organization"><label>Parent page<select value={parentId} onChange={e=>setParentId(e.target.value)}><option value="">No parent · Top level</option>{pages.filter(p=>p.id!==page.id).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>Related pages<select value="" onChange={e=>{const v=e.target.value;if(v&&!linkedPageIds.includes(v))setLinkedPageIds(x=>[...x,v]);}}><option value="">Link another page…</option>{linkOptions.filter(p=>!linkedPageIds.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label></div>{linkedPageIds.length>0&&<div className="linked-pages"><Link2 size={13}/>{linkedPageIds.map(id=>{const p=pages.find(x=>x.id===id);return p?<button key={id} onClick={()=>onSelect(id)}>{p.title}<X size={11} onClick={e=>{e.stopPropagation();setLinkedPageIds(x=>x.filter(v=>v!==id));}}/></button>:null;})}</div>}<div className="block-toolbar"><span>ADD BLOCK</span><button onClick={()=>addBlock('paragraph')}>Text</button><button onClick={()=>addBlock('heading')}><Heading2 size={14}/>Heading</button><button onClick={()=>addBlock('bullet')}><List size={14}/>Bullet</button><button onClick={()=>addBlock('numbered')}><ListOrdered size={14}/>Number</button><button onClick={()=>addBlock('quote')}><Quote size={14}/>Quote</button><button onClick={()=>addBlock('code')}><Code2 size={14}/>Code</button></div><div className="block-canvas" data-page-id={page.id}>{blocks.map((b,i)=><div className={'content-block block-'+b.type} key={b.id}><div className="block-controls"><select aria-label="Block type" value={b.type} onChange={e=>setBlocks(x=>x.map(v=>v.id===b.id?{...v,type:e.target.value as BlockType}:v))}><option value="paragraph">Text</option><option value="heading">Heading</option><option value="bullet">Bullet</option><option value="numbered">Numbered</option><option value="quote">Quote</option><option value="code">Code</option></select><button title="Move up" disabled={i===0} onClick={()=>moveBlock(i,-1)}><ChevronUp size={13}/></button><button title="Move down" disabled={i===blocks.length-1} onClick={()=>moveBlock(i,1)}><ChevronDown size={13}/></button><button title="Remove block" onClick={()=>removeBlock(b.id)}><X size={13}/></button></div><div className="block-input-wrap">{b.type==='bullet'&&<span>•</span>}{b.type==='numbered'&&<span>{i+1}.</span>}<textarea className={'block-input '+b.type} value={b.text} onChange={e=>patchBlock(b.id,e.target.value)} rows={b.type==='heading'?1:b.type==='code'?4:2} placeholder={b.type==='heading'?'Heading':b.type==='quote'?'Quote':b.type==='code'?'Write code or a snippet…':'Start writing…'}/></div></div>)}</div><div className="editor-footnote">Structured blocks · Local autosave · Page links · Nested organization</div></div>;
}
function Trackers({data,onAddHabit,onAddTracker,onHabit,onRecord}:{data:State;onAddHabit:()=>void;onAddTracker:()=>void;onHabit:(id:string)=>void;onRecord:(id:string,v:number)=>void}) {
 return <><PageHeader eyebrow="PROGRESS LAB" title="Trackers" description="Notice patterns and measure what matters, without turning life into a scoreboard."/><div className="tracker-columns"><section><div className="subsection-head"><div><h2>Habits</h2><p>Small practices, flexible rhythm.</p></div><button className="secondary-btn" onClick={onAddHabit}><Plus size={15}/>Add habit</button></div><div className="panel">{data.habits.length?data.habits.map(h=><button className="habit-row tracker-habit" key={h.id} onClick={()=>onHabit(h.id)}><span className={'habit-check '+(h.doneDates.includes(today())?'checked':'')}>{h.doneDates.includes(today())&&<Check size={13}/>}</span><span>{h.name}<small>{h.frequency} · {h.doneDates.length} total check-ins</small></span><span className="habit-state">{h.doneDates.includes(today())?'Done':'Mark done'}</span></button>):<Empty icon={Activity} title="No habits yet" description="Choose a practice you want to make room for." action={onAddHabit} actionLabel="Add a habit"/>}</div></section><section><div className="subsection-head"><div><h2>Custom measurements</h2><p>Build trackers around your own questions.</p></div><button className="secondary-btn" onClick={onAddTracker}><Plus size={15}/>New tracker</button></div><div className="tracker-card-list">{data.trackers.length?data.trackers.map(t=><TrackerCard key={t.id} tracker={t} onRecord={v=>onRecord(t.id,v)}/>):<div className="panel"><Empty icon={Target} title="Your metrics, your rules" description="Create a tracker for reading, learning, practice or any number you want to follow." action={onAddTracker} actionLabel="Create tracker"/></div>}</div></section></div></>;
}
function TrackerCard({tracker,onRecord}:{tracker:Tracker;onRecord:(v:number)=>void}) {
 const [value,setValue]=useState(''); const latest=tracker.entries[tracker.entries.length-1];
 return <div className="panel tracker-card"><div className="tracker-card-title"><div><b>{tracker.name}</b><small>Target: {tracker.target} {tracker.unit}</small></div><span className="tracker-value">{latest?latest.value+' '+tracker.unit:'—'}</span></div><div className="tracker-entry"><input type="number" value={value} onChange={e=>setValue(e.target.value)} placeholder={'Value ('+tracker.unit+')'}/><button className="secondary-btn" onClick={()=>{if(value!==''&&Number.isFinite(Number(value))){onRecord(Number(value));setValue('');}}}>Record</button></div><small className="muted-text">{tracker.entries.length} recorded entries</small></div>;
}
function Reviews({data,completion}:{data:State;completion:number}) {
 const [period,setPeriod]=useState<'week'|'month'|'quarter'|'year'>('week');
 const now=new Date();
 const endKey=today();
 const start=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 if(period==='week'){const offset=(start.getDay()+6)%7;start.setDate(start.getDate()-offset);}
 if(period==='month')start.setDate(1);
 if(period==='quarter'){start.setMonth(Math.floor(start.getMonth()/3)*3,1);}
 if(period==='year'){start.setMonth(0,1);}
 const startKey=localDateKey(start);
 const inPeriod=(value?:string)=>{const key=localDateKeyFromValue(value);return Boolean(key&&key>=startKey&&key<=endKey);};
 const doneTasks=data.tasks.filter(t=>t.status==='Completed'&&inPeriod(t.completedAt));
 const journal=data.entries.filter(e=>inPeriod(e.date));
 const events=journal.filter(e=>e.type.toLowerCase()==='event');
 const habitCheckins=data.habits.reduce((n,h)=>n+h.doneDates.filter(d=>inPeriod(d)).length,0);
 const milestones=data.goals.flatMap(g=>g.milestones).filter(m=>m.done&&inPeriod(m.completedAt));
 const sources=data.sources.filter(s=>inPeriod(s.capturedAt));
 const pages=data.pages.filter(p=>inPeriod(p.updated));
 const weekStart=new Date(now.getFullYear(),now.getMonth(),now.getDate());weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7));
 const bars=Array.from({length:7},(_,i)=>{const d=new Date(weekStart);d.setDate(weekStart.getDate()+i);const key=localDateKey(d);return {label:d.toLocaleDateString('en',{weekday:'short'}),count:data.tasks.filter(t=>t.status==='Completed'&&localDateKeyFromValue(t.completedAt)===key).length};});
 const max=Math.max(1,...bars.map(b=>b.count));
 const periodNames={week:'Weekly',month:'Monthly',quarter:'Quarterly',year:'Yearly'};
 const rangeLabel=start.toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'})+' – '+now.toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'});
 return <><PageHeader eyebrow="REFLECT & ADJUST" title="Reviews" description="Look back at what actually happened, across weeks, months, quarters and years."/><div className="toolbar"><div className="view-tabs" role="group" aria-label="Recap period">{(Object.keys(periodNames) as Array<keyof typeof periodNames>).map(key=><button key={key} className={period===key?'selected':''} aria-pressed={period===key} onClick={()=>setPeriod(key)}>{periodNames[key]}</button>)}</div></div><div className="panel review-period-heading"><div><span className="eyebrow">{periodNames[period]} RECAP</span><h2>{rangeLabel}</h2><p>Counts are calculated from records saved in this workspace. Empty periods stay empty.</p></div></div><div className="stats-grid"><Stat icon={CheckCircle2} label="Missions completed" value={doneTasks.length} note={periodNames[period]+' period'}/><Stat icon={BookOpen} label="Journal entries" value={journal.length} note={events.length+' recorded life events'}/><Stat icon={Activity} label="Habit check-ins" value={habitCheckins} note="Check-ins recorded in period"/><Stat icon={Flag} label="Milestones completed" value={milestones.length} note="Goal milestones completed"/></div><div className="stats-grid"><Stat icon={Archive} label="Sources captured" value={sources.length} note="Memory library additions"/><Stat icon={FileText} label="Knowledge pages updated" value={pages.length} note="Pages updated in period"/><Stat icon={Target} label="Active goals" value={data.goals.filter(g=>g.status==='Active').length} note="Current workspace snapshot"/><Stat icon={TrendingUp} label="Overall completion" value={completion} note="All-time mission completion"/></div>{period==='week'&&<div className="panel review-chart"><SectionTitle>Completed missions · this week (Monday to Sunday)</SectionTitle><div className="bar-chart">{bars.map(b=><div className="bar-column" key={b.label}><span>{b.count||''}</span><div className="bar-track"><i style={{height:(b.count/max*100)+'%'}}/></div><small>{b.label}</small></div>)}</div></div>}<div className="panel review-note"><div className="review-note-icon"><Sparkles size={18}/></div><div><b>{periodNames[period]} reflection</b><p>{period==='week'?'What moved forward this week? What did you learn? What deserves attention next?':period==='month'?'Which moments, projects and ideas defined this month? What should carry into next month?':period==='quarter'?'What changed across these three months? Which goals gained momentum, and what needs a new approach?':'What defined this year? Which achievements, discoveries, decisions and moments should be preserved?'}</p><small>This is a factual activity recap, not an AI-generated interpretation. Add your own reflection to the Journal to preserve the story behind the numbers.</small></div></div></>;
}
function exportDatabaseCsv(database:Database) {
 const headers=database.properties.map(p=>p.name);
 const rows=database.records.map(r=>database.properties.map(p=>{const v=r.values[p.id];return Array.isArray(v)?v.join(';'):String(v??'');}));
 const csv=[headers,...rows].map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=database.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.csv';a.click();URL.revokeObjectURL(url);
}
function parseCsv(text:string):string[][] {
 const rows:string[][]=[];let row:string[]=[];let cell='';let quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'&&quoted&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"'){quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.length))rows.push(row);row=[];cell='';}else cell+=c;}
 row.push(cell);if(row.some(x=>x.length))rows.push(row);return rows;
}
function CsvImportPanel({database,onImport}:{database:Database;onImport:(records:DbRecord[])=>void}) {
 const [error,setError]=useState('');
 const [preview,setPreview]=useState<DbRecord[]|null>(null);
 const read=async(file?:File)=>{if(!file)return;try{const rows=parseCsv(await file.text());if(rows.length<2)throw new Error('CSV needs a header row and at least one record.');const headers=rows[0];const records=rows.slice(1).map(row=>{const values:DbRecord['values']={};database.properties.forEach(p=>{const index=headers.findIndex(h=>h.trim().toLowerCase()===p.name.toLowerCase());const raw=index>=0?(row[index]||''):'';values[p.id]=p.type==='checkbox'?raw.toLowerCase()==='true'||raw==='1':p.type==='number'?(raw===''?'':Number(raw)):p.type==='relation'?[]:raw;});return {id:uid(),values};});setPreview(records);setError('');}catch(e){setError(e instanceof Error?e.message:'Could not read CSV.');setPreview(null);}};
 return <div className="db-csv-panel"><label>Choose a CSV file<input type="file" accept=".csv,text/csv" onChange={e=>read(e.target.files?.[0])}/></label>{error&&<p>{error}</p>}{preview&&<><span>{preview.length} records ready to import. Columns are matched by property name.</span><button className="primary-btn" onClick={()=>onImport(preview)}>Import {preview.length} records</button></>}</div>;
}
function Databases({data,onCreate,onUpdate,onDelete}:{data:State;onCreate:(db:Database)=>void;onUpdate:(db:Database)=>void;onDelete:(id:string)=>void}) {
 const [selected,setSelected]=useState<string|null>(null);
 const [newName,setNewName]=useState('');
 const [newDescription,setNewDescription]=useState('');
 const [showCreate,setShowCreate]=useState(false);
 const current=data.databases.find(d=>d.id===selected)||data.databases[0];
 useEffect(()=>{if(!selected&&data.databases[0])setSelected(data.databases[0].id);if(selected&&!data.databases.some(d=>d.id===selected))setSelected(data.databases[0]?.id||null);},[data.databases,selected]);
 const create=()=>{if(!newName.trim())return;const db:Database={id:uid(),name:newName.trim(),description:newDescription.trim(),properties:[{id:uid(),name:'Name',type:'text',options:[]}],records:[],view:'table',created:new Date().toISOString()};onCreate(db);setSelected(db.id);setNewName('');setNewDescription('');setShowCreate(false);};
 return <><PageHeader eyebrow="FLEXIBLE STRUCTURE" title="Databases" description="Build your own collections, define properties and organize records in different views." action={()=>setShowCreate(v=>!v)} actionLabel="New database"/>
 {showCreate&&<form className="panel db-create-form" onSubmit={e=>{e.preventDefault();create();}}><div><b>Create a database</b><p>Start with a name. You can add properties and records next.</p></div><input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="e.g. Experiments, Books, Ideas" required/><input value={newDescription} onChange={e=>setNewDescription(e.target.value)} placeholder="What will this database organize? (optional)"/><div className="db-form-actions"><button type="button" className="secondary-btn" onClick={()=>setShowCreate(false)}>Cancel</button><button className="primary-btn" type="submit"><Plus size={14}/>Create database</button></div></form>}
 <div className="database-layout"><aside className="panel database-sidebar"><div className="db-side-heading">YOUR DATABASES <span>{data.databases.length}</span></div>{data.databases.map(db=><button key={db.id} className={'db-side-item '+(current?.id===db.id?'selected':'')} onClick={()=>setSelected(db.id)}><Grid2X2 size={15}/><span>{db.name}<small>{db.records.length} records</small></span><ChevronRight size={14}/></button>)}{!data.databases.length&&<p className="muted-text">Your custom collections will appear here.</p>}</aside>
 {current?<DatabaseWorkspace key={current.id} database={current} databases={data.databases} onUpdate={onUpdate} onDelete={()=>{if(confirm('Delete this database and all its records?')){onDelete(current.id);setSelected(null);}}}/>:<div className="panel db-empty"><Empty icon={Layers3} title="Your database studio is ready" description="Create a database for anything you want to organize: research, books, experiments, content ideas or reusable assets." action={()=>setShowCreate(true)} actionLabel="Create your first database"/></div>}</div>
 </>;
}
function DatabaseWorkspace({database,databases,onUpdate,onDelete}:{database:Database;databases:Database[];onUpdate:(db:Database)=>void;onDelete:()=>void}) {
 const [propertyName,setPropertyName]=useState('');
 const [propertyType,setPropertyType]=useState<DbPropertyType>('text');
 const [propertyOptions,setPropertyOptions]=useState('');
 const [showProperty,setShowProperty]=useState(false);
 const [filter,setFilter]=useState('');
 const [sortId,setSortId]=useState('');
 const [sortDirection,setSortDirection]=useState<'asc'|'desc'>('asc');
 const [activeSavedView,setActiveSavedView]=useState('');
 const [relationDatabaseId,setRelationDatabaseId]=useState('');
 const [relationPropertyId,setRelationPropertyId]=useState('');
 const [rollupTargetPropertyId,setRollupTargetPropertyId]=useState('');
 const [aggregate,setAggregate]=useState<'count'|'sum'|'average'>('count');
 const [csvImport,setCsvImport]=useState(false);
 const patch=(changes:Partial<Database>)=>onUpdate({...database,...changes});
 const addProperty=()=>{if(!propertyName.trim())return;const p:DbProperty={id:uid(),name:propertyName.trim(),type:propertyType,options:propertyType==='select'?propertyOptions.split(',').map(x=>x.trim()).filter(Boolean):[],...(propertyType==='relation'?{relationDatabaseId}:{}),...(propertyType==='rollup'?{relationPropertyId,relationDatabaseId,aggregate,rollupTargetPropertyId}:{})};patch({properties:[...database.properties,p],records:database.records.map(r=>({...r,values:{...r.values,[p.id]:p.type==='checkbox'?false:p.type==='relation'?[]:''}}))});setPropertyName('');setPropertyOptions('');setPropertyType('text');setShowProperty(false);};
 const addRecord=()=>{const values:DbRecord['values']={};database.properties.forEach(p=>values[p.id]=p.type==='checkbox'?false:p.type==='relation'?[]:'');patch({records:[...database.records,{id:uid(),values}]});};
 const setValue=(recordId:string,propertyId:string,value:string|number|boolean|string[])=>patch({records:database.records.map(r=>r.id===recordId?{...r,values:{...r.values,[propertyId]:value}}:r)});
 const removeProperty=(id:string)=>{if(database.properties.length===1){alert('A database must keep at least one property.');return;}if(!confirm('Remove this property and its values from every record?'))return;patch({properties:database.properties.filter(p=>p.id!==id),records:database.records.map(r=>{const values={...r.values};delete values[id];return {...r,values};})});};
 const removeRecord=(id:string)=>patch({records:database.records.filter(r=>r.id!==id)});
 const rollupValue=(record:DbRecord,p:DbProperty)=>calculateRollup(database,record,p,databases);
 const filtered=database.records.filter(r=>database.properties.some(p=>String(p.type==='rollup'?rollupValue(r,p):r.values[p.id]??'').toLowerCase().includes(filter.toLowerCase())));
 const sorted=[...filtered].sort((a,b)=>{if(!sortId)return 0;const av=a.values[sortId]??'',bv=b.values[sortId]??'';const result=typeof av==='number'&&typeof bv==='number'?av-bv:String(av).localeCompare(String(bv));return sortDirection==='asc'?result:-result;});
 const boardProperty=database.properties.find(p=>p.type==='select');
 const relationTargets=(p:DbProperty)=>databases.find(d=>d.id===p.relationDatabaseId);

 const renderCell=(record:DbRecord,p:DbProperty)=>{const value=record.values[p.id]??(p.type==='checkbox'?false:p.type==='relation'?[]:'');if(p.type==='rollup')return <span className="db-rollup-value">{String(rollupValue(record,p))}</span>;if(p.type==='relation'){const target=relationTargets(p);const selected=Array.isArray(value)?value:[];return <select aria-label={p.name} multiple value={selected} onChange={e=>setValue(record.id,p.id,Array.from(e.target.selectedOptions).map(o=>o.value))}>{(target?.records||[]).map(r=><option key={r.id} value={r.id}>{String(r.values[target?.properties[0]?.id||'']??'Untitled record')}</option>)}</select>;}if(p.type==='checkbox')return <input aria-label={p.name} type="checkbox" checked={Boolean(value)} onChange={e=>setValue(record.id,p.id,e.target.checked)}/>;if(p.type==='select')return <select aria-label={p.name} value={String(value)} onChange={e=>setValue(record.id,p.id,e.target.value)}><option value="">Unset</option>{p.options.map(o=><option key={o}>{o}</option>)}</select>;return <input aria-label={p.name} type={p.type==='number'?'number':p.type==='date'?'date':'text'} value={String(value)} onChange={e=>setValue(record.id,p.id,p.type==='number'?(e.target.value===''?'':Number(e.target.value)):e.target.value)}/>;};
 return <section className="panel db-workspace"><div className="db-workspace-head"><div><div className="eyebrow">CUSTOM DATABASE</div><h2>{database.name}</h2><p>{database.description||'Your own structured collection.'}</p></div><button className="icon-btn danger-hover" title="Delete database" onClick={onDelete}><Trash2 size={16}/></button></div>
 <div className="db-toolbar"><div className="db-view-switch"><button className={database.view==='table'?'selected':''} onClick={()=>patch({view:'table'})}><List size={14}/>Table</button><button className={database.view==='board'?'selected':''} disabled={!boardProperty} title={!boardProperty?'Add a select property to use board view':''} onClick={()=>patch({view:'board'})}><Layers3 size={14}/>Board</button></div><input className="db-filter" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Filter records..."/><select className="db-sort" value={sortId} onChange={e=>setSortId(e.target.value)}><option value="">Sort: manual</option>{database.properties.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select><button className="icon-btn" title="Toggle sort direction" onClick={()=>setSortDirection(v=>v==='asc'?'desc':'asc')}><ArrowDownUp size={15}/></button><select className="db-sort" value={activeSavedView} onChange={e=>{const v=database.savedViews?.find(x=>x.id===e.target.value);setActiveSavedView(e.target.value);if(v){setFilter(v.filter);setSortId(v.sortId);setSortDirection(v.sortDirection);patch({view:v.view});}}}><option value="">Saved views…</option>{(database.savedViews||[]).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select><button className="secondary-btn" onClick={()=>{const name=prompt('Name this view');if(!name?.trim())return;const v:DbSavedView={id:uid(),name:name.trim(),filter,sortId,sortDirection,view:database.view};patch({savedViews:[...(database.savedViews||[]),v]});setActiveSavedView(v.id);}}>Save view</button><button className="secondary-btn" onClick={()=>exportDatabaseCsv(database)}><Download size={13}/>CSV</button><button className="secondary-btn" onClick={()=>setCsvImport(v=>!v)}><Upload size={13}/>Import CSV</button></div>
 {database.view==='table'?<div className="db-table-wrap"><table className="db-table"><thead><tr>{database.properties.map(p=><th key={p.id}><span>{p.name}</span><small>{p.type}</small><button title={'Remove '+p.name} onClick={()=>removeProperty(p.id)}><X size={11}/></button></th>)}<th className="db-actions-head"></th></tr></thead><tbody>{sorted.map(r=><tr key={r.id}>{database.properties.map(p=><td key={p.id}>{renderCell(r,p)}</td>)}<td><button className="icon-btn" title="Delete record" onClick={()=>removeRecord(r.id)}><Trash2 size={13}/></button></td></tr>)}</tbody></table>{!sorted.length&&<div className="db-no-records">{filter?'No records match this filter.':'No records yet. Add your first row.'}</div>}</div>:<div className="db-board">{(boardProperty?.options||[]).map(option=><div className="db-board-column" key={option}><h3>{option} <span>{sorted.filter(r=>r.values[boardProperty!.id]===option).length}</span></h3>{sorted.filter(r=>r.values[boardProperty!.id]===option).map(r=><article className="db-board-card" key={r.id}>{database.properties.filter(p=>p.id!==boardProperty!.id).slice(0,3).map(p=><div key={p.id}><small>{p.name}</small><b>{String(r.values[p.id]??'')||'—'}</b></div>)}<select aria-label="Move card" value={String(r.values[boardProperty!.id]||'')} onChange={e=>setValue(r.id,boardProperty!.id,e.target.value)}>{boardProperty!.options.map(o=><option key={o}>{o}</option>)}</select></article>)}</div>)}</div>}
 {csvImport&&<CsvImportPanel database={database} onImport={records=>{patch({records:[...database.records,...records]});setCsvImport(false);}}/>}<div className="db-bottom-actions"><button className="secondary-btn" onClick={addRecord}><Plus size={14}/>Add record</button><button className="secondary-btn" onClick={()=>setShowProperty(v=>!v)}><SlidersHorizontal size={14}/>Manage properties</button><span>{database.records.length} total records</span></div>
 {showProperty&&<form className="db-property-form" onSubmit={e=>{e.preventDefault();addProperty();}}><input value={propertyName} onChange={e=>setPropertyName(e.target.value)} placeholder="Property name" required/><select value={propertyType} onChange={e=>setPropertyType(e.target.value as DbPropertyType)}><option value="text">Text</option><option value="number">Number</option><option value="date">Date</option><option value="select">Select</option><option value="checkbox">Checkbox</option><option value="relation">Relation</option><option value="rollup">Rollup</option></select>{propertyType==='select'&&<input value={propertyOptions} onChange={e=>setPropertyOptions(e.target.value)} placeholder="Options separated by commas"/>}{(propertyType==='relation'||propertyType==='rollup')&&<select value={relationDatabaseId} onChange={e=>{setRelationDatabaseId(e.target.value);setRelationPropertyId('');}}><option value="">Choose related database</option>{databases.filter(d=>d.id!==database.id).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select>}{propertyType==='rollup'&&<><select value={relationPropertyId} onChange={e=>setRelationPropertyId(e.target.value)}><option value="">Choose relation property</option>{database.properties.filter(p=>p.type==='relation'&&p.relationDatabaseId===relationDatabaseId).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><select value={aggregate} onChange={e=>setAggregate(e.target.value as 'count'|'sum'|'average')}><option value="count">Count related</option><option value="sum">Sum related values</option><option value="average">Average related values</option></select>{aggregate!=='count'&&<select value={rollupTargetPropertyId} onChange={e=>setRollupTargetPropertyId(e.target.value)}><option value="">Choose numeric property</option>{(databases.find(d=>d.id===relationDatabaseId)?.properties||[]).filter(p=>p.type==='number').map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>}</>}<button className="primary-btn" type="submit"><Plus size={14}/>Add property</button></form>}
 </section>;
}
function SettingsPage({data,storageMode,recoveryNotice,onDismissRecovery,onExport,onImport,onReplace,onReset}:{data:State;storageMode:PersistenceMode;recoveryNotice:string|null;onDismissRecovery:()=>void;onExport:()=>void;onImport:()=>void;onReplace:(value:unknown)=>void;onReset:()=>void}) {
 return <><PageHeader eyebrow="CONTROL & OWNERSHIP" title="Settings & data" description="Your workspace, your records. Understand where data lives and keep a portable backup."/>{recoveryNotice&&<section className="panel recovery-panel" role="alert"><div className="recovery-heading"><div className="recovery-icon"><Activity size={18}/></div><div><h3>Storage recovery needs your attention</h3><p>{recoveryNotice}</p></div></div><div className="recovery-actions"><button className="primary-btn" onClick={onImport}><Upload size={15}/>Restore from backup</button><button className="secondary-btn" onClick={onExport}><Download size={15}/>Export current state</button><button className="secondary-btn" onClick={onDismissRecovery}>Dismiss for now</button></div></section>}<div className="settings-grid"><div className="panel settings-card"><div className="settings-icon"><Download size={19}/></div><h3>Export workspace</h3><p>Download all current Mission OS records as a JSON backup.</p><button className="secondary-btn" onClick={onExport}><Download size={15}/>Export JSON</button></div><div className="panel settings-card"><div className="settings-icon"><Upload size={19}/></div><h3>Restore workspace</h3><p>Restore a compatible backup. This replaces the data currently stored in this browser.</p><button className="secondary-btn" onClick={onImport}><Upload size={15}/>Choose backup</button></div><div className="panel settings-card"><div className="settings-icon"><Activity size={19}/></div><h3>Local-first storage</h3><p>Primary storage: {storageMode==='indexeddb'?'IndexedDB':'localStorage fallback'}.</p><div className="storage-counts"><span>{data.tasks.length} missions</span><span>{data.projects.length} projects</span><span>{data.entries.length} journal entries</span><span>{data.pages.length} pages</span></div></div><div className="panel settings-card warning-card"><div className="settings-icon"><Trash2 size={19}/></div><h3>Clear local workspace</h3><p>Permanently remove all Mission OS data from this browser.</p><button className="danger-btn" onClick={onReset}><Trash2 size={15}/>Delete local data</button></div></div><CloudSettings data={data} onReplace={onReplace}/><div className="notice"><CircleHelp size={17}/><div><b>Prototype data notice</b><p>This V10 foundation stores workspace data locally in IndexedDB, with a best-effort localStorage recovery mirror and fallback. Cloud transfer is manual and requires a separately configured Supabase project. Browser-local storage and this prototype are not a secure vault. Do not store sensitive information here.</p></div></div></>;
}
function Modal({kind,projects,initialProjectId,onClose,onTask,onProject,onEntry,onPage,onHabit,onTracker,onGoal}:{kind:string;projects:Project[];initialProjectId?:string;onClose:()=>void;onTask:(t:string,p:Priority,d:string,n:string,projectId:string)=>void;onProject:(n:string,d:string)=>void;onEntry:(t:string,c:string,type:string)=>void;onPage:(t:string)=>void;onHabit:(n:string,f:string)=>void;onTracker:(n:string,u:string,t:number)=>void;onGoal:(t:string,d:string,date:string)=>void}) {
 const [title,setTitle]=useState('');const [description,setDescription]=useState('');const [priority,setPriority]=useState<Priority>('Medium');const [due,setDue]=useState('');const [projectId,setProjectId]=useState(initialProjectId||'');const [type,setType]=useState('Note');const [frequency,setFrequency]=useState('Daily');const [unit,setUnit]=useState('sessions');const [target,setTarget]=useState('1');const [targetDate,setTargetDate]=useState('');
 const labels:any={task:'New mission',project:'New project',entry:'Quick capture',page:'New knowledge page',habit:'Add a habit',tracker:'Create tracker',goal:'Create a goal'};
 const submit=()=>{if(kind==='task')onTask(title,priority,due,description,projectId);if(kind==='project')onProject(title,description);if(kind==='entry')onEntry(title,description,type);if(kind==='page')onPage(title);if(kind==='habit')onHabit(title,frequency);if(kind==='tracker')onTracker(title,unit,Number(target)||1);if(kind==='goal')onGoal(title,description,targetDate);};
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal"><div className="modal-head"><div><div className="eyebrow">MISSION OS</div><h2>{labels[kind]}</h2></div><button className="icon-btn" onClick={onClose}><X size={18}/></button></div><form onSubmit={e=>{e.preventDefault();submit();}}><label>{kind==='entry'?'Title':'Name'}<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder={kind==='task'?'What needs to happen?':'Give it a name'} required={kind!=='entry'}/></label>{(kind==='task'||kind==='project'||kind==='entry'||kind==='goal')&&<label>{kind==='entry'?'Your thoughts': 'Description / notes'}<textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Add context (optional)"/></label>}{kind==='goal'&&<label>Target date (optional)<input type="date" value={targetDate} onChange={e=>setTargetDate(e.target.value)}/></label>}{kind==='task'&&<div className="form-row"><label>Priority<select value={priority} onChange={e=>setPriority(e.target.value as Priority)}>{priorities.map(p=><option key={p}>{p}</option>)}</select></label><label>Due date<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label></div>}{kind==='task'&&projects.length>0&&<label>Project<select value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="">No project</option>{projects.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>}{kind==='entry'&&<label>Entry type<select value={type} onChange={e=>setType(e.target.value)}>{['Note','Idea','Learning','Decision','Reflection','Event','Project update'].map(x=><option key={x}>{x}</option>)}</select></label>}{kind==='habit'&&<label>Frequency<select value={frequency} onChange={e=>setFrequency(e.target.value)}>{['Daily','Weekdays','Weekly','Flexible'].map(x=><option key={x}>{x}</option>)}</select></label>}{kind==='tracker'&&<div className="form-row"><label>Unit<input value={unit} onChange={e=>setUnit(e.target.value)} placeholder="pages, hours, sessions"/></label><label>Target<input type="number" min="1" value={target} onChange={e=>setTarget(e.target.value)}/></label></div>}<div className="modal-actions"><button type="button" className="secondary-btn" onClick={onClose}>Cancel</button><button type="submit" className="primary-btn"><Plus size={15}/>Create</button></div></form></div></div>;
}
