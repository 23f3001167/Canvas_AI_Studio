import { Download, X } from "lucide-react";
import { useEffect } from "react";
import type { MediaAsset } from "../types";

export function MediaViewer({ asset, onClose }: { asset: MediaAsset; onClose: () => void }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);
  return <div className="media-viewer-overlay" role="dialog" aria-modal="true" aria-label="Image viewer" onClick={onClose}>
    <div className="media-viewer" onClick={(event) => event.stopPropagation()}>
      <header><div><span>IMAGE</span><strong>{asset.model.split("/").pop()}</strong></div><div className="media-viewer-actions">
        <a href={`/api/download?url=${encodeURIComponent(asset.url)}`} download={`canvas-${asset.id}.png`} title="Download image"><Download size={17} /></a>
        <button onClick={onClose} title="Close viewer"><X size={19} /></button>
      </div></header>
      <div className="media-viewer-stage"><img src={asset.url} alt={asset.prompt} /></div>
      <p>{asset.prompt}</p>
    </div>
  </div>;
}
