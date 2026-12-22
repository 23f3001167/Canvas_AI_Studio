import { BlobPreconditionFailedError, del, get, list, put } from "@vercel/blob";
import type { AssetRow, ConversationRow } from "./db.js";

const key = (collection: string, id: string) => `${collection}/${encodeURIComponent(id)}.json`;
async function read<T>(pathname: string) {
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) return;
  return { row: await new Response(result.stream).json() as T, etag: result.blob.etag };
}
async function all<T>(collection: string) {
  const rows: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `${collection}/`, limit: 50, cursor });
    const entries = await Promise.all(page.blobs.map(blob => read<T>(blob.pathname)));
    for (const entry of entries) if (entry) rows.push(entry.row);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return rows;
}
function write(collection: string, row: { id: string }, ifMatch?: string) {
  return put(key(collection, row.id), JSON.stringify(row), {
    access: "private", allowOverwrite: true, addRandomSuffix: false, ifMatch,
    contentType: "application/json",
  });
}
export const db = {
  conversations: {
    all: async () => (await all<ConversationRow>("conversations")).sort((a,b) => b.updated_at.localeCompare(a.updated_at)),
    upsert: (row: ConversationRow) => write("conversations", row),
    remove: (id: string) => del(key("conversations", id)),
  },
  assets: {
    all: async () => (await all<AssetRow>("assets")).sort((a,b) => b.created_at.localeCompare(a.created_at)),
    add: (row: AssetRow) => write("assets", row),
    removeAll: async () => {
      const paths = (await list({ prefix: "assets/", limit: 1000 })).blobs.map((blob) => blob.pathname);
      if (paths.length) await del(paths);
    },
    removeForConversation: async (id: string) => {
      const paths = (await all<AssetRow>("assets")).filter(row => row.conversation_id === id).map(row => key("assets", row.id));
      if (paths.length) await del(paths);
    },
    toggleFavorite: async (id: string) => {
      for (let attempt = 0; ; attempt++) {
        const entry = await read<AssetRow>(key("assets", id));
        if (!entry) return;
        entry.row.favorite = entry.row.favorite ? 0 : 1;
        try { await write("assets", entry.row, entry.etag); return; }
        catch (err) { if (!(err instanceof BlobPreconditionFailedError) || attempt >= 2) throw err; }
      }
    },
  },
};
