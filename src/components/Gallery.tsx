import { Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import type { MediaAsset } from "../types";
import { MediaCard } from "./MediaCard";

export function Gallery({ assets, onFavorite }: { assets: MediaAsset[]; onFavorite: (asset: MediaAsset) => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const filtered = useMemo(() => assets.filter((a) => (filter === "all" || a.kind === filter) && `${a.prompt} ${a.model}`.toLowerCase().includes(query.toLowerCase())), [assets, filter, query]);
  return <section className="page gallery-page"><div className="page-head"><div><p className="eyebrow">Your library</p><h1>Gallery</h1><p>Every generated image and video, in one place.</p></div><div className="gallery-tools"><div className="search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search generations" /></div><button className={filter === "all" ? "pill active" : "pill"} onClick={() => setFilter("all")}><SlidersHorizontal size={14} /> All</button><button className={filter === "image" ? "pill active" : "pill"} onClick={() => setFilter("image")}>Images</button><button className={filter === "video" ? "pill active" : "pill"} onClick={() => setFilter("video")}>Videos</button></div></div>{filtered.length ? <div className="gallery-grid">{filtered.map((asset) => <MediaCard key={asset.id} asset={asset} onFavorite={() => onFavorite(asset)} />)}</div> : <div className="empty-library"><div>✦</div><h3>No generations yet</h3><p>Your finished work will appear here.</p></div>}</section>;
}
