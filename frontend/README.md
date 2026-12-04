# SocialPredict Frontend

The SocialPredict web app: React 19 and TypeScript, built with Vite.

## Running it

### With the full stack (recommended)

Follow [README/LOCAL_SETUP.md](../README/LOCAL_SETUP.md): `./SocialPredict install` (choose Development), then `./SocialPredict up`. The frontend runs the Vite dev server with hot reload at `http://localhost:5173` (`FRONTEND_PORT` in `.env`), with `frontend/` mounted into the container.

Dependencies live in the `socialpredict_dev_node_modules` Docker volume, not in `frontend/node_modules`. When `package-lock.json` no longer matches that volume (after a pull or a dependency update), the container runs `npm ci` as it starts, so `docker restart socialpredict-frontend-container` picks up new packages without an image rebuild.

To run frontend commands, use the container:

```bash
docker exec -it socialpredict-frontend-container sh
npm test
npm run typecheck
```

### Frontend only, in Docker

Build the dev image from the repository root (the Dockerfiles are in `docker/frontend/`):

```bash
docker build -t socialpredict-dev-frontend -f docker/frontend/Dockerfile.dev .
docker run --rm -p 5173:5173 -e BACKEND_PORT=8080 \
  -v "$PWD/frontend:/app" -v socialpredict_frontend_node_modules:/app/node_modules \
  socialpredict-dev-frontend
```

The app is at `http://localhost:5173`. It calls the API at `http://localhost:8080`, so pages that need data fail without a backend running.

### Without Docker

You need Node `^22.22.2`, `^24.15.0` or `>=26` (see `engines` in `package.json`).

```bash
cd frontend
npm ci
printf 'window.__ENV__ = { DOMAIN_URL: "http://localhost:5173", API_URL: "http://localhost:8080" };\n' > public/env-config.js
npm start
```

`public/env-config.js` is git-ignored; in Docker it is generated at container start from `env-config.js.template`. It sets `window.__ENV__.API_URL`, the base URL of every API call.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Vite dev server on port 5173, listening on all interfaces |
| `npm run build` | Production build into `build/` |
| `npm run build:report` | Build, then print the asset size table (CI runs this) |
| `npm run serve` | Serve `build/` with `vite preview` |
| `npm test` | Vitest, once |
| `npm run typecheck` | `tsc --noEmit` (strict, no emit) |

## Production image

`docker/frontend/Dockerfile` builds the app and serves `build/` with nginx on port 80. At container start, `docker/frontend/entrypoint.sh` writes `env-config.js` from the template and the `DOMAIN_URL`/`API_URL` environment variables, so one image works for any domain. nginx serves `index.html` and `env-config.js` with `no-store`, and the hashed files in `/assets/` with a one-year immutable cache.

## Tech stack

- React 19, TypeScript (strict, `verbatimModuleSyntax`)
- Vite 8
- React Router 7 (declarative mode)
- TanStack Query 5 for server data
- Tailwind CSS 3.4 with a token layer for the dark and light themes
- Recharts 3 for charts
- Vitest and Testing Library

## Code layout

- `src/api/`: HTTP client, query keys, shared queries, backend response types (`types.ts`)
- `src/pages/`: one folder per route
- `src/components/`: shared UI, grouped by feature (`markets/`, `marketDetails/`, `layouts/`, `shell/`, `ui/`)
- `src/hooks/`, `src/utils/`: shared hooks and helpers
- `src/styles/tokens.css`: design tokens; [DESIGN.md](./DESIGN.md) describes the design system, and the `/style` route renders it

## Layout and responsiveness

Phones get a bottom tab bar and an account menu; larger screens get a top navigation bar with search (press `/` to focus it). Dark is the default theme, and a light theme is available from the account menu.
