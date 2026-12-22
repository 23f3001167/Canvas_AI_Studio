import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { db } from "./db.js";
import { generateWithFal } from "./fal.js";

dotenv.config();
const app = express();
const port = Number(process.env.PORT || 8787);
app.use(cors());
app.use(express.json({ limit: "12mb" }));

const optionsSchema = z.object({
  kind: z.literal("image"),
  model: z.string().min(3).max(160),
  aspectRatio: z.string().default("1:1"),
  quality: z.string().default("standard"),
  duration: z.string().optional(),
  referenceUrl: z.string().max(12_000_000).refine((value) => !value || value.startsWith("http://") || value.startsWith("https://") || value.startsWith("data:image/") || value.startsWith("data:video/"), "Reference must be a URL or media file").optional().or(z.literal("")),
});
const requestSchema = z.object({
  conversationId: z.string().min(1),
  prompt: z.string().min(2).max(5000),
  options: optionsSchema,
});

function send(res: express.Response, event: unknown) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

app.get("/api/health", (_req, res) => res.json({ ok: true, configured: Boolean(process.env.FAL_KEY) }));

app.get("/api/conversations", (_req, res) => {
  const rows = db.conversations.all();
  res.json(rows.map((row) => ({ id: row.id, title: row.title, createdAt: row.created_at, updatedAt: row.updated_at, messages: JSON.parse(row.messages), projectId: row.project_id, pinned: Boolean(row.pinned), archived: Boolean(row.archived) })));
});

app.put("/api/conversations/:id", (req, res) => {
  const body = z.object({ title: z.string(), messages: z.array(z.unknown()), projectId: z.string().optional(), pinned: z.boolean().optional(), archived: z.boolean().optional() }).parse(req.body);
  const now = new Date().toISOString();
  db.conversations.upsert({ id: req.params.id, title: body.title, created_at: now, updated_at: now, messages: JSON.stringify(body.messages), project_id: body.projectId, pinned: body.pinned ? 1 : 0, archived: body.archived ? 1 : 0 });
  res.json({ ok: true });
});

app.delete("/api/conversations/:id", (req, res) => {
  db.conversations.remove(req.params.id);
  if (req.query.deleteAssets === "true") db.assets.removeForConversation(req.params.id);
  res.status(204).end();
});

app.get("/api/assets", (_req, res) => res.json(db.assets.all()));

app.post("/api/assets/:id/favorite", (req, res) => {
  db.assets.toggleFavorite(req.params.id);
  res.json({ ok: true });
});

app.post("/api/generate", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  try {
    const body = requestSchema.parse(req.body);
    send(res, { type: "message", text: "I’ll shape that direction into a focused visual." });
    send(res, { type: "progress", status: "Thinking", detail: "Interpreting your creative direction." });
    const results = await generateWithFal(body.prompt, body.options, (status, detail) => send(res, { type: "progress", status, detail }));
    const assets = results.map((result, index) => {
      const asset = { id: `${Date.now()}-${index}`, kind: result.kind, url: result.url, model: body.options.model, prompt: body.prompt, createdAt: new Date().toISOString(), favorite: false, conversationId: body.conversationId };
      db.assets.add({ id: asset.id, kind: asset.kind, url: asset.url, model: asset.model, prompt: asset.prompt, created_at: asset.createdAt, favorite: 0, conversation_id: asset.conversationId });
      return asset;
    });
    assets.forEach((asset) => send(res, { type: "media", asset }));
    send(res, { type: "done" });
  } catch (error) {
    const message = error instanceof z.ZodError ? "Please check your prompt and generation settings." : error instanceof Error ? error.message : "Generation failed.";
    send(res, { type: "error", code: "GENERATION_FAILED", message });
  } finally {
    res.end();
  }
});

const clientPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(clientPath));
  app.get("*", (_req, res) => res.sendFile(path.join(clientPath, "index.html")));
}
app.listen(port, () => console.log(`Canvas server running on http://localhost:${port}`));
