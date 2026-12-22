# Interactive Story Zine

An AI-powered, choose-your-own-ending comic generator that turns a short character prompt into a **9-panel talking story zine** with **3 replayable endings**, Indian regional language support, browser Read Aloud narration, private per-browser libraries, WhatsApp/link sharing, and printable PDF export.

> **Status:** Running in **Free Demo Mode** for portfolio showcasing — ready to swap in Razorpay checkout for paid full-issue unlocks.

- **Portfolio:** [my-portfolio-vishnupv.vercel.app](https://my-portfolio-vishnupv.vercel.app/)
- **Source Code:** [github.com/vishnupvstar1-create/story-zine](https://github.com/vishnupvstar1-create/story-zine)
- **API Health Check:** [story-zine.onrender.com/health](https://story-zine.onrender.com/health)
- **Frontend Hosting:** [https://story-zine.vercel.app/](https://story-zine.vercel.app/)

---

## Features

- **9-Panel Branching Story Graph** — Every generated issue follows a strict directed graph (`1` → `2a`/`2b` → `3` → `4a`/`4b` → `5a`/`5b`/`5c`) leading to Chaotic, Heroic, and Plot-Twist endings. Discovered endings are tracked per comic (`X/3 Endings`).
- **8 Languages (English + 7 Indian Languages)** — Generates comics in **English, Malayalam, Tamil, Kannada, Hindi, Telugu, Bengali, and Marathi**.
  - **Split Multilingual Prompt Pipeline:** Narrative fields (`zineTitle`, `title`, `caption`, `dialogue`, `choices[].label`, `endingTag`) are generated in the selected Indian script using everyday conversational phrasing, while JSON keys, node IDs, `characterBible`, and `imagePrompt` stay strictly in English so image generation stays accurate and free of garbled lettering.
  - **Indic Typography:** Google Noto Sans Indic fonts loaded via `next/font/google` for clean UI rendering and printable PDF output.
- **Server-Side Preview Gating & Background Generation** — Panel 1 generates synchronously as a free preview. Unlocking triggers batched background generation (`2` panels at a time) with live status polling (`GET /api/stories/:id/status`). Choice buttons stay disabled with loading spinners (`aria-busy`) until target panels are ready, and a retry action regenerates only missing panels if a run fails.
- **Schema-Validated AI Pipeline with Fallbacks** — Zod validates both user input (`CreateStoryInputSchema`) and the LLM story graph (`validateStoryGraph`) with an automatic 2-attempt JSON retry loop. Panel artwork uses **Cloudflare Workers AI (`flux-1-schnell`)**, supports optional **fal.ai** fallback, and renders styled SVG placeholder panels automatically on daily quota exhaustion (`429`) or 30-second timeouts.
- **Private Per-Browser Library (No Sign-Up Friction)** — Each browser generates a persistent UUID (`story-zine-owner-id` in `localStorage`) sent via the `X-Owner-Id` header. `/library` lists only that visitor's comics while keeping shared `/z/[slug]` links accessible to anyone.
- **One-Click Sharing** — Every card in `/library` includes **Copy Link** (Clipboard API with fallback prompt) and **WhatsApp** (`wa.me`) share buttons, alongside ending-screen sharing inside the reader.
- **Browser Read Aloud** — Uses the Web Speech API to match installed Indian-locale voices (`en-IN`, `ml-IN`, `ta-IN`, `kn-IN`, `hi-IN`, `te-IN`, `bn-IN`, `mr-IN`) with slightly slower pacing (`0.95`) for regional scripts.
- **Printable PDF Export** — Unlocked, completed zines expose a dedicated `/z/[slug]/print` view designed for browser `@media print` PDF export.
- **Quick-Fill Presets & Genres** — Includes one-click presets (*Office Chai Heist*, *Detective Cat*, *Goa Trip Roast*), five vibes (*Friend Roast*, *Goofy Heist*, *Kids Bedtime*, *Pet / Mystery Noir*, *Absurd Sci-Fi*), and four art styles (*90s Comic Zine*, *Watercolor Storybook*, *Pop Art Manga*, *Crayon Doodle*).

---

## Architecture & Engineering Highlights

```text
Next.js (Vercel)  ──[REST + X-Owner-Id]──▶  Express + TypeScript (Render)
                                                │
                        ┌───────────────────────┼───────────────────────┐
                        ▼                       ▼                       ▼
                 MongoDB Atlas               Groq AI         Cloudflare Workers AI
           (indexed metadata + panels)  (9-node JSON script)   (flux-1-schnell art)
                                                │                       │
                                        Zod + 2x retry       fal.ai / SVG fallback
```

- **Memory-Safe MongoDB Library Query:** Because each unlocked comic stores up to 9 base64 panel images, `GET /api/stories` uses a two-step indexed lookup (`{ ownerId: 1, createdAt: -1 }`): it sorts only `{ _id, createdAt }` first, then fetches metadata plus only Panel 1 via `$elemMatch` so large payloads stay out of MongoDB Atlas's 32 MB in-memory sort limit.
- **Slug Safety for Non-ASCII Names:** Hero names written in Malayalam, Tamil, Kannada, or Hindi fall back cleanly to a `"hero"` slug prefix paired with a random 3-byte hex suffix.
- **Environment-Driven CORS:** Supports comma-separated origins from `FRONTEND_URL`, normalises trailing slashes, permits `Content-Type`, `Authorization`, and `X-Owner-Id`, and logs blocked origins without crashing the server.
- **Server-Side Prompt Protection:** `GET /api/stories/:slug` strips `imagePrompt` from public responses and exposes only Panel 1 while `unlocked` is `false`.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`web/`)** | Next.js (App Router), React, TypeScript, Tailwind CSS v4, Lucide React, Google Noto Sans Indic fonts |
| **Backend (`api/`)** | Node.js, Express, TypeScript, Mongoose, Zod, `cors`, `dotenv` |
| **Database** | MongoDB Atlas |
| **AI & Media** | Groq SDK (default `openai/gpt-oss-20b`), Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`), optional fal.ai (`fal-ai/flux/schnell`) |
| **Deployment** | Vercel (Web), Render (API) |

---

## Project Structure

```text
story-zine/
├── api/
│   ├── src/
│   │   ├── schema.ts          # Zod schemas, supported languages & 9-node graph validation
│   │   ├── server.ts          # Express API, CORS, MongoDB schema/indexes & batch worker
│   │   └── storyGen.ts        # Groq script generator + Cloudflare Flux / fal.ai / SVG fallbacks
│   ├── package.json
│   └── tsconfig.json
└── web/
    ├── public/
    ├── src/
    │   ├── app/
    │   │   ├── create/page.tsx    # Comic builder with presets, language selector & wake-up notice
    │   │   ├── library/page.tsx   # Per-browser library with Copy Link & WhatsApp sharing
    │   │   ├── z/[slug]/          # Dynamic comic reader & /print PDF export route
    │   │   ├── globals.css
    │   │   ├── layout.tsx         # Noto Sans Indic font registration
    │   │   └── page.tsx
    │   ├── components/
    │   │   └── ComicReader.tsx    # Interactive reader, Read Aloud, polling & disabled choice states
    │   └── lib/
    │       └── ownerId.ts         # Browser UUID helper for X-Owner-Id isolation
    ├── package.json
    └── tsconfig.json
```

---

## API Endpoints

| Method & Route | Auth / Header | Description |
| :--- | :--- | :--- |
| `GET /health` | None | Service health check (`{ ok: true }`) |
| `POST /api/stories/preview` | `X-Owner-Id` (UUID) | Validates prompt, generates 9-node script + Panel 1 artwork, saves draft, returns `{ id, slug }` |
| `GET /api/stories` | `X-Owner-Id` (UUID) | Returns up to 50 saved zines (default `24`) owned by the caller with Panel 1 cover metadata |
| `GET /api/stories/:slug` | Public | Returns zine by slug for reading/sharing (`imagePrompt` stripped; Panel 1 only when locked) |
| `GET /api/stories/:id/status` | None | Returns `{ status, unlocked, nodesCompleted, totalNodes }` for polling |
| `POST /api/stories/:id/unlock-dev` | `X-Owner-Id` (UUID) | Owner-gated free demo unlock (returns `403` unless `ALLOW_DEV_UNLOCK=true`); queues remaining panels (`202`) |

---

## Environment Variables

### Backend (`api/.env`)

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>
FRONTEND_URL=http://localhost:3000

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b

CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
CLOUDFLARE_FLUX_STEPS=3

# Optional fallback image provider if Cloudflare credentials are omitted
FAL_KEY=

# Free demo mode toggle (set to false when switching to paid checkout)
ALLOW_DEV_UNLOCK=true
```

For multiple allowed origins (for example, production Vercel and local dev), pass a comma-separated list in `FRONTEND_URL` with no trailing slashes:

```env
FRONTEND_URL=[https://your-vercel-domain.vercel.app](https://your-vercel-domain.vercel.app),http://localhost:3000
```

### Frontend (`web/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

In Vercel, set `NEXT_PUBLIC_API_URL=https://story-zine.onrender.com` (no trailing slash) and redeploy so the build picks up the value.

---

## Local Setup

### 1. Start the backend (`api/`)

```bash
cd api
npm install
npm run dev
```

### 2. Start the frontend (`web/`)

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### 3. Verify production builds

```bash
cd api && npm run build
cd ../web && npm run build
```

---

## Free-Tier Notes & Limitations

- **Cold starts:** On Render's free tier, the first request after inactivity typically takes ~1 minute while the backend wakes up (the create screen displays a wake-up notice after 6 seconds).
- **Generation time:** Remaining 8 panels generate in batches of 2 and usually complete in ~20–40 seconds.
- **Image quota:** Cloudflare Workers AI free daily quota resets at 5:30 AM IST. When reached (or on a timeout), panels fall back to styled SVG artwork so story generation still finishes.
- **Voice availability:** Browser Read Aloud voices depend on the visitor's OS/browser language packs (Microsoft Edge on Windows generally exposes more Indian-locale voices out of the box).
- **Browser-scoped library:** Clearing `localStorage`, switching devices, or opening Incognito assigns a fresh UUID and starts an empty library; shared `/z/[slug]` links remain viewable. Because `ownerId` is an anonymous client identifier rather than login-based auth, it provides UI privacy rather than strict access control.

---

## Roadmap

- **Razorpay Monetisation:** Disable `ALLOW_DEV_UNLOCK`, add `POST /api/payments/create-order`, `POST /api/payments/verify` (HMAC-SHA256 verification), and webhook handling for reliable paid unlocks.
- **Account Login & Cross-Device Library:** Add authentication (Google Sign-In or email OTP) and migrate existing `ownerId` zines to a verified `userId`.
- **Public Showcase Route:** Curate selected demo comics on a read-only showcase page without exposing private browser libraries.
- **Rate Limiting:** Add per-IP throttling on `/api/stories/preview` and unlock endpoints.
- **Romanised Indic Mode:** Optional Manglish, Tanglish, and Hinglish output alongside native Indic scripts.

---

## Author

**Vishnu P V** — Frontend & Full-Stack Software Engineer
[Portfolio](https://my-portfolio-vishnupv.vercel.app/) · [GitHub](https://github.com/vishnupvstar1-create)