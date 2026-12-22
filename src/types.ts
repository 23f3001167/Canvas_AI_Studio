export type MediaKind = "image";
export type MessageRole = "user" | "assistant" | "system";
export type RunStatus = "idle" | "thinking" | "generating" | "complete" | "error" | "approval";

export type Attachment = {
  id: string;
  name: string;
  type: string;
  url: string;
  size?: number;
};

export type MediaAsset = {
  id: string;
  kind: MediaKind;
  url: string;
  thumbnail?: string;
  model: string;
  prompt: string;
  createdAt: string;
  favorite?: boolean;
  conversationId?: string;
};

export type ChatMessage = {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  attachments?: Attachment[];
  media?: MediaAsset[];
  status?: RunStatus;
  error?: string;
  approvalPrompt?: string;
};

export type Conversation = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  pinned?: boolean;
  archived?: boolean;
  projectId?: string;
  agentConversationId?: string;
};

export type Project = { id: string; name: string; createdAt: string };

export type GenerationOptions = {
  kind: MediaKind;
  model: string;
  aspectRatio: string;
  quality: string;
  referenceUrl?: string;
};

export type Skill = {
  id: string;
  name: string;
  description: string;
  icon: string;
  prompt: string;
  kind: MediaKind;
  model: string;
  color: string;
};

export type AgentEvent =
  | { type: "message"; text: string }
  | { type: "progress"; status: string; detail?: string }
  | { type: "media"; asset: MediaAsset }
  | { type: "conversation"; id: string }
  | { type: "error"; code: string; message: string }
  | { type: "done" };
