import { Archive, Check, ChevronDown, ChevronRight, Clock3, Compass, Copy, FolderHeart, FolderPlus, Grid2x2, HelpCircle, LockKeyhole, LogOut, MoreHorizontal, Pencil, Pin, Plus, Search, Settings, Share2, Sparkles, Trash2, UserCircle } from "lucide-react";
import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import type { Conversation, Project } from "../types";

function ConversationRow({ conversation, activeId, view, setView, onSelect, onDelete, onRename, onPin, onArchive, onMove, projects, menuId, setMenuId, menuPosition, setMenuPosition, shareConversation, showNotice }: {
  conversation: Conversation; activeId: string; view: string; setView: (view: string) => void; onSelect: (id: string) => void; onDelete: (id: string) => void; onRename: (id: string) => void; onPin: (id: string) => void; onArchive: (id: string, archived: boolean) => void; onMove: (id: string, projectId: string) => void; projects: Project[]; menuId?: string; setMenuId: (id?: string) => void; menuPosition?: { top: number; left: number }; setMenuPosition: (position?: { top: number; left: number }) => void; shareConversation: (conversation: Conversation) => void; showNotice: (message: string) => void;
}) {
  const openMenu = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    setMenuPosition({ top: Math.min(rect.top, window.innerHeight - 480), left: rect.right + 8 });
    setMenuId(menuId === conversation.id ? undefined : conversation.id);
  };
  return <div className={`conversation-item ${activeId === conversation.id && view === "studio" ? "active" : ""}`}>
    <button onClick={() => { onSelect(conversation.id); setView("studio"); }}><span>{conversation.pinned && <Pin size={10} className="pinned-icon" />}{conversation.title || "Untitled creation"}</span></button>
    <button className="conversation-menu-button" onClick={openMenu}><MoreHorizontal size={14} /></button>
    {menuId === conversation.id && <div className="conversation-menu conversation-menu-rich" style={{ position: "fixed", top: menuPosition?.top, left: menuPosition?.left }} onClick={(event) => event.stopPropagation()}>
      <button onClick={() => { onPin(conversation.id); setMenuId(undefined); }}><Pin size={13} /> {conversation.pinned ? "Unpin" : "Pin"}<kbd>P</kbd></button>
      <button onClick={() => { onRename(conversation.id); setMenuId(undefined); }}><Pencil size={13} /> Rename<kbd>R</kbd></button>
      <button onClick={() => { shareConversation(conversation); setMenuId(undefined); }}><Share2 size={13} /> Share</button>
      <button onClick={async () => { try { await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?conversation=${encodeURIComponent(conversation.id)}`); showNotice("Link copied"); } catch { showNotice("Copy failed"); } setMenuId(undefined); }}><Copy size={13} /> Copy link</button>
      <div className="menu-divider" />
      <button onClick={() => setMenuId(undefined)}><LockKeyhole size={13} /> Lock</button>
      <div className="move-label">Move to project</div>
      {projects.map((project) => <button key={project.id} onClick={() => { onMove(conversation.id, project.id); setMenuId(undefined); }}><FolderPlus size={13} /> {project.name}{conversation.projectId === project.id && <Check size={12} />}</button>)}
      <div className="menu-divider" />
      <button onClick={() => { onArchive(conversation.id, !conversation.archived); setMenuId(undefined); }}><Archive size={13} /> {conversation.archived ? "Restore" : "Archive"}<kbd>A</kbd></button>
      <button className="danger-menu" onClick={() => { onDelete(conversation.id); setMenuId(undefined); }}><Trash2 size={13} /> Delete</button>
    </div>}
  </div>;
}

export function Sidebar({ conversations, activeId, onNew, onSelect, onDelete, onSettings, onLogout, onRename, onPin, onArchive, onMove, onCreateProject, projects, view, setView, width, onResize, user }: {
  conversations: Conversation[]; activeId: string; onNew: () => void; onSelect: (id: string) => void; onDelete: (id: string) => void;
  onSettings: () => void; onLogout: () => void; onRename: (id: string) => void; onPin: (id: string) => void; onArchive: (id: string, archived: boolean) => void; onMove: (id: string, projectId: string) => void; onCreateProject: () => void; projects: Project[];
  view: string; setView: (view: string) => void; width: number; onResize: (width: number) => void; user: { name: string; email: string };
}) {
  const [resizing, setResizing] = useState(false);
  const [menuId, setMenuId] = useState<string>();
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number }>();
  const [showArchived, setShowArchived] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>();
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [recentOpen, setRecentOpen] = useState(true);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!resizing) return;
    const move = (event: MouseEvent) => onResize(Math.min(420, Math.max(220, event.clientX)));
    const stop = () => setResizing(false);
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", stop);
    return () => { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", stop); };
  }, [resizing, onResize]);
  useEffect(() => {
    const closeMenusOutsideSidebar = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest(".sidebar")) {
        setMenuId(undefined);
        setMenuPosition(undefined);
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", closeMenusOutsideSidebar);
    return () => document.removeEventListener("mousedown", closeMenusOutsideSidebar);
  }, []);
  const visibleConversations = conversations.filter((item) => Boolean(item.archived) === showArchived && `${item.title} ${item.messages.map((message) => message.content).join(" ")}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt.localeCompare(a.updatedAt));
  const projectConversations = (projectId: string) => conversations.filter((item) => item.projectId === projectId && Boolean(item.archived) === showArchived && `${item.title} ${item.messages.map((message) => message.content).join(" ")}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const showNotice = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 2200); };
  const shareConversation = async (conversation: Conversation) => {
    const url = `${window.location.origin}${window.location.pathname}?conversation=${encodeURIComponent(conversation.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: conversation.title, text: "Open this Canvas creation", url });
      else { await navigator.clipboard.writeText(url); showNotice("Link copied"); return; }
      showNotice("Share link ready");
    } catch { /* user cancelled the native share sheet */ }
  };
  return <aside className={`sidebar ${resizing ? "is-resizing" : ""}`} style={{ width }} onClick={() => { setMenuId(undefined); setMenuPosition(undefined); setAccountOpen(false); }}>
    <div className="sidebar-resize-handle" onMouseDown={() => setResizing(true)} title="Drag to resize sidebar" />
    <div className="brand"><div className="brand-mark"><Sparkles size={16} /></div><span>canvas</span><small>AI studio</small><button className="sidebar-search-toggle" onClick={(event) => { event.stopPropagation(); setSearchOpen(!searchOpen); }} title="Search history"><Search size={16} /></button></div>
    <div className="sidebar-scroll">
      {searchOpen && <div className="sidebar-search"><Search size={14} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search creations" /></div>}
      <nav className="primary-nav">
        {[["studio", Compass, "Studio"], ["gallery", Grid2x2, "Gallery"], ["skills", FolderHeart, "Skills"]].map(([id, Icon, label]) => <button key={String(id)} className={view === id ? "active" : ""} onClick={() => setView(String(id))}><Icon size={17} /> {label as string}</button>)}
      </nav>
      <div className="project-head section-head"><button className="section-toggle" onClick={() => setProjectsOpen(!projectsOpen)} title={projectsOpen ? "Collapse projects" : "Expand projects"}><span>Projects</span>{projectsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button>{projectsOpen && <button onClick={(event) => { event.stopPropagation(); onCreateProject(); }} title="Create project"><FolderPlus size={14} /></button>}</div>
      {projectsOpen && <div className="project-list">{projects.map((project) => { const expanded = expandedProjects.has(project.id); const items = projectConversations(project.id); return <div className="project-group" key={project.id}><button className={`project-chip ${selectedProjectId === project.id ? "active" : ""}`} onClick={() => { setSelectedProjectId(project.id); setExpandedProjects((current) => { const next = new Set(current); if (next.has(project.id)) next.delete(project.id); else next.add(project.id); return next; }); }}><span className="project-chevron">{expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</span><span className="project-dot" />{project.name}<small>{items.length}</small></button>{expanded && <div className="project-conversations">{items.length ? items.map((conversation) => <ConversationRow key={conversation.id} conversation={conversation} activeId={activeId} view={view} setView={setView} onSelect={onSelect} onDelete={onDelete} onRename={onRename} onPin={onPin} onArchive={onArchive} onMove={onMove} projects={projects} menuId={menuId} setMenuId={setMenuId} menuPosition={menuPosition} setMenuPosition={setMenuPosition} shareConversation={shareConversation} showNotice={showNotice} />) : <span className="project-empty">No conversations yet</span>}</div>}</div>; })}{!projects.length && <span className="project-empty">No projects yet</span>}</div>}
      <div className="history-head section-head"><button className="section-toggle" onClick={() => setRecentOpen(!recentOpen)} title={recentOpen ? "Collapse recent creations" : "Expand recent creations"}><span>{showArchived ? "Archived" : "Recent creations"}</span>{recentOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button>{recentOpen && <div className="history-actions"><button onClick={(event) => { event.stopPropagation(); onNew(); }} title="New creation"><Plus size={14} /></button><button onClick={(event) => { event.stopPropagation(); setShowArchived(!showArchived); }} title={showArchived ? "Show recent" : "Show archived"}>{showArchived ? <Clock3 size={14} /> : <Archive size={14} />}</button></div>}</div>
      {recentOpen && <div className="conversation-list">{visibleConversations.map((conversation) => <ConversationRow key={conversation.id} conversation={conversation} activeId={activeId} view={view} setView={setView} onSelect={onSelect} onDelete={onDelete} onRename={onRename} onPin={onPin} onArchive={onArchive} onMove={onMove} projects={projects} menuId={menuId} setMenuId={setMenuId} menuPosition={menuPosition} setMenuPosition={setMenuPosition} shareConversation={shareConversation} showNotice={showNotice} />)}</div>}
    </div>
    <div className="sidebar-footer sidebar-account-footer"><button className="sidebar-account" onClick={(event) => { event.stopPropagation(); setAccountOpen(!accountOpen); }}><span className="sidebar-account-avatar">AR</span><span className="sidebar-account-copy"><strong>{user.name}</strong><small>{user.email}</small></span><span className="sidebar-account-more">···</span></button>{accountOpen && <div className="account-menu" onClick={(event) => event.stopPropagation()}><div className="account-menu-head"><span className="sidebar-account-avatar">AR</span><div><strong>{user.name}</strong><small>{user.email}</small></div><span>›</span></div><div className="menu-divider" /><button><UserCircle size={16} /> Profile</button><button onClick={onSettings}><Settings size={16} /> Settings</button><div className="menu-divider" /><button><HelpCircle size={16} /> Help</button><button className="danger-menu" onClick={onLogout}><LogOut size={16} /> Log out</button></div>}{notice && <div className="sidebar-toast">{notice}</div>}</div>
  </aside>;
}
