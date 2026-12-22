import { AlertCircle, CheckCircle2, LoaderCircle, Moon, PanelLeftClose, PanelLeftOpen, Send, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Composer } from "./components/Composer";
import { Gallery } from "./components/Gallery";
import { MediaCard } from "./components/MediaCard";
import { MediaViewer } from "./components/MediaViewer";
import { Sidebar } from "./components/Sidebar";
import { SkillPanel } from "./components/SkillPanel";
import { AuthScreen, type AuthUser } from "./components/AuthScreen";
import { AgentFormCard } from "./components/AgentFormCard";
import { DeleteConversationDialog } from "./components/DeleteConversationDialog";
import { id, loadAssets, loadConversations, loadProjects, saveAssets, saveConversations, saveProjects } from "./lib/storage";
import type { AgentEvent, Attachment, ChatMessage, Conversation, GenerationOptions, MediaAsset, Project, Skill } from "./types";
import { IMAGE_MODELS } from "./lib/catalog";

type ServerConversation = {
  id: string; title: string; createdAt: string; updatedAt: string; messages: ChatMessage[];
  projectId?: string; pinned?: boolean; archived?: boolean; agentConversationId?: string;
};
type ServerAsset = {
  id: string; url: string; model: string; prompt: string; created_at: string;
  favorite?: boolean | number; conversation_id?: string;
};

function newConversation(): Conversation {
  const now = new Date().toISOString();
  return { id: id("conversation"), title: "New creation", createdAt: now, updatedAt: now, messages: [] };
}

function normalizeMessages(messages: ChatMessage[]): ChatMessage[] {
  return (messages || []).filter((message) => message.status !== "approval").map((message) => ({
    ...message,
    media: message.media?.map((asset) => ({ ...asset, kind: "image" as const })),
    ...(message.status === "thinking" || message.status === "generating"
      ? { status: "error" as const, error: message.error || "This run stopped before finishing. Try again." }
      : {}),
  }));
}

function mergeConversations(current: Conversation[], incoming: ServerConversation[]): Conversation[] {
  const map = new Map(current.map((conversation) => [conversation.id, conversation]));
  for (const item of incoming) {
    if (!item || typeof item.id !== "string" || !Array.isArray(item.messages)) continue;
    const normalized: Conversation = {
      id: item.id,
      title: item.title || "Untitled creation",
      createdAt: item.createdAt || item.updatedAt || new Date().toISOString(),
      updatedAt: item.updatedAt || item.createdAt || new Date().toISOString(),
      messages: normalizeMessages(item.messages),
      projectId: item.projectId || undefined,
      pinned: Boolean(item.pinned),
      archived: Boolean(item.archived),
      agentConversationId: item.agentConversationId || undefined,
    };
    const existing = map.get(item.id);
    if (!existing || normalized.updatedAt >= existing.updatedAt) map.set(item.id, normalized);
  }
  return [...map.values()];
}

function mergeAssets(current: MediaAsset[], incoming: ServerAsset[]): MediaAsset[] {
  const map = new Map(current.map((asset) => [asset.id, asset]));
  for (const item of incoming) {
    if (!item || typeof item.id !== "string" || !item.url) continue;
    const parsed: MediaAsset = {
      id: item.id, kind: "image", url: item.url, model: item.model || "", prompt: item.prompt || "",
      createdAt: item.created_at || new Date().toISOString(), favorite: Boolean(item.favorite),
      conversationId: item.conversation_id ? String(item.conversation_id) : undefined,
    };
    const existing = map.get(parsed.id);
    map.set(parsed.id, existing ? { ...existing, kind: "image", favorite: parsed.favorite, conversationId: existing.conversationId || parsed.conversationId } : parsed);
  }
  return [...map.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function formatTime(value: string) { return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value)); }

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem("canvas-auth-user") || "null") as AuthUser | null; } catch { return null; }
  });
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations().filter((conversation) => conversation.projectId !== "inbox").map((conversation) => ({ ...conversation, messages: normalizeMessages(conversation.messages) })));
  const [draftConversation, setDraftConversation] = useState<Conversation>();
  const [assets, setAssets] = useState<MediaAsset[]>(() => loadAssets().map((asset) => ({ ...asset, kind: "image" as const })));
  const [projects, setProjects] = useState<Project[]>(() => loadProjects().filter((project) => project.id !== "inbox"));
  const [activeId, setActiveId] = useState("");
  const [view, setView] = useState("studio");
  const [busy, setBusy] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(() => Number(localStorage.getItem("canvas-sidebar-width")) || 260);
  const [darkMode, setDarkMode] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteRequest, setDeleteRequest] = useState<string>();
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset>();
  const promotedDraftIds = useRef(new Set<string>());
  const syncedConversations = useRef(new Map<string, string>());
  const syncTimers = useRef(new Map<string, number>());
  const draftConversationRef = useRef(draftConversation);
  draftConversationRef.current = draftConversation;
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

  // Hydrate conversations and Gallery assets from cloud storage (Vercel Blob in production).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const [conversationResponse, assetResponse] = await Promise.all([
          fetch("/api/conversations").catch(() => undefined),
          fetch("/api/assets").catch(() => undefined),
        ]);
        const serverConversations = conversationResponse?.ok ? await conversationResponse.json() as ServerConversation[] : [];
        const serverAssets = assetResponse?.ok ? await assetResponse.json() as ServerAsset[] : [];
        if (cancelled) return;
        if (Array.isArray(serverConversations) && serverConversations.length) {
          setConversations((current) => mergeConversations(current, serverConversations));
          const latest = [...serverConversations].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))[0];
          if (latest && (draftConversationRef.current?.messages.length ?? 0) === 0) {
            setActiveId((current) => current === draftConversationRef.current?.id ? latest.id : current);
          }
        }
        if (Array.isArray(serverAssets) && serverAssets.length) setAssets((current) => mergeAssets(current, serverAssets));
      } finally {
        if (!cancelled) setCloudReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  // Persist settled conversation changes to cloud storage without blocking the stream.
  useEffect(() => {
    if (!user || !cloudReady) return;
    for (const conversation of conversations) {
      if (conversation.messages.some((message) => message.status === "thinking" || message.status === "generating")) continue;
      const payload = {
        title: conversation.title, messages: conversation.messages, projectId: conversation.projectId,
        pinned: conversation.pinned, archived: conversation.archived, createdAt: conversation.createdAt, updatedAt: conversation.updatedAt,
        agentConversationId: conversation.agentConversationId,
      };
      const serialized = JSON.stringify(payload);
      if (syncedConversations.current.get(conversation.id) === serialized) continue;
      const pendingTimer = syncTimers.current.get(conversation.id);
      if (pendingTimer) window.clearTimeout(pendingTimer);
      syncTimers.current.set(conversation.id, window.setTimeout(() => {
        syncTimers.current.delete(conversation.id);
        syncedConversations.current.set(conversation.id, serialized);
        fetch(`/api/conversations/${encodeURIComponent(conversation.id)}`, {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: serialized,
        }).then((response) => { if (!response.ok) syncedConversations.current.delete(conversation.id); }).catch(() => syncedConversations.current.delete(conversation.id));
      }, 250));
    }
  }, [conversations, cloudReady, user]);
  useEffect(() => () => { for (const timer of syncTimers.current.values()) window.clearTimeout(timer); }, []);

  useEffect(() => {
    const conversationId = new URLSearchParams(window.location.search).get("conversation");
    const match = conversationId && conversations.find((conversation) => conversation.id === conversationId);
    if (match) setActiveId(match.id);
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
    setConversations(next);
    if (!next.length) {
      const conversation = newConversation();
      setDraftConversation(conversation);
      setActiveId(conversation.id);
    } else {
      if (draftConversation?.id === conversationId) setDraftConversation(undefined);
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
  const favorite = (asset: MediaAsset) => {
    const applyFavorite = (value: boolean) => {
      setAssets((items) => items.map((item) => item.id === asset.id ? { ...item, favorite: value } : item));
      setConversations((items) => items.map((conversation) => conversation.messages.some((message) => message.media?.some((item) => item.id === asset.id))
        ? { ...conversation, messages: conversation.messages.map((message) => message.media?.some((item) => item.id === asset.id) ? { ...message, media: message.media.map((item) => item.id === asset.id ? { ...item, favorite: value } : item) } : message) }
        : conversation));
    };
    applyFavorite(!asset.favorite);
    fetch(`/api/assets/${encodeURIComponent(asset.id)}/favorite`, { method: "POST" })
      .then((response) => response.ok ? response.json() as Promise<{ favorite?: boolean }> : null)
      .then((result) => { if (result && typeof result.favorite === "boolean") applyFavorite(result.favorite); })
      .catch(() => undefined);
  };
  const resizeSidebar = (width: number) => { setSidebarWidth(width); localStorage.setItem("canvas-sidebar-width", String(width)); };
  const logout = () => { localStorage.removeItem("canvas-auth-user"); setUser(null); };
  const clearGallery = async () => {
    if (!window.confirm("Delete all generated images from Gallery? This cannot be undone.")) return;
    setAssets([]);
    setConversations((items) => items.map((conversation) => ({ ...conversation, messages: conversation.messages.map((message) => ({ ...message, media: undefined })) })));
    await fetch("/api/assets", { method: "DELETE" }).catch(() => undefined);
  };

  async function generate(prompt: string, approved = false) {
    if (!active || busy) return;
    if (!approved && options.model.endsWith("/edit") && attachment) {
      const approvalMessage: ChatMessage = { id: id("message"), role: "assistant", content: "I’m ready to edit the reference image. Please review and approve the generation before I spend fal credits.", createdAt: new Date().toISOString(), status: "approval", approvalPrompt: prompt };
      updateConversation({ ...active, updatedAt: new Date().toISOString(), messages: [...active.messages, approvalMessage] });
      return;
    }
    const fullPrompt = prompt;
    const userMessage: ChatMessage = { id: id("message"), role: "user", content: prompt, createdAt: new Date().toISOString(), attachments: attachment ? [attachment] : undefined };
    const assistantId = id("message");
    const assistant: ChatMessage = { id: assistantId, role: "assistant", content: "", createdAt: new Date().toISOString(), status: "thinking" };
    const title = active.messages.length <= 1 ? prompt.slice(0, 34) : active.title;
    let conversation = { ...active, title, updatedAt: new Date().toISOString(), messages: [...active.messages, userMessage, assistant] };
    updateConversation(conversation); setBusy(true);
    try {
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: active.id, agentConversationId: active.agentConversationId, prompt: fullPrompt, options: { ...options, referenceUrl: attachment?.url } }) });
      if (!response.ok || !response.body) throw new Error(`The server did not return a generation stream (${response.status}).`);
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ""; let streamError: string | undefined;
      while (true) {
        const { value, done } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n"); buffer = events.pop() || "";
        for (const chunk of events) {
          const line = chunk.split("\n").find((item) => item.startsWith("data: ")); if (!line) continue;
          const event = JSON.parse(line.slice(6)) as AgentEvent;
          if (event.type === "message") assistant.content += `${assistant.content ? "\n\n" : ""}${event.text}`;
          if (event.type === "progress") { assistant.status = "generating"; }
          if (event.type === "conversation") { conversation = { ...conversation, agentConversationId: event.id }; }
          if (event.type === "media") { assistant.media = [...(assistant.media || []), event.asset]; assistant.status = "complete"; setAssets((items) => [event.asset, ...items]); }
          if (event.type === "error") { assistant.status = "error"; assistant.error = event.message; streamError = event.message; }
          conversation = { ...conversation, updatedAt: new Date().toISOString(), messages: conversation.messages.map((message) => message.id === assistantId ? { ...assistant } : message) };
          updateConversation(conversation);
        }
      }
      if (streamError) { assistant.status = "error"; assistant.error = streamError; }
      else if (!assistant.media?.length) { assistant.status = "error"; assistant.error = "The agent stopped before returning an image. Please try again."; }
      else { assistant.status = "complete"; }
    } catch (error) { assistant.status = "error"; assistant.error = error instanceof Error ? error.message : "Something went wrong."; }
    conversation = { ...conversation, updatedAt: new Date().toISOString(), messages: conversation.messages.map((message) => message.id === assistantId ? { ...assistant } : message) }; updateConversation(conversation); setBusy(false); setAttachment(undefined);
  }

  if (!user) return <AuthScreen onAuthenticated={setUser} />;

  return <div className={`app-shell ${darkMode ? "theme-dark" : "theme-light"}`}>
    {sidebarOpen && <Sidebar conversations={conversations} activeId={active?.id || ""} onNew={createNew} onSelect={setActiveId} onDelete={deleteConversation} onRename={renameConversation} onLogout={logout} onPin={(conversationId) => updateConversationMeta(conversationId, { pinned: !conversations.find((item) => item.id === conversationId)?.pinned })} onArchive={(conversationId, archived) => updateConversationMeta(conversationId, { archived })} onMove={(conversationId, projectId) => updateConversationMeta(conversationId, { projectId })} onCreateProject={createProject} projects={projects} view={view} setView={setView} onSettings={() => setSettingsOpen(true)} width={sidebarWidth} onResize={resizeSidebar} user={user} />}
    <main className="main-area">
      <header className="topbar"><button className="icon-button" onClick={() => setSidebarOpen(!sidebarOpen)}>{sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}</button><div className="mobile-brand"><Sparkles size={15} /> canvas</div>{view === "studio" && <div className="topbar-workspace"><div><p className="eyebrow">Creative workspace</p><h1>{active?.title || "New creation"}</h1></div></div>}<div className="topbar-spacer" /><button className="icon-button theme-toggle" onClick={() => setDarkMode(!darkMode)} title={darkMode ? "Use light mode" : "Use dark mode"}><Moon size={17} /></button></header>
       {view === "gallery" ? <Gallery assets={assets} onFavorite={favorite} onOpen={setSelectedAsset} onClear={clearGallery} /> : view === "skills" ? <section className="page skills-page"><div className="page-head"><div><p className="eyebrow">Reusable workflows</p><h1>Skills</h1><p>Give the agent a head start with a creative recipe.</p></div></div><div className="skills-page-grid">{["brand", "product", "storyboard", "portrait"].map((key) => <button key={key} onClick={() => { setPanelOpen(true); setView("studio"); }}><Sparkles size={18} /><strong>{key[0].toUpperCase() + key.slice(1)} direction</strong><span>Open in studio →</span></button>)}</div></section> : <section className="studio">
        <div className="thread">
           {active?.messages.map((message, messageIndex) => <div key={message.id} className={`message-row ${message.role}`}><div className={`message-avatar ${message.role}`}>{message.role === "assistant" ? <Sparkles size={14} /> : "AR"}</div><div className="message-body"><div className="message-label">{message.role === "assistant" ? "Canvas" : "You"} <span>{formatTime(message.createdAt)}</span></div>{message.content && <div className="message-text">{message.content}</div>}{message.status === "approval" && message.approvalPrompt && messageIndex === active.messages.length - 1 && <AgentFormCard onApprove={() => generate(message.approvalPrompt!, true)} onCancel={() => updateConversation({ ...active, updatedAt: new Date().toISOString(), messages: active.messages.filter((item) => item.id !== message.id) })} />}{message.attachments?.map((item) => <div className="reference-preview" key={item.id}><img src={item.url} alt={item.name} /><span>{item.name}</span></div>)}{message.status === "thinking" && <div className="agent-card"><LoaderCircle className="spin" size={17} /><span>Understanding your direction...</span></div>}{message.status === "generating" && <div className="agent-card generating"><LoaderCircle className="spin" size={17} /><span>Creating your visual...</span><div className="progress-line"><i /></div></div>}{message.status === "error" && <div className="error-card"><AlertCircle size={17} /><div><strong>Generation paused</strong><p>{message.error}</p><button onClick={() => { const previous = active.messages[messageIndex - 1]; if (previous?.role === "user") generate(previous.content); }}>Try again</button></div></div>}{message.media?.map((asset) => <MediaCard key={asset.id} asset={asset} onFavorite={() => favorite(asset)} onOpen={setSelectedAsset} />)}{message.status === "complete" && message.media?.length ? <div className="result-label"><CheckCircle2 size={14} /> Ready to use</div> : null}</div></div>)}
          {!active?.messages.length && <div className="empty-state"><div className="empty-orb"><Sparkles size={24} /></div><h2>Make something remarkable</h2><p>Describe an idea, mood, product, or story. Canvas will take it from there.</p><div className="suggestions"><button onClick={() => generate("A cinematic product campaign for a sculptural glass perfume bottle on black volcanic rock, moody sunrise light")}>Product campaign <Send size={14} /></button><button onClick={() => generate("A dreamy editorial portrait of a woman in a silver space suit, soft lavender studio light")}>Editorial portrait <Send size={14} /></button></div></div>}
       </div>
        <Composer options={options} setOptions={setOptions} onSubmit={generate} busy={busy} onSkill={() => setPanelOpen(true)} attachment={attachment} setAttachment={setAttachment} />
      </section>}
      {panelOpen && <SkillPanel onClose={() => setPanelOpen(false)} onUse={useSkill} />}
      {settingsOpen && <div className="settings-overlay" onClick={() => setSettingsOpen(false)}><section className="settings-panel" onClick={(event) => event.stopPropagation()}><div className="drawer-head"><div><p className="eyebrow">Workspace preferences</p><h2>Settings</h2></div><button onClick={() => setSettingsOpen(false)}><X size={18} /></button></div><div className="settings-section"><span>Appearance</span><button className="settings-choice" onClick={() => setDarkMode(!darkMode)}><span><Moon size={16} /> {darkMode ? "Dark appearance" : "Light appearance"}</span><i className={darkMode ? "toggle-on" : ""} /></button></div><div className="settings-section"><span>Generation</span><div className="settings-row"><div><strong>Image-only Version 1</strong><small>Uses the six GoStudio-approved fal models.</small></div><b>Active</b></div></div><div className="settings-section"><span>Connection</span><div className="settings-row"><div><strong>fal.ai</strong><small>Credential stays on the server.</small></div><b className="connected">Connected</b></div></div><div className="settings-actions"><button className="settings-close" onClick={() => setSettingsOpen(false)}>Done</button><button className="settings-logout" onClick={logout}>Log out</button></div></section></div>}
       {deleteRequest && <DeleteConversationDialog onCancel={() => setDeleteRequest(undefined)} onConfirm={(deleteAssets) => confirmDeleteConversation(deleteRequest, deleteAssets)} />}
       {selectedAsset && <MediaViewer asset={selectedAsset} onClose={() => setSelectedAsset(undefined)} />}
    </main>
  </div>;
}
