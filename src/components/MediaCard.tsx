import { Download, Heart, Maximize2, MoreHorizontal } from "lucide-react";
import type { MediaAsset } from "../types";

export function MediaCard({ asset, onFavorite, onOpen }: { asset: MediaAsset; onFavorite: () => void; onOpen?: (asset: MediaAsset) => void }) {
  return (
    <div className="media-card">
      <div className="media-frame">
        <img src={asset.url} alt={asset.prompt} />
        <div className="media-overlay">
          <button title="Open media" onClick={() => onOpen?.(asset)}><Maximize2 size={16} /></button>
        </div>
      </div>
      <div className="media-meta">
        <span>IMAGE · {asset.model.split("/").pop()}</span>
        <div className="media-actions">
          <button className={asset.favorite ? "active" : ""} onClick={onFavorite} title="Favorite"><Heart size={15} fill={asset.favorite ? "currentColor" : "none"} /></button>
          <a href={`/api/download?url=${encodeURIComponent(asset.url)}`} download={`canvas-${asset.id}.png`} title="Download"><Download size={15} /></a>
          <button title="More"><MoreHorizontal size={15} /></button>
        </div>
      </div>
    </div>
  );
}
