import { ArrowUp, Image, Link2, Paperclip, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Attachment, GenerationOptions } from "../types";
import { IMAGE_MODELS } from "../lib/catalog";

export function Composer({ options, setOptions, onSubmit, busy, onSkill, attachment, setAttachment }: {
  options: GenerationOptions; setOptions: (value: GenerationOptions) => void; onSubmit: (prompt: string) => void;
  busy: boolean; onSkill: () => void; attachment?: Attachment; setAttachment: (value?: Attachment) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const models = IMAGE_MODELS;
  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (composerRef.current && !composerRef.current.contains(event.target as Node)) setShowAdvanced(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);
  const submit = () => { if (prompt.trim() && !busy) { onSubmit(prompt.trim()); setPrompt(""); } };
  const onFile = (file?: File) => {
    if (!file || file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setAttachment({ id: crypto.randomUUID(), name: file.name, type: file.type, url: String(reader.result), size: file.size });
    reader.readAsDataURL(file);
  };
  return (
    <div className="composer-wrap" ref={composerRef}>
      {attachment && <div className="attachment-chip"><Paperclip size={14} /> {attachment.name}<button onClick={() => setAttachment()}><X size={13} /></button></div>}
      <div className="composer">
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }} placeholder="Describe the visual you want to create..." rows={2} />
        <div className="composer-toolbar">
          <div className="toolbar-left">
            <button onClick={() => fileRef.current?.click()} title="Add reference"><Paperclip size={16} /><span>Reference</span></button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            <button onClick={() => { const url = window.prompt("Paste an image URL"); if (url) setAttachment({ id: crypto.randomUUID(), name: "Remote reference", type: "image/url", url }); }} title="Add URL"><Link2 size={16} /></button>
            <button onClick={() => setShowAdvanced(!showAdvanced)} className={showAdvanced ? "selected" : ""}><Sparkles size={16} /><span>Controls</span></button>
            <button onClick={onSkill}><span>Skills</span></button>
          </div>
          <button className="send-button" disabled={!prompt.trim() || busy} onClick={submit}><ArrowUp size={17} /></button>
        </div>
      </div>
      {showAdvanced && <div className="advanced-controls"><div className="advanced-head"><div><strong>Generation controls</strong><span>Fine-tune this creation</span></div><button className="advanced-close" onClick={() => setShowAdvanced(false)} title="Close controls"><X size={16} /></button></div>
        <label>Model <select value={options.model} onChange={(e) => { setOptions({ ...options, model: e.target.value }); setShowAdvanced(false); }}>{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
        <label>Aspect <select value={options.aspectRatio} onChange={(e) => { setOptions({ ...options, aspectRatio: e.target.value }); setShowAdvanced(false); }}><option>1:1</option><option>16:9</option><option>9:16</option><option>4:3</option><option>3:4</option></select></label>
        <div className="control-hint"><Image size={15} /> Image generation and editing only in Version 1.</div>
        <div className="capability-row"><span>More formats</span><button disabled title="Audio provider access is not enabled for this fal key">Audio <small>soon</small></button><button disabled title="3D provider access is not enabled for this fal key">3D <small>soon</small></button></div>
      </div>}
    </div>
  );
}
