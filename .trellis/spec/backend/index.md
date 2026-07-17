# Server Boundary

Pinyin Trails is a client-only Vite application deployed to Cloudflare Pages. The product contract in `START_PROMPT.md` excludes accounts, APIs, leaderboards, payments, and cross-device sync from the first playable release.

## Rules

- Do not add a Node server, Cloudflare Worker, Pages Function, D1 database, or server-only dependency unless a later task explicitly changes the product boundary.
- Keep runtime data in a versioned browser `localStorage` document. Treat stored JSON as untrusted input and pass it through `normalizeProgress` before use.
- Keep deployment static: `npm run build` must emit `dist/`, and `wrangler.toml` must declare `pages_build_output_dir = "dist"`.
- Do not put secrets or required environment variables in the static bundle.
- A deployment task must verify the production build locally before any remote publish command is considered.

## Pre-Development Checklist

For hosting, persistence, or platform work, read:

- `../frontend/state-management.md`
- `../frontend/assets-and-cloudflare.md`
- `../frontend/quality-guidelines.md`

## Quality Check

- `npm test`
- `npm run lint`
- `npm run build`
- Confirm the built app has no runtime dependency on a server endpoint.
