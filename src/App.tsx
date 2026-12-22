import { AlertCircle, CheckCircle2, ChevronDown, LoaderCircle, Menu, Moon, PanelLeftClose, PanelLeftOpen, Send, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Composer } from "./components/Composer";
import { Gallery } from "./components/Gallery";
import { MediaCard } from "./components/MediaCard";
import { Sidebar } from "./components/Sidebar";
import { SkillPanel } from "./components/SkillPanel";
import { AuthScreen, type AuthUser } from "./components/AuthScreen";
import { AgentFormCard } from "./components/AgentFormCard";
import { DeleteConversationDialog } from "./components/DeleteConversationDialog";
import { id, loadAssets, loadConversations, loadProjects, saveAssets, saveConversations, saveProjects } from "./lib/storage";
import type { AgentEvent, Attachment, ChatMessage, Conversation, GenerationOptions, MediaAsset, Project, Skill } from "./types";
import { IMAGE_MODELS } from "./lib/catalog";

function newConversation(): Conversation {
  const now = new Date().toISOString();
  return { id: id("conversation"), title: "New creation", createdAt: now, updatedAt: now, messages: [] };
}

function formatTime(value: string) { return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value)); }

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem("canvas-auth-user") || "null") as AuthUser | null; } catch { return null; }
  });
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations().map((conversation) => conversation.projectId === "inbox" ? { ...conversation, projectId: undefined } : conversation));
  const [draftConversation, setDraftConversation] = useState<Conversation>();
  const [assets, setAssets] = useState<MediaAsset[]>(() => loadAssets());
  const [projects, setProjects] = useState<Project[]>(() => loadProjects().filter((project) => project.id !== "inbox"));
  const [activeId, setActiveId] = useState("");
  const [view, setView] = useState("studio");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [panelOpen, setPanelOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(() => Number(localStorage.getItem("canvas-sidebar-width")) || 260);
  const [darkMode, setDarkMode] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingApproval, setPendingApproval] = useState<{ messageId: string; prompt: string }>();
  const [deleteRequest, setDeleteRequest] = useState<string>();
  const promotedDraftIds = useRef(new Set<string>());
  const [attachment, setAttachment] = useState<Attachment>();
  const [options, setOptions] = useState<GenerationOptions>({ kind: "image", model: IMAGE_MODELS[0].id, aspectRatio: "1:1", quality: "standard" });
  const active = useMemo(() => conversations.find((item) => item.id === activeId) || (draftConversation?.id === activeId ? draftConversation : undefined) || conversations[0], [activeId, conversations, draftConversation]);

  useEffect(() => {
    if (!conversations.length && !draftConversation) { const conversation = newConversation(); setDraftConversation(conversation); setActiveId(conversation.id); }
    else if (!activeId) setActiveId(conversations[0].id);
  }, [activeId, conversations, draftConversation]);
  useEffect(() => { saveConversations(conversations); }, [conversations]);
  useEffect(() => { saveAssets(assets); }, [assets]);
  useEffect(() => { saveProjects(projects); }, [projects]);
  useEffect(() => {
    const ownership = new Map<string, string>();
    for (const conversation of loadConversations()) {
      for (const message of conversation.messages) {
        for (const asset of message.media || []) ownership.set(asset.id, conversation.id);
      }
    }
    setAssets((current) => current.map((asset) => asset.conversationId ? asset : { ...asset, conversationId: ownership.get(asset.id) }));
    fetch("/api/assets").then((response) => response.ok ? response.json() : []).then((serverAssets: Array<Record<string, unknown>>) => {
      if (!serverAssets.length) return;
      setAssets((current) => {
        const merged = [...current];
        for (const item of serverAssets) {
          if (!merged.some((asset) => asset.id === item.id)) merged.push({
            id: String(item.id), kind: item.kind as "image" | "video", url: String(item.url),
            model: String(item.model), prompt: String(item.prompt), createdAt: String(item.created_at), favorite: Boolean(item.favorite), conversationId: item.conversation_id ? String(item.conversation_id) : undefined,
          });
        }
        return merged.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      });
    }).catch(() => undefined);
  }, []);
  useEffect(() => {
    const conversationId = new URLSearchParams(window.location.search).get("conversation");
    const match = conversationId && conversations.find((conversation) => conversation.id === conversationId);
    if (match) setActiveId(match.id);
  }, [conversations]);
  useEffect(() => {
    for (const conversation of conversations) {
      fetch(`/api/conversations/${conversation.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: conversation.title, messages: conversation.messages, projectId: conversation.projectId, pinned: conversation.pinned, archived: conversation.archived }),
      }).catch(() => undefined);
    }
  }, [conversations]);

  const updateConversation = (conversation: Conversation) => {
    if (draftConversation?.id === conversation.id && !promotedDraftIds.current.has(conversation.id)) {
      setDraftConversation(conversation);
      if (conversation.messages.length > 0) {
        promotedDraftIds.current.add(conversation.id);
        setConversations((items) => [conversation, ...items]);
        setDraftConversation(undefined);
      }
    } else {
      setConversations((items) => items.map((item) => item.id === conversation.id ? conversation : item));
    }
  };
  const createNew = () => { const conversation = newConversation(); setDraftConversation(conversation); setActiveId(conversation.id); setView("studio"); };
  const deleteConversation = (conversationId: string) => setDeleteRequest(conversationId);
  const confirmDeleteConversation = async (conversationId: string, deleteAssets: boolean) => {
    const next = conversations.filter((item) => item.id !== conversationId);
    if (!next.length) {
      const conversation = newConversation();
      setDraftConversation(conversation);
      setActiveId(conversation.id);
    } else {
      if (draftConversation?.id === conversationId) setDraftConversation(undefined);
      setConversations(next);
      if (activeId === conversationId) setActiveId(next[0].id);
    }
    if (deleteAssets) {
      setAssets((items) => items.filter((asset) => asset.conversationId !== conversationId));
    }
    await fetch(`/api/conversations/${conversationId}?deleteAssets=${deleteAssets}`, { method: "DELETE" }).catch(() => undefined);
    setDeleteRequest(undefined);
  };
  const updateConversationMeta = (conversationId: string, update: Partial<Conversation>) => setConversations((items) => items.map((item) => item.id === conversationId ? { ...item, ...update } : item));
  const createProject = () => {
    const name = window.prompt("Project name");
    if (!name?.trim()) return;
    setProjects((items) => [...items, { id: id("project"), name: name.trim(), createdAt: new Date().toISOString() }]);
  };
  const renameConversation = (conversationId: string) => {
    const conversation = conversations.find((item) => item.id === conversationId);
    const title = window.prompt("Rename creation", conversation?.title || "Untitled creation");
    if (title?.trim()) updateConversationMeta(conversationId, { title: title.trim() });
  };
  const useSkill = (skill: Skill) => { setOptions((value) => ({ ...value, kind: skill.kind, model: skill.model })); setPanelOpen(false); setView("studio"); };
  const favorite = (asset: MediaAsset) => setAssets((items) => items.map((item) => item.id === asset.id ? { ...item, favorite: !item.favorite } : item));
  const resizeSidebar = (width: number) => { setSidebarWidth(width); localStorage.setItem("canvas-sidebar-width", String(width)); };
  const logout = () => { localStorage.removeItem("canvas-auth-user"); setUser(null); };

  async function generate(prompt: string, approved = false) {
    if (!active || busy) return;
    if (!approved && options.model.endsWith("/edit") && attachment) {
      const approvalMessage: ChatMessage = { id: id("message"), role: "assistant", content: "I’m ready to edit the reference image. Please review and approve the generation before I spend fal credits.", createdAt: new Date().toISOString(), status: "approval" };
      updateConversation({ ...active, updatedAt: new Date().toISOString(), messages: [...active.messages, approvalMessage] });
      setPendingApproval({ messageId: approvalMessage.id, prompt });
      return;
    }
    const fullPrompt = prompt;
    const userMessage: ChatMessage = { id: id("message"), role: "user", content: prompt, createdAt: new Date().toISOString(), attachments: attachment ? [attachment] : undefined };
    const assistantId = id("message");
    const assistant: ChatMessage = { id: assistantId, role: "assistant", content: "", createdAt: new Date().toISOString(), status: "thinking" };
    const title = active.messages.length <= 1 ? prompt.slice(0, 34) : active.title;
    let conversation = { ...active, title, updatedAt: new Date().toISOString(), messages: [...active.messages, userMessage, assistant] };
    updateConversation(conversation); setBusy(true); setStatus("Thinking");
    try {
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: active.id, prompt: fullPrompt, options: { ...options, referenceUrl: attachment?.url } }) });
      if (!response.body) throw new Error("The server did not return a generation stream.");
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = "";
      while (true) {
        const { value, done } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n"); buffer = events.pop() || "";
        for (const chunk of events) {
          const line = chunk.split("\n").find((item) => item.startsWith("data: ")); if (!line) continue;
          const event = JSON.parse(line.slice(6)) as AgentEvent;
          if (event.type === "message") assistant.content += `${assistant.content ? "\n\n" : ""}${event.text}`;
          if (event.type === "progress") { assistant.status = "generating"; setStatus(event.status); }
          if (event.type === "media") { assistant.media = [...(assistant.media || []), event.asset]; assistant.status = "complete"; setAssets((items) => [event.asset, ...items]); }
          if (event.type === "error") { assistant.status = "error"; assistant.error = event.message; setStatus("Needs attention"); }
          conversation = { ...conversation, updatedAt: new Date().toISOString(), messages: conversation.messages.map((message) => message.id === assistantId ? { ...assistant } : message) };
          updateConversation(conversation);
        }
      }
      if (assistant.status !== "error") { assistant.status = "complete"; setStatus("Complete"); }
    } catch (error) { assistant.status = "error"; assistant.error = error instanceof Error ? error.message : "Something went wrong."; setStatus("Needs attention"); }
    conversation = { ...conversation, updatedAt: new Date().toISOString(), messages: conversation.messages.map((message) => message.id === assistantId ? { ...assistant } : message) }; updateConversation(conversation); setBusy(false); setAttachment(undefined);
  }

  if (!user) return <AuthScreen onAuthenticated={setUser} />;

  return <div className={`app-shell ${darkMode ? "theme-dark" : "theme-light"}`}>
    {sidebarOpen && <Sidebar conversations={conversations} activeId={active?.id || ""} onNew={createNew} onSelect={setActiveId} onDelete={deleteConversation} onRename={renameConversation} onLogout={logout} onPin={(conversationId) => updateConversationMeta(conversationId, { pinned: !conversations.find((item) => item.id === conversationId)?.pinned })} onArchive={(conversationId, archived) => updateConversationMeta(conversationId, { archived })} onMove={(conversationId, projectId) => updateConversationMeta(conversationId, { projectId })} onCreateProject={createProject} projects={projects} view={view} setView={setView} onSettings={() => setSettingsOpen(true)} width={sidebarWidth} onResize={resizeSidebar} user={user} />}
    <main className="main-area">
      <header className="topbar"><button className="icon-button" onClick={() => setSidebarOpen(!sidebarOpen)}>{sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}</button><div className="mobile-brand"><Sparkles size={15} /> canvas</div>{view === "studio" && <div className="topbar-workspace"><div><p className="eyebrow">Creative workspace</p><h1>{active?.title || "New creation"}</h1></div></div>}<div className="topbar-spacer" /><button className="icon-button theme-toggle" onClick={() => setDarkMode(!darkMode)} title={darkMode ? "Use light mode" : "Use dark mode"}><Moon size={17} /></button></header>
      {view === "gallery" ? <Gallery assets={assets} onFavorite={favorite} /> : view === "skills" ? <section className="page skills-page"><div className="page-head"><div><p className="eyebrow">Reusable workflows</p><h1>Skills</h1><p>Give the agent a head start with a creative recipe.</p></div></div><div className="skills-page-grid">{["brand", "product", "storyboard", "portrait"].map((key) => <button key={key} onClick={() => { setPanelOpen(true); setView("studio"); }}><Sparkles size={18} /><strong>{key[0].toUpperCase() + key.slice(1)} direction</strong><span>Open in studio →</span></button>)}</div></section> : <section className="studio">
        <div className="thread">
          {active?.messages.map((message, messageIndex) => <div key={message.id} className={`message-row ${message.role}`}><div className={`message-avatar ${message.role}`}>{message.role === "assistant" ? <Sparkles size={14} /> : "AR"}</div><div className="message-body"><div className="message-label">{message.role === "assistant" ? "Canvas" : "You"} <span>{formatTime(message.createdAt)}</span></div>{message.content && <div className="message-text">{message.content}</div>}{message.status === "approval" && pendingApproval?.messageId === message.id && <AgentFormCard onApprove={() => { setPendingApproval(undefined); generate(pendingApproval.prompt, true); }} onCancel={() => { setPendingApproval(undefined); updateConversation({ ...active, messages: active.messages.filter((item) => item.id !== message.id) }); }} />}{message.attachments?.map((item) => <div className="reference-preview" key={item.id}><img src={item.url} alt={item.name} /><span>{item.name}</span></div>)}{message.status === "thinking" && <div className="agent-card"><LoaderCircle className="spin" size={17} /><span>Understanding your direction...</span></div>}{message.status === "generating" && <div className="agent-card generating"><LoaderCircle className="spin" size={17} /><span>Creating your visual...</span><div className="progress-line"><i /></div></div>}{message.status === "error" && <div className="error-card"><AlertCircle size={17} /><div><strong>Generation paused</strong><p>{message.error}</p><button onClick={() => { const previous = active.messages[messageIndex - 1]; if (previous?.role === "user") generate(previous.content); }}>Try again</button></div></div>}{message.media?.map((asset) => <MediaCard key={asset.id} asset={asset} onFavorite={() => favorite(asset)} />)}{message.status === "complete" && message.media?.length ? <div className="result-label"><CheckCircle2 size={14} /> Ready to use</div> : null}</div></div>)}
          {!active?.messages.length && <div className="empty-state"><div className="empty-orb"><Sparkles size={24} /></div><h2>Make something remarkable</h2><p>Describe an idea, mood, product, or story. Canvas will take it from there.</p><div className="suggestions"><button onClick={() => generate("A cinematic product campaign for a sculptural glass perfume bottle on black volcanic rock, moody sunrise light")}>Product campaign <Send size={14} /></button><button onClick={() => generate("A dreamy editorial portrait of a woman in a silver space suit, soft lavender studio light")}>Editorial portrait <Send size={14} /></button></div></div>}
        </div>
        <Composer options={options} setOptions={setOptions} onSubmit={generate} busy={busy} onSkill={() => setPanelOpen(true)} attachment={attachment} setAttachment={setAttachment} />
      </section>}
      {panelOpen && <SkillPanel onClose={() => setPanelOpen(false)} onUse={useSkill} />}
      {settingsOpen && <div className="settings-overlay" onClick={() => setSettingsOpen(false)}><section className="settings-panel" onClick={(event) => event.stopPropagation()}><div className="drawer-head"><div><p className="eyebrow">Workspace preferences</p><h2>Settings</h2></div><button onClick={() => setSettingsOpen(false)}><X size={18} /></button></div><div className="settings-section"><span>Appearance</span><button className="settings-choice" onClick={() => setDarkMode(!darkMode)}><span><Moon size={16} /> {darkMode ? "Dark appearance" : "Light appearance"}</span><i className={darkMode ? "toggle-on" : ""} /></button></div><div className="settings-section"><span>Generation</span><div className="settings-row"><div><strong>Image-only Version 1</strong><small>Uses the six GoStudio-approved fal models.</small></div><b>Active</b></div></div><div className="settings-section"><span>Connection</span><div className="settings-row"><div><strong>fal.ai</strong><small>Credential stays on the server.</small></div><b className="connected">Connected</b></div></div><div className="settings-actions"><button className="settings-close" onClick={() => setSettingsOpen(false)}>Done</button><button className="settings-logout" onClick={logout}>Log out</button></div></section></div>}
      {deleteRequest && <DeleteConversationDialog onCancel={() => setDeleteRequest(undefined)} onConfirm={(deleteAssets) => confirmDeleteConversation(deleteRequest, deleteAssets)} />}
    </main>
  </div>;
}
