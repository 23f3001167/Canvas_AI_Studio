# GoStudio.ai Creative Agent

An AI creative agent web app where users describe an image or video they want, see the agent work in a chat thread, and receive generated media.

## Included product

This is a complete, runnable full-stack application rather than a static demo:

- Agent-like streaming chat with thinking, queue, rendering, completion, retry, and error states.
- fal image generation and editing through a server-only fal client adapter.
- The six GoStudio-approved image models only:
  - `fal-ai/flux/schnell`
  - `fal-ai/flux/dev`
  - `google/nano-banana-2.1`
  - `openai/gpt-image-2`
  - `google/nano-banana-2.1/edit`
  - `openai/gpt-image-2/edit`
- Model picker, aspect ratio, and image quality controls.
- Image upload and remote URL reference inputs.
- Saved creative skills for brand, product, portrait, and motion workflows.
- Local login/signup flow with demo credentials for reviewers.
- Agent approval form before image-edit jobs consume fal credits.
- Audio and 3D capability entry points reserved for provider access in a later iteration.
- Conversation history with local persistence and server JSON persistence.
- Gallery with search, media filters, favorites, downloads, and full-size opening.
- Responsive editorial studio UI with mobile navigation and light/dark appearance modes.

## Version 1 — completed and shipped

Version 1 is the working product a real user can open and use:

- A user types a natural-language request in the prompt box.
- The server sends the request to fal and streams agent-like progress states.
- The user receives a generated image or video in the conversation.
- Images render in usable result cards with download actions.
- Users can choose only the six approved image models, aspect ratio, and quality.
- Users can attach image references or paste a remote reference URL.
- Users can reopen local conversations, search the gallery, favorite results, and use saved creative skills.
- The product includes loading, queue, rendering, completion, retry, and error states.
- Reviewers can sign in with the local demo account shown on the login screen.

## Version 2 — next features, in priority order

| Priority | Feature | Why it matters to users |
|---|---|---|
| 1 | Authentication and per-user cloud history | Users can safely return to their projects from any device. |
| 2 | Durable object storage for uploads and outputs | References and generated media remain available after temporary provider URLs expire. |
| 3 | Approval forms and spend limits | Users can review expensive video jobs before fal credits are consumed. |
| 4 | Background workers and notifications | Long-running generations continue reliably without keeping the browser open. |
| 5 | Team workspaces and sharing | Designers, marketers, and reviewers can collaborate on the same creative work. |
| 6 | Usage analytics, quotas, billing, and provider failover | The product becomes predictable and safe to operate at scale. |
| 7 | Video, audio, 3D, inpainting, and multi-shot timelines | Users can complete more complex production workflows in one studio. |

### Demo login

```text
Email: demo@gostudio.ai
Password: CanvasDemo2026!
```

This assignment build uses local demo authentication. Production authentication is planned for Version 2.

The complete one-page submission write-up is available as [`docs/write-up.pdf`](docs/write-up.pdf) and [`docs/write-up.md`](docs/write-up.md). The fal key expires on 29 December 2026, so live testing should be completed before then; the submission deadline is 31 December 2026.

## Planned stack

- TypeScript
- React with Vite
- CSS with a warm editorial studio design system
- fal JavaScript client in a small server/API boundary
- Browser local storage plus a JSON server store for local/self-hosted deployment
- Any Node-compatible host

## Setup target

Required environment variables are documented in `.env.example`. The secret fal key is server-only.

```bash
npm install
copy .env.example .env
# Add your FAL_KEY to .env
npm run dev
```

Open `http://localhost:5173`.

See [`docs/implementation-plan.md`](docs/implementation-plan.md) for the complete plan.
