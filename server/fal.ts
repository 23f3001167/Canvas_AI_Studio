import { fal } from "@fal-ai/client";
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
