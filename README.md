# Canvas — GoStudio.ai Creative Agent

Canvas is an image-first conversational creative workspace. A user describes a visual direction in natural language, watches the fal Agent work through streamed progress, and receives a generated or edited image in the same conversation.

Built for the **GoStudio.ai Product Engineering Internship assignment** using the fal Agent SDK alpha.

## 1. Product Summary

Canvas reduces the gap between a creative idea and a finished visual. Instead of forcing users to understand prompt engineering, provider APIs, or model-specific request formats, it provides one focused workspace for:

- Describing a creative goal in chat
- Selecting an approved image model and visual controls
- Watching streamed Agent progress
- Adding an image reference by upload or URL
- Approving image edits before credits are spent
- Reopening, organizing, favoriting, downloading, and reviewing prior work

## 2. Problem Statement

Traditional AI image tools often separate prompting, model selection, execution status, generated assets, and history. This creates several user problems:

- Translating an idea into an effective prompt
- Understanding what the system is doing while a request runs
- Refining an image without losing the original context
- Finding previous generations again
- Controlling when an edit is allowed to consume credits

Canvas addresses these problems through a guided, conversational workflow with visible progress and clear user control.

## 3. Solution and User Workflow

1. The user signs in and opens the Studio workspace.
2. They describe an image in the chat composer.
3. They choose an approved model, aspect ratio, and quality setting.
4. The server validates the request and keeps `FAL_KEY` private.
5. The fal Agent SDK streams Agent snapshots and execution progress.
6. The completed image artifact appears in the conversation.
7. The image is saved to Gallery and cloud-backed asset storage.
8. The user can open, download, favorite, or use the image as a reference for an edit.
9. Edit requests show an approval card before generation starts.

## 4. Version 1 — Shipped Scope

Version 1 intentionally focuses on a complete, reliable image workflow because the supplied fal credential does not include video models.

- Conversational image generation
- Conversational image editing with image references
- Streamed Agent progress, queue, rendering, completion, and error states
- Retry handling for failed generations
- Six-model allowlist enforced on the server
- Image upload and remote image URL references
- Model, aspect-ratio, and quality controls
- Edit approval before fal credits are spent
- Conversation history with search, reopen, new conversation, rename, pin, archive, delete, and share links
- Project organization
- Saved creative skills for brand, product, concept, and portrait directions
- Gallery with search, favorites, full-screen viewer, download, and clear-all actions
- Local reviewer login/signup flow
- Light/dark appearance controls

### Approved Models

**Text-to-image**

- `fal-ai/flux/schnell`
- `fal-ai/flux/dev`
- `google/nano-banana-2.1`
- `openai/gpt-image-2`

**Image editing**

- `google/nano-banana-2.1/edit`
- `openai/gpt-image-2/edit`

## 5. Version 2 — Prioritized Next

- Production authentication and per-user cloud history
- Durable upload and generated-output storage with lifecycle management
- Background jobs, notifications, retries, and usage limits
- Team workspaces, shared projects, and collaboration
- Video, audio, 3D, and advanced editing when provider access is enabled
- More detailed cost analytics and generation history

These features were deferred so Version 1 could deliver a working, provider-compatible image loop within the assignment scope.

## 6. Technology and Architecture

| Technology | Purpose |
| --- | --- |
| React + TypeScript | Interactive creative workspace and typed UI state |
| Vite | Client development and production bundling |
| Express | Server API boundary and SSE generation route |
| fal Agent SDK alpha | Agent execution, streamed snapshots, and media artifacts |
| Zod | Server-side request validation and model allowlisting |
| Vercel Blob | Private production persistence for conversations and assets |
| Local JSON store | Local development fallback persistence |
| Vercel | Hosting, API routing, and production deployment |

The browser communicates with the Express API. The API validates requests, creates the configured fal Agent client on the server, streams progress to the browser, extracts image artifacts, and stores conversation and asset records. The fal credential is never placed in client code.

## 7. fal Agent SDK Integration

Canvas uses `@fal-ai/client@1.11.0-alpha.4` and the server-side Agent client:

```ts
const agent = createFalClient({ credentials: process.env.FAL_KEY }).agent;
```

The main generation path uses `agent.stream()` to receive complete response snapshots. Canvas maps those snapshots to UI events for:

- Agent message text
- Queued and rendering states
- Operation progress
- Agent conversation identifiers
- Completed image artifacts
- Execution failures

Generation models are pinned to the approved allowlist. For image-edit requests, the reference image is passed to the Agent as an image input and the selected approved edit model is included in the Agent instruction. This avoids incorrectly treating an edit endpoint as a text-to-image task.

## 8. Persistence, Security, and Resource Protection

- `FAL_KEY` remains server-side.
- `.env` and real credentials are ignored and are not tracked.
- Zod rejects unsupported models and non-image references.
- Production conversations and assets use private Vercel Blob storage.
- Local development uses a JSON persistence fallback.
- Favorite updates are persisted through the API.
- Conversation hydration restores cloud conversations and assets on startup.
- Asset downloads are proxied through a server endpoint restricted to fal media hosts.
- Gallery clearing removes both stored assets and conversation media references.
- Reviewer authentication is local to the assignment demo; production authentication is a Version 2 item.

## 9. Interface and Product Details

The interface is organized as a compact creative workspace:

- ChatGPT-style sidebar navigation
- Studio, Gallery, and Skills views
- Conversation menus for rename, pin, archive, delete, share, and projects
- Composer controls for model, aspect ratio, quality, references, and skills
- Live progress cards during Agent execution
- Approval cards for image edits
- Full-screen in-app image viewer with Escape-to-close
- Server-backed image download instead of opening raw media tabs
- Searchable Gallery with favorite filtering
- Light/dark appearance preference stored locally

## 10. Project Structure

```text
creative-agent/
├── api/
│   └── index.ts                 # Vercel API entry point
├── server/
│   ├── index.ts                 # Express routes and SSE generation API
│   ├── fal.ts                   # fal Agent SDK and image artifact adapter
│   ├── db.ts                    # Local JSON persistence
│   └── blob-db.ts               # Private Vercel Blob persistence
├── src/
│   ├── App.tsx                  # Main workspace and application state
│   ├── types.ts                 # Shared TypeScript types
│   ├── lib/
│   │   ├── catalog.ts           # Approved models and saved skills
│   │   └── storage.ts           # Browser persistence helpers
│   └── components/              # Auth, composer, sidebar, Gallery, cards, viewer
├── public/                      # Static assets
├── docs/write-up.pdf            # One-page assignment write-up
├── .env.example                 # Environment variable template
├── vercel.json                  # Vercel build and API routing
├── package.json
└── README.md
```

## 11. Getting Started Locally

### Requirements

- Node.js 22.22+
- npm
- A fal key with the Agent permission preset for live generation

### Install and configure

```bash
npm install
copy .env.example .env
```

Set the server-side key in `.env`:

```env
FAL_KEY=your_server_side_key
PORT=8787
DATABASE_PATH=./data/canvas.json
```

Never commit `.env` or a real key.

### Run the application

```bash
npm run dev
```

Open `http://localhost:5173`.

### Validate and build

```bash
npm run check
npm run build
npm start
```

The local server uses JSON persistence. Production automatically selects the private Vercel Blob adapter when `VERCEL` is set.

## 12. API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Reports API and fal-key configuration status |
| `GET` | `/api/agent-probe` | Verifies server-side Agent access and available Agent models |
| `GET` | `/api/conversations` | Lists persisted conversations |
| `PUT` | `/api/conversations/:id` | Creates or updates a conversation |
| `DELETE` | `/api/conversations/:id` | Deletes a conversation and optionally its assets |
| `GET` | `/api/assets` | Lists persisted generated images |
| `DELETE` | `/api/assets` | Clears Gallery assets and conversation media references |
| `POST` | `/api/assets/:id/favorite` | Toggles an image favorite state |
| `GET` | `/api/download?url=...` | Securely downloads an approved fal media URL |
| `POST` | `/api/generate` | Streams Agent progress and image artifacts through SSE |

## 13. Testing and Verification

The project was validated with:

- `npm run check`
- `npm run build`
- Production health verification
- Production Agent access verification
- Conversation create/read/delete verification
- Asset listing and Gallery clearing verification
- Server download proxy verification
- Invalid model rejection without fal usage
- Invalid video-reference rejection without fal usage
- Real image generation through `agent.stream()`
- Real image editing with `google/nano-banana-2.1/edit`
- Image reference handling
- Streamed progress and artifact extraction
- In-app full-screen image viewer and download flow

The final live application is intentionally image-only because the supplied provider access does not include video models.

## 14. Links and Reviewer Access

- **Repository:** https://github.com/23f3001167/Canvas_AI_Studio
- **Live app:** https://canvas-ai-studio-wine.vercel.app
- **Demo video:** https://youtu.be/4TiW6799JOU
- **Write-up:** [`docs/write-up.pdf`](docs/write-up.pdf)

Reviewer login:

```text
Email: demo@gostudio.ai
Password: CanvasDemo2026!
```

The login is local to the assignment demo. Production authentication is planned for Version 2.
