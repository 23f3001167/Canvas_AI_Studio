# Canvas — Product Write-up

## Version 1

Canvas is a working full-stack, image-only AI creative studio. A user signs in, describes a creative request, and receives an image generated or edited through fal. The thread shows assistant replies, queue/rendering progress, completion, errors, and retry actions.

The shipped experience includes the six approved fal models, image reference upload and URL input, model and aspect controls, downloadable image cards, conversation history, a gallery, favorites, saved skills, local reviewer authentication, and an approval form before an edit job consumes fal credits. Audio and 3D entry points are visible but disabled because the supplied key is authorized only for the six image endpoints.

## Version 2

1. Production authentication and cloud history — users can return to projects on any device.
2. Durable object storage — references and outputs survive temporary provider URLs.
3. Audio and 3D integrations — users can create richer media from the same studio.
4. Background jobs and notifications — long generations continue without an open browser.
5. Team workspaces and sharing — creative teams can collaborate and review work.
6. Usage limits, billing, and provider failover — the service can operate safely at scale.

## Reviewer login

```text
Email: demo@gostudio.ai
Password: CanvasDemo2026!
```
