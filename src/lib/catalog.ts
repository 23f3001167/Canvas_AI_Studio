import type { Skill } from "../types";

export const IMAGE_MODELS = [
  { id: "fal-ai/flux/schnell", name: "Flux Schnell", detail: "Fast drafts" },
  { id: "fal-ai/flux/dev", name: "Flux Dev", detail: "Detailed images" },
  { id: "google/nano-banana-2.1", name: "Nano Banana 2.1", detail: "Fast creative images" },
  { id: "openai/gpt-image-2", name: "GPT Image 2", detail: "High-quality generation" },
  { id: "google/nano-banana-2.1/edit", name: "Nano Banana Edit", detail: "Image editing" },
  { id: "openai/gpt-image-2/edit", name: "GPT Image Edit", detail: "Precise image editing" },
];

export const SKILLS: Skill[] = [
  { id: "brand", name: "Brand campaign", description: "Polished social launch creative", icon: "✦", prompt: "Create a polished brand campaign visual with a clear focal point, premium art direction, and space for copy.", kind: "image", model: "fal-ai/flux/dev", color: "violet" },
  { id: "product", name: "Product studio", description: "Editorial product photography", icon: "◈", prompt: "Create high-end editorial product photography with studio lighting, realistic materials, and a clean art-directed background.", kind: "image", model: "openai/gpt-image-2", color: "amber" },
  { id: "storyboard", name: "Concept board", description: "Explore a visual direction", icon: "▦", prompt: "Create a cinematic concept-board frame with clear art direction, atmospheric lighting, and a strong visual story.", kind: "image", model: "google/nano-banana-2.1", color: "cyan" },
  { id: "portrait", name: "Portrait direction", description: "Expressive character portrait", icon: "◎", prompt: "Create an expressive, emotionally nuanced portrait with natural skin texture, intentional composition, and cinematic light.", kind: "image", model: "fal-ai/flux/dev", color: "rose" },
];
