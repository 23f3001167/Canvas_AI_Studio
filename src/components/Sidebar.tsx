import { Archive, Check, Clock3, Compass, FolderHeart, FolderPlus, Grid2x2, MoreHorizontal, Pin, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { Conversation, Project } from "../types";

export function Sidebar({ conversations, activeId, onNew, onSelect, onDelete, onSettings, onPin, onArchive, onMove, onCreateProject, projects, view, setView, width, onResize, user }: {
  conversations: Conversation[]; activeId: string; onNew: () => void; onSelect: (id: string) => void; onDelete: (id: string) => void;
  onSettings: () => void; onPin: (id: string) => void; onArchive: (id: string, archived: boolean) => void; onMove: (id: string, projectId: string) => void; onCreateProject: () => void; projects: Project[];
  view: string; setView: (view: string) => void; width: number; onResize: (width: number) => void; user: { name: string; email: string };
}) {
  const [resizing, setResizing] = useState(false);
  const [menuId, setMenuId] = useState<string>();
  const [showArchived, setShowArchived] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (!resizing) return;
    const move = (event: MouseEvent) => onResize(Math.min(420, Math.max(220, event.clientX)));
    const stop = () => setResizing(false);
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", stop);
    return () => { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", stop); };
  }, [resizing, onResize]);
  const visibleConversations = conversations.filter((item) => Boolean(item.archived) === showArchived && `${item.title} ${item.messages.map((message) => message.content).join(" ")}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt.localeCompare(a.updatedAt));
  return <aside className={`sidebar ${resizing ? "is-resizing" : ""}`} style={{ width }} onClick={() => menuId && setMenuId(undefined)}>
    <div className="sidebar-resize-handle" onMouseDown={() => setResizing(true)} title="Drag to resize sidebar" />
    <div className="brand"><div className="brand-mark"><Sparkles size={16} /></div><span>canvas</span><small>AI studio</small><button className="sidebar-search-toggle" onClick={(event) => { event.stopPropagation(); setSearchOpen(!searchOpen); }} title="Search history"><Search size={16} /></button></div>
    <div className="sidebar-scroll">
      {searchOpen && <div className="sidebar-search"><Search size={14} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search creations" /></div>}
      <nav className="primary-nav">
        {[["studio", Compass, "Studio"], ["gallery", Grid2x2, "Gallery"], ["skills", FolderHeart, "Skills"]].map(([id, Icon, label]) => <button key={String(id)} className={view === id ? "active" : ""} onClick={() => setView(String(id))}><Icon size={17} /> {label as string}</button>)}
      </nav>
      <div className="project-head"><span>Projects</span><button onClick={(event) => { event.stopPropagation(); onCreateProject(); }} title="Create project"><FolderPlus size={14} /></button></div>
      <div className="project-list">{projects.map((project) => <button key={project.id} className="project-chip"><span className="project-dot" />{project.name}</button>)}</div>
      <div className="history-head"><span>{showArchived ? "Archived" : "Recent creations"}</span><div className="history-actions"><button onClick={(event) => { event.stopPropagation(); onNew(); }} title="New creation"><Plus size={14} /></button><button onClick={(event) => { event.stopPropagation(); setShowArchived(!showArchived); }} title={showArchived ? "Show recent" : "Show archived"}>{showArchived ? <Clock3 size={14} /> : <Archive size={14} />}</button></div></div>
      <div className="conversation-list">{visibleConversations.map((conversation) => <div key={conversation.id} className={`conversation-item ${activeId === conversation.id && view === "studio" ? "active" : ""}`}><button onClick={() => { onSelect(conversation.id); setView("studio"); }}><span>{conversation.pinned && <Pin size={10} className="pinned-icon" />}{conversation.title || "Untitled creation"}</span><small>{conversation.messages.length} messages</small></button><button className="conversation-menu-button" onClick={(event) => { event.stopPropagation(); setMenuId(menuId === conversation.id ? undefined : conversation.id); }}><MoreHorizontal size={14} /></button>{menuId === conversation.id && <div className="conversation-menu" onClick={(event) => event.stopPropagation()}><button onClick={() => { onPin(conversation.id); setMenuId(undefined); }}><Pin size={13} /> {conversation.pinned ? "Unpin" : "Pin"}</button><button onClick={() => { onArchive(conversation.id, !conversation.archived); setMenuId(undefined); }}><Archive size={13} /> {conversation.archived ? "Restore" : "Archive"}</button><div className="move-label">Move to project</div>{projects.map((project) => <button key={project.id} onClick={() => { onMove(conversation.id, project.id); setMenuId(undefined); }}><FolderPlus size={13} /> {project.name}{conversation.projectId === project.id && <Check size={12} />}</button>)}<button className="danger-menu" onClick={() => { onDelete(conversation.id); setMenuId(undefined); }}><Trash2 size={13} /> Delete</button></div>}</div>)}</div>
    </div>
     <div className="sidebar-footer"><button className="sidebar-account" onClick={onSettings}><span className="sidebar-account-avatar">AR</span><span className="sidebar-account-copy"><strong>{user.name}</strong><small>{user.email}</small></span><span className="sidebar-account-more">···</span></button></div>
  </aside>;
}
