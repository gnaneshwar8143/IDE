# WebCraft Studio — Phase 2: Core Functionality & Persistence Progress Report

**Date:** December 2, 2026  
**Source of Truth:** [WEBCRAFT_STUDIO_AUDIT.md](./WEBCRAFT_STUDIO_AUDIT.md)  
**Scope Executed:** Phase 2 Core Functionality & Persistence (`BUG-M2`, `BUG-m6`, `BUG-M3`, `BUG-m1`, `BUG-M4`, `BUG-M5`, `BUG-M7`)  
**Status:** **Completed & Verified Live** (All 11 automated Chrome E2E checks, server TypeScript check, client Vite build, and ESLint check passed; [WEBCRAFT_STUDIO_AUDIT.md](./WEBCRAFT_STUDIO_AUDIT.md) and [PHASE1_PROGRESS.md](./PHASE1_PROGRESS.md) preserved untouched).

---

## 1. Fixed & Verified Issues

### ✅ BUG-M2 & BUG-m6: URL Routing, Demo Persistence & AI Generator in Demo Mode
- **Root Cause:** Refreshing the browser inside the Editor returned to Dashboard because no `/editor/:projectId` URL route existed; Demo Mode kept projects only in volatile memory; `AiPanel.tsx` called `/api/ai/generate` directly without an `/api` base helper and failed with `401` on `'demo-token'`.
- **Files Created / Modified:**
  - [`client/src/utils/demoStorage.ts`](./client/src/utils/demoStorage.ts)
  - [`client/src/App.tsx`](./client/src/App.tsx)
  - [`client/src/api/index.ts`](./client/src/api/index.ts)
  - [`client/src/components/dashboard/Dashboard.tsx`](./client/src/components/dashboard/Dashboard.tsx)
  - [`client/src/components/editor/LeftSidebar/AiPanel.tsx`](./client/src/components/editor/LeftSidebar/AiPanel.tsx)
- **Fix Implemented:**
  - Added `localStorage` persistence helpers (`loadDemoProjects`, `saveDemoProjects`, `upsertDemoProject`, `getDemoProject`, `deleteDemoProject`, `loadDemoAssets`, `saveDemoAssets`).
  - Added `/editor/:projectId` History API URL routing and `popstate` sync in `App.tsx`, auto-rehydrating active projects on browser refresh for both Demo Mode (`getDemoProject`) and authenticated MongoDB (`projectsApi.get`).
  - Normalized `api` baseURL in `client/src/api/index.ts` and added `aiApi.generateSection`; added `generateDemoSection()` in `AiPanel.tsx` for Demo sessions so AI generation works offline/in Demo Mode with zero `401` errors.
- **Live Verification:** In Demo Mode, created `Demo Phase 2 Site` (URL updated to `/editor/<id>`), generated an AI pricing section (`Simple, Transparent Pricing`), uploaded an image asset, saved, reloaded Chrome via `Page.reload`, and verified `/editor/<id>`, the AI section, and uploaded asset all persisted cleanly with zero `401` responses.

### ✅ BUG-M3 & BUG-m1: Persistent Assets Library & Project Duplication API
- **Root Cause:** `AssetsTab` stored uploaded images only in volatile React `useState`; backend lacked `GET /api/assets`, `DELETE /api/assets/:id`, and `POST /api/projects/:id/duplicate` routes called by `client/src/api/index.ts`.
- **Files Modified:**
  - [`server/src/routes/assets.ts`](./server/src/routes/assets.ts)
  - [`server/src/routes/projects.ts`](./server/src/routes/projects.ts)
  - [`client/src/components/editor/LeftSidebar/LeftSidebar.tsx`](./client/src/components/editor/LeftSidebar/LeftSidebar.tsx)
  - [`client/src/components/dashboard/Dashboard.tsx`](./client/src/components/dashboard/Dashboard.tsx)
- **Fix Implemented:**
  - Scoped asset uploads to per-user folders (`uploads/<userId>/`), added `GET /api/assets` and path-traversal-guarded `DELETE /api/assets/:id`, and wired `AssetsTab` to load, upload, and delete via `assetsApi` (with `demoStorage` fallback in Demo Mode).
  - Added `POST /api/projects/:id/duplicate` cloning pages, settings, and theme with `isPublished: false`, wired to Dashboard `Duplicate` action.
- **Live Verification:** Signed up a fresh authenticated user in Chrome, uploaded `test-upload.png`, reloaded `/editor/<id>`, verified the uploaded image loaded from `/uploads/<userId>/...` with `naturalWidth > 0`, deleted it via UI, returned to Dashboard, duplicated `Auth Mongo Site` -> `Auth Mongo Site (Copy)`, and reloaded Dashboard to confirm database persistence.

### ✅ BUG-M4: Export Engine HTML, Multi-Page, 3D Crystal & React TSX Fixes
- **Root Cause:** `exportEngine.ts` emitted duplicate `style=` attributes on `gallery` JSX, omitted `${el.quote}` interpolation in `testimonial` JSX, left `{`/`}`/`<`/`>` unescaped in JSX text, lacked export output for `interactive-crystal` `model3d`, omitted `custom-elements.d.ts` for `<model-viewer>` in React exports, exported only `pages[0]` in `generateFullHtmlWebsite`, and converted empty HTML attributes (`""`) into `"#"`.
- **Files Modified:**
  - [`client/src/export/exportEngine.ts`](./client/src/export/exportEngine.ts)
- **Fix Implemented:**
  - Added single-pass `escapeJsxText`, fixed `escapeAttr("")` returning `""` (using `el.href || '#'` explicitly on links), merged `gallery` styles cleanly into one `style={...}`, and fixed testimonial quote interpolation.
  - Added `buildInteractiveCrystalHtml()` emitting self-contained canvas HTML inside `<iframe srcdoc="...">` (HTML) and `<iframe srcDoc={...} />` (React TSX) for `interactive-crystal`, loaded Google `<model-viewer>` CDN script only when `model-viewer` provider is actually used, and generated `custom-elements.d.ts` in React ZIP exports.
  - Added multi-page switcher bar + `.wc-page-view` blocks to `generateFullHtmlWebsite(project)` and multi-page state navigation in exported `App.tsx` when `project.pages.length > 1`.
- **Live Verification:** Executed `generateFullHtmlWebsite` and `exportToReactComponent` in the live Vite browser runtime (`JSZip` inspection): confirmed multi-page nav (`id="wc-multipage-nav"`), both pages (`p1`, `p2`), crystal iframe export, single `style` on `gallery`, escaped JSX text (`Great {'{'}product{'}'} &lt;fast&gt;!`), `custom-elements.d.ts`, and `HomePage` + `PricingPage` wiring in `App.tsx`.

### ✅ BUG-M5: Honest Save Failure Reporting & Retry Banner
- **Root Cause:** `Editor.tsx` `handleSave()` catch block called `markSaved()` even when `PUT /api/projects/:id` failed, masking save errors as `"Saved"`.
- **Files Modified:**
  - [`client/src/components/editor/Editor.tsx`](./client/src/components/editor/Editor.tsx)
- **Fix Implemented:**
  - Demo Mode saves cleanly via `upsertDemoProject`; authenticated save failures now call `setSaving(false)` while keeping `isDirty = true` (`Unsaved`) and display a dismissible error banner with a working **Retry** button.
- **Live Verification:** Saved cleanly, edited canvas (`Unsaved`), corrupted `wc_token` in `localStorage`, clicked Save -> observed `401` + `"Invalid or expired token"` error banner + `"Retry"` while badge remained `"Unsaved"`. Restored valid token and clicked **Retry** -> recovered cleanly to `"Saved"` and dismissed banner.

### ✅ BUG-M7: Drag-and-Drop Sidebar Elements Directly Inside Containers
- **Root Cause:** `ElementRenderer` containers lacked `useDroppable` targets and `Canvas.tsx` `handleDragEnd` only dropped into outer sections. (During testing, we also caught and fixed `ElementRenderer`'s `previewMode` breakpoint string erroneously disabling `useDroppable` by adding an explicit `readOnly` prop for Preview mode.)
- **Files Modified:**
  - [`client/src/components/renderer/ElementRenderer.tsx`](./client/src/components/renderer/ElementRenderer.tsx)
  - [`client/src/components/editor/Canvas/Canvas.tsx`](./client/src/components/editor/Canvas/Canvas.tsx)
  - [`client/src/components/editor/Editor.tsx`](./client/src/components/editor/Editor.tsx)
- **Fix Implemented:**
  - Added `DroppableContainer` wrapper (`id: container-drop-<id>`) highlighting hovered columns/containers, `containerFirstCollisionDetection` sorting `pointerWithin` container hits by smallest bounding rect area so inner columns win over outer multi-column rows, and `handleDragEnd` routing drops directly to `addElementToContainer`.
- **Live Verification:** Dragged `2 Columns` from Elements sidebar onto Canvas, then dragged `Button` directly into Column 1 via smooth CDP mouse drag events; verified `"Click Me"` rendered inside Column 1 (`col1=abf3daf2-91aa-473b-b3cc-3d9fabfcc2ad`) while Column 2 remained an empty droppable column.

---

## 2. Build & Automated Verification Summary

| Check | Command | Result |
|---|---|---|
| Server TypeScript | `npx --prefix server tsc -p server/tsconfig.json --noEmit` | **Passed** (`0` errors) |
| Client Build (`tsc -b && vite build`) | `npm --prefix client run build` | **Passed** (`0` errors; built in `2.42s`; `dist/assets/index-B4gDLZb2.js` `680.28 kB`) |
| Client Linter | `npm --prefix client run lint` | **Passed** (`0` errors, `10` warnings — down from `13` in Phase 1) |
| Live Browser Phase 2 E2E | Headless Chrome CDP (`verify_phase2.mjs`, 11 assertions) | **Passed** (`11/11` passed, exit code `0`, `0` unexpected API/runtime failures) |

---

## 3. Remaining Backlog (Queued for Phases 3–5)

- **Phase 3 (UI/UX & Responsive Polish):** `BUG-M6` (mobile navbar menu collapse/wrap on `390px`), `BUG-m2`–`BUG-m5`, `BUG-m7`, `BUG-m8` (Dashboard section counts, live canvas Google Fonts injection, mobile editor zoom/toolbar layout, `SectionToolbar` clearance, Section Inspector & responsive overrides, remaining `10` `oxlint` warnings).
- **Phases 4 & 5 (Advanced Features & Production Readiness):** Form submissions backend + leads UI, SEO/Meta & custom publish slug UI, visual canvas resize handles, inline rich-text toolbar (`@tiptap/*` integration/cleanup), bundle code-splitting (`>500 kB`), `DOMPurify` XSS sanitization across `dangerouslySetInnerHTML`/exports, strict production `JWT_SECRET` check, and persistent CI test suite.

---

Ready for your review and approval before starting **Phase 3: UI/UX & Responsive Polish**.
