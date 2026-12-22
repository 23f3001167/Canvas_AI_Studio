import { Heart, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { MediaAsset } from "../types";
import { MediaCard } from "./MediaCard";

export function Gallery({ assets, onFavorite, onOpen, onClear }: { assets: MediaAsset[]; onFavorite: (asset: MediaAsset) => void; onOpen: (asset: MediaAsset) => void; onClear: () => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "favorites">("all");
  const filtered = useMemo(() => assets.filter((asset) => (filter === "all" || asset.favorite) && `${asset.prompt} ${asset.model}`.toLowerCase().includes(query.toLowerCase())), [assets, filter, query]);
  return <section className="page gallery-page"><div className="page-head"><div><p className="eyebrow">Your library</p><h1>Gallery</h1><p>Every generated image, in one place.</p></div><div className="gallery-tools"><div className="search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search generations" /></div><button className={filter === "all" ? "pill active" : "pill"} onClick={() => setFilter("all")}><SlidersHorizontal size={14} /> All</button><button className={filter === "favorites" ? "pill active" : "pill"} onClick={() => setFilter("favorites")}><Heart size={14} /> Favorites</button>{assets.length > 0 && <button className="pill danger-pill" onClick={onClear} title="Delete all generated images"><Trash2 size={14} /> Clear</button>}</div></div>{filtered.length ? <div className="gallery-grid">{filtered.map((asset) => <MediaCard key={asset.id} asset={asset} onFavorite={() => onFavorite(asset)} onOpen={onOpen} />)}</div> : <div className="empty-library"><div>✦</div><h3>No generations yet</h3><p>{filter === "favorites" && assets.length ? "Favorite an image to see it here." : "Your finished work will appear here."}</p></div>}</section>;
}
