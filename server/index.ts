import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";
import type { AgentRequest } from "@fal-ai/client";
import { APPROVED_IMAGE_MODELS, generateWithAgent } from "./fal.js";

dotenv.config();
const { db } = process.env.VERCEL ? await import("./blob-db.js") : await import("./db.js");
const app = express();
const port = Number(process.env.PORT || 8787);
app.use(cors());
app.use(express.json({ limit: "12mb" }));

const optionsSchema = z.object({
  kind: z.literal("image"),
  model: z.enum(APPROVED_IMAGE_MODELS),
  aspectRatio: z.string().default("1:1"),
  quality: z.string().default("standard"),
  referenceUrl: z.string().max(12_000_000).refine((value) => !value || value.startsWith("http://") || value.startsWith("https://") || value.startsWith("data:image/"), "Reference must be an image URL or file").optional().or(z.literal("")),
});
const requestSchema = z.object({
  conversationId: z.string().min(1),
  agentConversationId: z.string().optional(),
  prompt: z.string().min(2).max(5000),
  options: optionsSchema,
});

function send(res: express.Response, event: unknown) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

app.get("/api/health", (_req, res) => res.json({ ok: true, configured: Boolean(process.env.FAL_KEY) }));

app.get("/api/agent-probe", async (req, res) => {
  const started = Date.now();
  try {
    const { createFalClient } = await import("@fal-ai/client");
    const key = process.env.FAL_KEY;
    if (!key) return res.json({ ok: false, error: "FAL_KEY missing" });
    const agent = createFalClient({ credentials: key }).agent;
    if (req.query.generate !== "1") {
      const models = await Promise.race([
        agent.models.listAgentModels(),
        new Promise((_, reject) => setTimeout(() => reject(new Error("probe timed out")), 20000)),
      ]) as { data?: Array<{ id?: string; name?: string }>; models?: Array<{ id?: string; name?: string }> };
      const list = models?.data || models?.models || (Array.isArray(models) ? models : []);
      return res.json({ ok: true, count: Array.isArray(list) ? list.length : null, ids: Array.isArray(list) ? list.slice(0, 20).map((item) => item.id || item.name) : Object.keys(models || {}) });
    }
    const model = String(req.query.model || "fal-ai/flux/schnell");
    const prompt = String(req.query.prompt || "A minimal studio test image of a single ripe orange on a matte grey table, soft daylight.");
    const reference = typeof req.query.ref === "string" && req.query.ref ? req.query.ref : undefined;
    const input: AgentRequest["input"] = reference
      ? [{ role: "user", content: [{ type: "input_text", text: prompt }, { type: "input_image", image_url: reference }] }]
      : prompt;
    let snapshots = 0;
    let last: Awaited<ReturnType<typeof agent.run>> | undefined;
    for await (const snapshot of agent.stream({
      input,
      fal: {
        generation_settings_overrides: {
          preferredModels: { "text-to-image": model },
          preferences: { aspect_ratio: "1:1" },
          reviewBeforeGenerating: false,
        },
      },
    }, { timeoutMs: 240000, pollIntervalMs: 2000 })) {
      snapshots++;
      last = snapshot;
      console.log("agent snapshot", snapshots, snapshot.status, snapshot.fal.phase, "artifacts", snapshot.artifacts.length, "text", snapshot.output_text.slice(0, 80));
    }
    if (!last) return res.json({ ok: false, error: "no snapshots" });
    res.json({
      ok: last.status === "completed",
      elapsedMs: Date.now() - started, snapshots, id: last.id, status: last.status, error: last.error,
      output_text: last.output_text.slice(0, 1500),
      pending_inputs: last.pending_inputs,
      operations: last.output.filter((item) => item.type === "fal.operation").map((item) => ({ kind: item.kind, status: item.status, name: item.name, artifact_ids: item.artifact_ids, progress: item.progress })),
      artifacts: last.artifacts.map((item) => ({ id: item.id, kind: item.kind, media_type: item.media_type, produced_by: item.produced_by, files: item.files?.map((file) => ({ role: file.role, url: file.url, mime: file.mime_type })) })),
    });
  } catch (error) {
    const err = error as { status?: number; message?: string; constructor?: { name?: string }; response?: unknown };
    res.json({ ok: false, elapsedMs: Date.now() - started, errorType: err?.constructor?.name, status: err?.status, error: err?.message, response: typeof err?.response === "string" ? err.response.slice(0, 1500) : undefined });
  }
});

app.get("/api/conversations", async (_req, res) => {
  const rows = await db.conversations.all();
  res.json(rows.map((row) => ({ id: row.id, title: row.title, createdAt: row.created_at, updatedAt: row.updated_at, messages: JSON.parse(row.messages), projectId: row.project_id, pinned: Boolean(row.pinned), archived: Boolean(row.archived), agentConversationId: row.agent_conversation_id })));
});

app.put("/api/conversations/:id", async (req, res) => {
  const body = z.object({ title: z.string(), messages: z.array(z.unknown()), projectId: z.string().optional(), pinned: z.boolean().optional(), archived: z.boolean().optional(), agentConversationId: z.string().optional(), createdAt: z.string().optional(), updatedAt: z.string().optional() }).parse(req.body);
  const now = new Date().toISOString();
  await db.conversations.upsert({ id: req.params.id, title: body.title, created_at: body.createdAt || now, updated_at: body.updatedAt || now, messages: JSON.stringify(body.messages), project_id: body.projectId, pinned: body.pinned ? 1 : 0, archived: body.archived ? 1 : 0, agent_conversation_id: body.agentConversationId });
  res.json({ ok: true });
});

app.delete("/api/conversations/:id", async (req, res) => {
  await db.conversations.remove(req.params.id);
  if (req.query.deleteAssets === "true") await db.assets.removeForConversation(req.params.id);
  res.status(204).end();
});

app.get("/api/assets", async (_req, res) => res.json(await db.assets.all()));

app.delete("/api/assets", async (_req, res) => {
  await db.assets.removeAll();
  const conversations = await db.conversations.all();
  for (const conversation of conversations) {
    const messages = JSON.parse(conversation.messages) as Array<Record<string, unknown>>;
    const cleared = messages.map((message) => ({ ...message, media: undefined }));
    await db.conversations.upsert({ ...conversation, messages: JSON.stringify(cleared), updated_at: new Date().toISOString() });
  }
  res.json({ ok: true });
});

app.get("/api/download", async (req, res) => {
  try {
    const rawUrl = String(req.query.url || "");
    const url = new URL(rawUrl);
    if (!["fal.media", "v3b.fal.media"].includes(url.hostname)) return res.status(400).send("Unsupported media host");
    const response = await fetch(url);
    if (!response.ok || !response.body) return res.status(502).send("Media download failed");
    res.setHeader("Content-Type", response.headers.get("content-type") || "image/png");
    res.setHeader("Content-Disposition", `attachment; filename="canvas-image.${url.pathname.endsWith(".jpg") || url.pathname.endsWith(".jpeg") ? "jpg" : "png"}"`);
    res.status(response.status);
    const reader = response.body.getReader();
    res.on("close", () => reader.cancel().catch(() => undefined));
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      res.write(value);
    }
    res.end();
  } catch {
    res.status(400).send("Invalid media URL");
  }
});

app.post("/api/assets/:id/favorite", async (req, res) => {
  const asset = (await db.assets.all()).find((item) => item.id === req.params.id);
  if (!asset) return res.status(404).json({ error: "Asset not found" });
  await db.assets.toggleFavorite(req.params.id);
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
    let agentConversationId = body.agentConversationId;
    const result = await generateWithAgent(body.prompt, body.options, body.agentConversationId,
      (status, detail) => send(res, { type: "progress", status, detail }),
      (id) => {
        agentConversationId = id;
        send(res, { type: "conversation", id });
      });
    const assets = await Promise.all(result.urls.map(async (url, index) => {
      const asset = { id: `${Date.now()}-${index}`, kind: "image" as const, url, model: body.options.model, prompt: body.prompt, createdAt: new Date().toISOString(), favorite: false, conversationId: body.conversationId };
      await db.assets.add({ id: asset.id, kind: asset.kind, url: asset.url, model: asset.model, prompt: asset.prompt, created_at: asset.createdAt, favorite: 0, conversation_id: asset.conversationId });
      return asset;
    }));
    if (agentConversationId) send(res, { type: "conversation", id: agentConversationId });
    assets.forEach((asset) => send(res, { type: "media", asset }));
    send(res, { type: "done" });
  } catch (error) {
    const message = error instanceof z.ZodError ? "Please check your prompt and generation settings." : error instanceof Error ? error.message : "Generation failed.";
    send(res, { type: "error", code: "GENERATION_FAILED", message });
  } finally {
    res.end();
  }
});

const clientPath = path.join(process.cwd(), "dist");
if (!process.env.VERCEL && process.env.NODE_ENV === "production") {
  app.use(express.static(clientPath));
  app.use((_req, res) => res.sendFile(path.join(clientPath, "index.html")));
}
if (!process.env.VERCEL) app.listen(port, () => console.log(`Canvas server running on http://localhost:${port}`));
export default app;
