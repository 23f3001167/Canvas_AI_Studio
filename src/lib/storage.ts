import type { Conversation, MediaAsset, Project } from "../types";

const CONVERSATIONS_KEY = "canvas-conversations-v1";
const ASSETS_KEY = "canvas-assets-v1";
const PROJECTS_KEY = "canvas-projects-v1";

export function loadConversations(): Conversation[] {
  try {
    return JSON.parse(localStorage.getItem(CONVERSATIONS_KEY) || "[]") as Conversation[];
  } catch {
    return [];
  }
}

export function saveConversations(items: Conversation[]) {
  localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(items.slice(0, 50)));
}

export function loadAssets(): MediaAsset[] {
  try {
    return JSON.parse(localStorage.getItem(ASSETS_KEY) || "[]") as MediaAsset[];
  } catch {
    return [];
  }
}

export function saveAssets(items: MediaAsset[]) {
  localStorage.setItem(ASSETS_KEY, JSON.stringify(items.slice(0, 200)));
}

export function loadProjects(): Project[] {
  try {
    return JSON.parse(localStorage.getItem(PROJECTS_KEY) || "[]") as Project[];
  } catch {
    return [];
  }
}

export function saveProjects(items: Project[]) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(items));
}

export function id(prefix = "id") {
  return `${prefix}_${crypto.randomUUID()}`;
}
