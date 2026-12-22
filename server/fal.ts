import { createFalClient, fal } from "@fal-ai/client";
import type { AgentRequest } from "@fal-ai/client";
import type { GenerationOptions } from "../src/types.js";

type Output = {
  images?: Array<{ url?: string; width?: number; height?: number } | string>;
  data?: { images?: Array<{ url?: string } | string> };
};

function imageSize(aspectRatio: string) {
  const sizes: Record<string, string> = {
    "1:1": "square_hd",
    "16:9": "landscape_16_9",
    "9:16": "portrait_16_9",
    "4:3": "landscape_4_3",
    "3:4": "portrait_4_3",
  };
  return sizes[aspectRatio] || "square_hd";
}

async function resolveReference(referenceUrl?: string) {
  if (!referenceUrl || !referenceUrl.startsWith("data:")) return referenceUrl;
  const match = referenceUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) throw new Error("The reference file format is invalid.");
  const file = new File([Buffer.from(match[2], "base64")], "canvas-reference", { type: match[1] });
  return fal.storage.upload(file);
}

async function inputFor(options: GenerationOptions, prompt: string) {
  const input: Record<string, unknown> = { prompt, num_images: 1 };
  const reference = await resolveReference(options.referenceUrl);
  const isEditModel = options.model.endsWith("/edit");

  if (isEditModel && !reference) {
    throw new Error("Choose an image reference before using an editing model.");
  }
  if (isEditModel) {
    input.image_urls = [reference];
  }
  if (options.model.startsWith("google/nano-banana-2.1")) {
    input.aspect_ratio = options.aspectRatio;
    input.output_format = "png";
    input.resolution = "1K";
  } else {
    input.image_size = imageSize(options.aspectRatio);
    input.output_format = "png";
    if (options.model.startsWith("openai/gpt-image-2")) input.quality = options.quality === "draft" ? "low" : options.quality === "premium" ? "high" : "medium";
  }
  return input;
}

export const APPROVED_IMAGE_MODELS = [
  "fal-ai/flux/schnell",
  "fal-ai/flux/dev",
  "google/nano-banana-2.1",
  "openai/gpt-image-2",
  "google/nano-banana-2.1/edit",
  "openai/gpt-image-2/edit",
] as const;

export type AgentGenerationResult = {
  urls: string[];
  conversationId: string;
  text?: string;
};

/**
 * The primary production path. The fal Agent SDK coordinates the task,
 * streams snapshots, and returns generated media artifacts.
 */
export async function generateWithAgent(
  prompt: string,
  options: GenerationOptions,
  conversationId: string | undefined,
  onProgress: (status: string, detail?: string) => void,
  onConversation: (id: string) => void,
) {
  if (!process.env.FAL_KEY) throw new Error("FAL_KEY is not configured.");
  if (!APPROVED_IMAGE_MODELS.includes(options.model as typeof APPROVED_IMAGE_MODELS[number])) {
    throw new Error("That model is not available in image-only Version 1.");
  }
  const agent = createFalClient({ credentials: process.env.FAL_KEY }).agent;
  const reference = await resolveReference(options.referenceUrl);
  const input: AgentRequest["input"] = reference
    ? [{ role: "user", content: [
      { type: "input_text", text: `${prompt}\nThe user selected the approved image editing model: ${options.model}. Use that model when it supports this image-editing task.` },
      { type: "input_image", image_url: reference as string },
    ] }]
    : prompt;
  const isEdit = options.model.endsWith("/edit");

  let latest: Awaited<ReturnType<typeof agent.run>> | undefined;
  for await (const snapshot of agent.stream({
    ...(conversationId ? { conversation: conversationId } : {}),
    input,
    fal: {
      generation_settings_overrides: {
        // fal Agent classifies an input-image turn as an editing task. The
        // /edit endpoints are not valid text-to-image pins, so let Agent
        // select the compatible endpoint while preserving the user's choice
        // in the instruction above.
        ...(isEdit ? {} : { preferredModels: { "text-to-image": options.model } }),
        preferences: { aspect_ratio: options.aspectRatio as "1:1" | "16:9" | "9:16" | "4:3" | "3:4" },
        reviewBeforeGenerating: false,
      },
    },
  }, { timeoutMs: 240000, pollIntervalMs: 2000 })) {
    latest = snapshot;
    if (snapshot.fal.conversation_id) onConversation(snapshot.fal.conversation_id);
    const operation = snapshot.output.find((item) => item.type === "fal.operation");
    const status = snapshot.status === "completed" ? "Complete"
      : snapshot.status === "failed" ? "Failed"
      : snapshot.fal.phase === "queued" ? "Queued"
      : "Rendering";
    const detail = operation?.type === "fal.operation"
      ? operation.progress?.message || operation.name || "The agent is creating your result."
      : snapshot.output_text || "The agent is coordinating your image generation.";
    onProgress(status, detail);
  }
  if (!latest) throw new Error("The Agent SDK returned no response.");
  if (latest.error) throw new Error(latest.error.message);
  const urls = latest.artifacts
    .filter((artifact) => artifact.media_type === "image")
    .flatMap((artifact) => artifact.files || [])
    .map((file) => file.url)
    .filter(Boolean);
  if (!urls.length) throw new Error("The agent completed without returning an image.");
  return { urls, conversationId: latest.fal.conversation_id, text: latest.output_text } satisfies AgentGenerationResult;
}

export async function generateWithFal(
  prompt: string,
  options: GenerationOptions,
  onProgress: (status: string, detail?: string) => void,
) {
  if (!process.env.FAL_KEY) {
    throw new Error("FAL_KEY is not configured. Add it to your .env file and restart the server.");
  }
  fal.config({ credentials: process.env.FAL_KEY });
  onProgress("Queued", "Your creative task is in the fal queue.");
  const result = await fal.subscribe(options.model, {
    input: await inputFor(options, prompt),
    logs: false,
    onQueueUpdate(update) {
      if (update.status === "IN_QUEUE") {
        const queueUpdate = update as typeof update & { position?: number };
        onProgress("Queued", queueUpdate.position ? `Position ${queueUpdate.position}` : "Waiting for a worker");
      }
      if (update.status === "IN_PROGRESS") onProgress("Rendering", "The agent is creating your result.");
    },
  }) as Output;
  const imageResults = result.images || result.data?.images || [];
  const urls = imageResults.map((item) => typeof item === "string" ? item : item.url).filter((url): url is string => Boolean(url));
  if (!urls.length) throw new Error(`The model completed without returning media. Response fields: ${Object.keys(result).join(", ") || "none"}`);
  return urls.map((url) => ({ url: url as string, kind: options.kind }));
}
