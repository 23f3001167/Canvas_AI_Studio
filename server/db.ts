import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config();
export type ConversationRow = { id: string; title: string; created_at: string; updated_at: string; messages: string; project_id?: string; pinned?: number; archived?: number; agent_conversation_id?: string };
export type AssetRow = { id: string; kind: string; url: string; model: string; prompt: string; created_at: string; favorite: number; conversation_id?: string };
type Store = { conversations: ConversationRow[]; assets: AssetRow[] };
const databasePath = process.env.DATABASE_PATH || "./data/canvas.json";
fs.mkdirSync(path.dirname(databasePath), { recursive: true });
let store: Store = { conversations: [], assets: [] };
if (fs.existsSync(databasePath)) {
  try { store = JSON.parse(fs.readFileSync(databasePath, "utf8")) as Store; } catch { /* start clean if the file is malformed */ }
}
function persist() { fs.writeFileSync(databasePath, JSON.stringify(store, null, 2)); }
export const db = {
  conversations: {
    all: () => [...store.conversations].sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    upsert: (row: ConversationRow) => {
      const index = store.conversations.findIndex((item) => item.id === row.id);
      if (index >= 0) store.conversations[index] = row; else store.conversations.push(row);
      persist();
    },
    remove: (id: string) => { store.conversations = store.conversations.filter((item) => item.id !== id); persist(); },
  },
  assets: {
    all: () => [...store.assets].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    add: (row: AssetRow) => { store.assets.push(row); persist(); },
    removeAll: () => { store.assets = []; persist(); },
    removeForConversation: (conversationId: string) => { store.assets = store.assets.filter((asset) => asset.conversation_id !== conversationId); persist(); },
    toggleFavorite: (id: string) => {
      const item = store.assets.find((asset) => asset.id === id);
      if (item) item.favorite = item.favorite ? 0 : 1;
      persist();
    },
  },
};
