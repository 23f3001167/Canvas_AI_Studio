# Canvas — GoStudio.ai Creative Agent

Canvas is a focused, image-only creative agent: describe a visual direction in a chat, watch the agent stream progress, and receive a generated or edited image in the thread.

## Submission links

- **Repository:** https://github.com/23f3001167/Canvas_AI_Studio
- **Vercel deployment:** https://canvas-ai-studio-wine.vercel.app
- **Demo video:** Optional for this assignment; not included. The end-to-end flow is available in the live app.
- **Write-up:** [`docs/write-up.pdf`](docs/write-up.pdf)

> Set `FAL_KEY` in Vercel's Production environment and redeploy to enable generation.

## Version 1 — shipped

- Agent-style chat with streamed thinking, progress, completion, retry, and error states.
- Image generation and editing through the server-side fal adapter.
- Only the six authorized models:
  - `fal-ai/flux/schnell`
  - `fal-ai/flux/dev`
  - `google/nano-banana-2.1`
  - `openai/gpt-image-2`
  - `google/nano-banana-2.1/edit`
  - `openai/gpt-image-2/edit`
- Image upload and remote image URL references.
- Model, aspect-ratio, and quality controls.
- Conversation history with search, pin, archive, rename, delete, sharing, and project organization.
- Gallery with favorites, filtering, search, downloads, and full-size previews.
- Saved creative skills and approval before image-edit jobs spend fal credits.
- Local reviewer login/signup for the assignment.

The supplied fal credential does not include video models, so Version 1 intentionally ships image-only. Audio and 3D are reserved for a later provider-enabled version.

## Version 2 — prioritized next

1. Production authentication and per-user cloud history.
2. Durable object storage for uploads and generated outputs.
3. Background jobs, notifications, usage limits, and provider failover.
4. Team workspaces and collaboration.
5. Video, audio, 3D, and advanced editing workflows when provider access is available.

## Reviewer access

```text
Email: demo@gostudio.ai
Password: CanvasDemo2026!
```

The login is local to the app and is intended for review. Production authentication is a Version 2 feature.

## Run locally

Requirements: Node.js 20+ and a fal key.

```bash
npm install
copy .env.example .env
```

Add the secret to `.env`:

```env
FAL_KEY=your_server_side_key
```

Start the client and API together:

```bash
npm run dev
```

Open http://localhost:5173.

Production build:

```bash
npm run check
npm run build
npm start
```

## Deploy on Vercel

Import the GitHub repository using the Vite preset. [`vercel.json`](vercel.json)
builds the client and routes `/api/*` to the Express function. Connect a private
Vercel Blob store with its read-write token for conversation and asset records.
Add `FAL_KEY` under Settings → Environment Variables, select Production, and
deploy `main`. Check `/api/health` for `configured: true`.

The key stays server-side. Do not add `.env` or a real key to GitHub.

## Stack

TypeScript, React, Vite, Express, `@fal-ai/client`, Zod, and local browser/server persistence.
