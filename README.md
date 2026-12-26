# WebCraft Studio

**WebCraft Studio** is a full-stack, no-code visual website builder and web IDE inspired by Framer and Webflow. It combines a SaaS project dashboard, a three-panel drag-and-drop visual editor, global theming, responsive breakpoint styling, 3D spatial components, AI section generation, one-click live publishing, and clean HTML/CSS and React + TypeScript code export.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture & Project Structure](#architecture--project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [API & Live Endpoints](#api--live-endpoints)
- [Security & Hardening](#security--hardening)
- [Audit & Roadmap Reports](#audit--roadmap-reports)

---

## Features

### SaaS Dashboard & Workspace Management
- **Authentication & Demo Mode:** JWT-based signup/login backed by MongoDB (`bcrypt` password hashing), plus offline/local demo storage support (`client/src/utils/demoStorage.ts`) when working in a demo session.
- **Navigation Views:** Organized sidebar with **Dashboard**, **My Projects**, **Templates**, **Leads** (form submissions inbox), and **Settings**.
- **Project Lifecycle:** Create blank sites or template-based sites, search projects, open in the editor, rename, duplicate, delete, and inspect publish status (`Draft` / `Live`) and version metadata.
- **Lead Capture Inbox:** View and delete visitor submissions collected from published or exported Contact Form blocks.

### Three-Panel Visual Website Editor
- **Dual-Rail Left Sidebar:**
  - **Elements:** Searchable drag-and-drop and click-to-insert component library across categories:
    - *Text:* Heading (`H1`–`H6`), Paragraph
    - *Media:* Image, Video, Gallery
    - *3D & Spatial:* 3D Model (`<model-viewer>` / Spline / WebGL support)
    - *Interactive:* Button, Form, Custom HTML
    - *Layout:* Container, 2 Columns, 3 Columns, Spacer, Divider
    - *Sections:* Navbar, Card, Pricing Table, Review / Testimonial, Footer
  - **Templates:** Pre-built multi-section starter templates:
    - *3D Spatial CyberStudio* (`3D & Spatial`)
    - *Personal Portfolio* (`Portfolio`)
    - *Gym & Fitness* (`Business`)
    - *Restaurant* (`Business`)
    - *Startup Landing Page* (`Startup`)
  - **Pages:** Multi-page site management (add, switch, rename, and delete pages with page-level SEO title/description/keywords).
  - **Layers:** Hierarchical section and element tree with selection, visibility/locking controls, reordering, and reusable saved blocks.
  - **Assets:** Per-user media uploader (`JPEG`, `PNG`, `WEBP`, `GIF`, `SVG`) with gallery browsing, one-click insertion, and deletion.
  - **Theme:** Global design tokens synced across canvas and exports—Primary, Secondary, Accent, Text, and Background colors, Heading & Body Google Fonts (15+ font families), and Border Radius scale (`none`, `sm`, `md`, `lg`, `xl`, `full`).
  - **AI Section Builder:** Natural-language section generator with example prompts (`Ctrl+Enter` shortcut), powered by **OpenAI** (`gpt-4o-mini`), **Google Gemini** (`gemini-3.5-flash-lite` with fallback models), or a built-in rule-based generator when no API key is configured.
- **Center Canvas:**
  - Light workspace background with subtle dot/grid overlays, smooth zoom controls, empty-state quick starters, 2D drag-and-drop (`@dnd-kit`), inline text editing, nested container editing, and responsive viewport switching (**Desktop**, **Tablet** `768px`, **Mobile** `390px`).
- **Right Properties Inspector:**
  - Context-aware content editors for every element type (headings, buttons, images, cards, navbars, testimonials, pricing tiers, forms, footers, videos, galleries, HTML, and 3D models).
  - Styling controls for **Typography**, **3D Transforms & Tilt** (`perspective`, `rotateX`, `rotateY`, `rotateZ`, `translateZ`), **Animations & Effects** (`fadeIn`, `slideUp`, `slideDown`, `zoomIn`, `bounce`, `float3d`, hover effects), **Size**, **Spacing** (padding & margin), **Background**, **Border & Shadow**, and **Layout** (Flexbox / Grid), including per-breakpoint responsive style overrides.
- **Top Toolbar:**
  - Inline project renaming, live save state (`Saved` / unsaved indicator), Undo/Redo history stack (powered by Zustand + Immer), breakpoint preview toggles, zoom & grid toggles, in-app live preview, 1-click publish, and code export menu.

### Publishing & Code Export
- **One-Click Live Publishing:** Compiles the multi-page project into self-contained HTML and publishes it to `GET /live/:slug` on the backend with unique slug collision protection (`HTTP 409` on duplicate slugs).
- **Static HTML/CSS Export (`ZIP`):** Generates clean HTML/CSS pages with Google Fonts, CSS custom properties from the project theme, animation keyframes, and responsive media queries bundled via `JSZip`.
- **React + TypeScript Export (`ZIP`):** Generates `App.tsx`, per-page `.tsx` components, `globals.css`, `package.json`, `README.md`, and `custom-elements.d.ts` (when 3D `<model-viewer>` elements are used).

---

## Tech Stack

### Frontend (`client/`)
- **Framework & Build:** React 19, TypeScript, Vite 8 (`vite.config.ts` with route/vendor code-splitting)
- **Styling & Icons:** Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React (`lucide-react`), `clsx`, `tailwind-merge`
- **State & Drag-and-Drop:** Zustand 5, Immer 11, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/modifiers`, `@dnd-kit/utilities`
- **Networking, Security & Packaging:** Axios, DOMPurify (`dompurify`), JSZip (`jszip`), UUID
- **Testing & Linting:** Vitest, `jsdom`, Oxlint (`oxlint`)

### Backend (`server/`)
- **Runtime & Framework:** Node.js, Express 4, TypeScript (`ts-node-dev` for development)
- **Database & ODM:** MongoDB, Mongoose 8 (`User`, `Project`, `FormSubmission` schemas)
- **Auth & Security:** `jsonwebtoken` (JWT), `bcryptjs`, `helmet`, `cors`, `compression`, `express-rate-limit`, `express-validator`
- **Uploads & Testing:** `multer` (10 MB image upload limit), Vitest, Supertest

---

## Architecture & Project Structure

```text
websiteide/
├── client/                         # React + Vite frontend IDE
│   ├── src/
│   │   ├── api/                    # Axios client & typed API wrappers
│   │   ├── components/
│   │   │   ├── dashboard/          # AuthPage & SaaS Dashboard (projects, templates, leads, settings)
│   │   │   ├── editor/
│   │   │   │   ├── Canvas/         # Interactive drag-and-drop canvas & drop zones
│   │   │   │   ├── LeftSidebar/    # Elements, Templates, Pages, Layers, Assets, Theme, AI panels
│   │   │   │   ├── RightPanel/     # Content, style, layout, 3D transform & animation controls
│   │   │   │   └── Toolbar/        # Save, undo/redo, breakpoints, zoom, preview, export, publish
│   │   │   ├── renderer/           # Element factory & live canvas element renderer
│   │   │   └── ui/                 # Toast notification container
│   │   ├── export/                 # Static HTML & React TSX ZIP export engine + tests
│   │   ├── store/                  # Zustand stores (authStore, editorStore, toastStore) + tests
│   │   ├── templates/              # Built-in website templates
│   │   ├── types/                  # Shared TypeScript interfaces for elements, themes & projects
│   │   └── utils/                  # Sanitization (DOMPurify), style helpers, demo storage + tests
│   ├── package.json
│   └── vite.config.ts
│
├── server/                         # Express + MongoDB REST API & live site host
│   ├── src/
│   │   ├── config/                 # Database connection & strict JWT environment validation
│   │   ├── middleware/             # JWT auth middleware & express-validator error handler
│   │   ├── models/                 # Mongoose models (User, Project, FormSubmission)
│   │   ├── routes/                 # /api/auth, /api/projects, /api/assets, /api/ai, /api/forms, /live
│   │   ├── __tests__/              # Vitest + Supertest API & security tests
│   │   └── index.ts                # Express app setup, Helmet CSP, CORS, rate limiting
│   ├── .env.example
│   └── package.json
│
├── WEBCRAFT_STUDIO_AUDIT.md        # End-to-end engineering, QA & UX audit report
└── PHASE1_PROGRESS.md .. PHASE5_PROGRESS.md  # Execution & verification logs for Phases 1–5
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (recommended Node 20+)
- **npm**
- **MongoDB** running locally (`mongodb://localhost:27017/webcraft`) or a MongoDB Atlas connection string

### 1. Clone the Repository

```bash
git clone https://github.com/gnaneshwar8143/IDE.git
cd IDE
```

### 2. Install Dependencies

Install dependencies in both `server/` and `client/`:

```bash
npm --prefix server install
npm --prefix client install
```

### 3. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and update values as needed:

```bash
cp server/.env.example server/.env
```

Optionally, create `client/.env` if your backend runs on a custom URL:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Run in Development

Start the backend API server (`http://localhost:5000`) and the Vite frontend dev server (`http://localhost:5173`) in separate terminals:

```bash
# Terminal 1 — Backend API & live site server
npm --prefix server run dev

# Terminal 2 — Frontend Vite dev server
npm --prefix client run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Environment Variables

### Backend (`server/.env`)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Express server port |
| `MONGODB_URI` | `mongodb://localhost:27017/webcraft` | MongoDB connection string |
| `JWT_SECRET` | Dev fallback in non-production | Secret used to sign JWT tokens (**required >= 16 chars** in `production`) |
| `JWT_EXPIRES_IN` | `7d` | Configured expiration reference |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin for frontend requests |
| `OPENAI_API_KEY` | *(optional)* | Enables OpenAI (`gpt-4o-mini`) in `/api/ai/generate-section` (checked before Gemini) |
| `GOOGLE_API_KEY` | *(optional)* | Enables Google Gemini in `/api/ai/generate-section` when `OPENAI_API_KEY` is unset |
| `GEMINI_MODEL` | *(optional)* | Overrides the primary Gemini model (`gemini-3.5-flash-lite` fallback chain by default) |
| `NODE_ENV` | `development` | `development`, `production`, or `test` |

### Frontend (`client/.env`, optional)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL for backend API requests |

---

## Available Scripts

### Backend (`server/`)
- `npm --prefix server run dev` — Start Express server with `ts-node-dev` hot reload
- `npm --prefix server run build` — Compile TypeScript into `server/dist`
- `npm --prefix server start` — Run compiled production server (`dist/index.js`)
- `npm --prefix server test` — Run backend Vitest + Supertest suite

### Frontend (`client/`)
- `npm --prefix client run dev` — Start Vite development server
- `npm --prefix client run build` — Type-check (`tsc -b`) and build optimized production bundle
- `npm --prefix client run lint` — Run Oxlint across the frontend codebase
- `npm --prefix client test` — Run frontend Vitest unit test suite
- `npm --prefix client run preview` — Preview built production bundle locally

---

## API & Live Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Create a new user account and return `{ user, token }`
- `POST /api/auth/login` — Authenticate existing user and return `{ user, token }`
- `GET /api/auth/me` — Verify Bearer JWT and return current user profile

### Projects (`/api/projects`, JWT required)
- `GET /api/projects` — List projects owned by the authenticated user
- `POST /api/projects` — Create a new project
- `GET /api/projects/:id` — Fetch full project state (`pages`, `settings`, `theme`)
- `PUT /api/projects/:id` — Update project pages, settings, and theme
- `DELETE /api/projects/:id` — Delete a project
- `POST /api/projects/:id/duplicate` — Clone an existing project
- `POST /api/projects/:id/publish` — Publish compiled HTML to a unique `publishedSlug`

### Assets (`/api/assets`, JWT required)
- `GET /api/assets` — List uploaded media files for the authenticated user
- `POST /api/assets/upload` — Upload an image (`jpeg`, `png`, `webp`, `gif`, `svg`; SVGs are sanitized in-place)
- `DELETE /api/assets/:id` — Delete a user-owned asset

### AI Section Builder (`/api/ai`, JWT required)
- `POST /api/ai/generate-section` — Generate a structured canvas section JSON from a prompt using OpenAI, Google Gemini, or rule-based fallback

### Contact Forms (`/api/forms`)
- `POST /api/forms/:projectId` — Public CORS-enabled endpoint to receive form submissions from published/exported sites
- `GET /api/forms` — *(JWT required)* List form submissions owned by the authenticated user
- `DELETE /api/forms/:id` — *(JWT required)* Delete a form submission

### Live Hosting & Health
- `GET /live/:slug` — Serve the live published website HTML by slug or project ID
- `GET /api/health` — Server health check endpoint (`{ status, timestamp }`)

---

## Security & Hardening

- **XSS Protection:** `DOMPurify` sanitizes rich text and custom HTML blocks in both live canvas rendering (`ElementRenderer.tsx`) and static/React exports (`exportEngine.ts`).
- **SVG Upload Sanitization:** Uploaded `.svg` files are scrubbed in-place to strip `<script>`, `<foreignObject>`, inline `on*` event handlers, and `javascript:` URIs.
- **API Hardening:** `helmet` (including CSP on `/api`), CORS origin scoping, `10 MB` JSON payload limits, `express-rate-limit` (200 requests per 15-minute window on `/api/`), and `express-validator` request validation.
- **Strict Production Secrets:** Startup fails fast in `NODE_ENV=production` if `JWT_SECRET` is missing, uses the development fallback, or is shorter than 16 characters.

---

## Audit & Roadmap Reports

Detailed QA findings and phase-by-phase implementation verification are documented in the repository:
- [`WEBCRAFT_STUDIO_AUDIT.md`](./WEBCRAFT_STUDIO_AUDIT.md) — Full architecture, live E2E, UX, and security audit
- [`PHASE1_PROGRESS.md`](./PHASE1_PROGRESS.md) — Critical bug fixes
- [`PHASE2_PROGRESS.md`](./PHASE2_PROGRESS.md) — Core editor functionality
- [`PHASE3_PROGRESS.md`](./PHASE3_PROGRESS.md) — UI/UX polish
- [`PHASE4_PROGRESS.md`](./PHASE4_PROGRESS.md) — Advanced builder features (AI, Theme, Contact Forms)
- [`PHASE5_PROGRESS.md`](./PHASE5_PROGRESS.md) — Production readiness, security & automated testing
