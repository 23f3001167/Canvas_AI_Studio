import { Download, Heart, Maximize2, MoreHorizontal } from "lucide-react";
import type { MediaAsset } from "../types";

export function MediaCard({ asset, onFavorite }: { asset: MediaAsset; onFavorite: () => void }) {
  return (
    <div className="media-card">
      <div className="media-frame">
        {asset.kind === "video" ? <video src={asset.url} controls playsInline /> : <img src={asset.url} alt={asset.prompt} />}
        <div className="media-overlay">
          <button title="Open media" onClick={() => window.open(asset.url, "_blank")}><Maximize2 size={16} /></button>
        </div>
      </div>
      <div className="media-meta">
        <span>{asset.kind === "video" ? "VIDEO" : "IMAGE"} · {asset.model.split("/").pop()}</span>
        <div className="media-actions">
          <button className={asset.favorite ? "active" : ""} onClick={onFavorite} title="Favorite"><Heart size={15} fill={asset.favorite ? "currentColor" : "none"} /></button>
          <a href={asset.url} download target="_blank" rel="noreferrer" title="Download"><Download size={15} /></a>
          <button title="More"><MoreHorizontal size={15} /></button>
        </div>
      </div>
    </div>
  );
}
