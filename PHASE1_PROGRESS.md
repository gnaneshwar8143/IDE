# WebCraft Studio — Phase 1: Critical Fixes Progress Report

**Date:** December 1, 2026  
**Source of Truth:** [WEBCRAFT_STUDIO_AUDIT.md](./WEBCRAFT_STUDIO_AUDIT.md)  
**Scope Executed:** Phase 1 Critical Fixes (`BUG-C1`, `BUG-C2`, `BUG-C3`, `BUG-C4`, `BUG-C5`, `BUG-M1`)  
**Status:** **Completed & Verified Live** (0 regressions detected; `WEBCRAFT_STUDIO_AUDIT.md` preserved untouched).

---

## 1. Fixed & Verified Issues

### ✅ BUG-C1: MongoDB Drops `project.theme` on Save
- **Root Cause:** `ProjectSchema` in `server/src/models/Project.ts` omitted the `theme` subdocument, and `POST /api/projects` / `PUT /api/projects/:id` in `server/src/routes/projects.ts` ignored `theme`. Additionally, `Editor.tsx` `handleSave` depended on a stale closure when invoked via `Ctrl+S` or auto-save.
- **Files Modified:**
  - `server/src/models/Project.ts`
  - `server/src/routes/projects.ts`
  - `client/src/components/editor/Editor.tsx`
- **Live Verification:** Signed up a test user in headless Chrome, changed theme primary color (`#ec4899` and `#10b981`) and heading font (`Playfair Display`), saved via `Ctrl+S`, refreshed browser (`Page.reload`), reopened project from Dashboard, and verified `--primary-color` and `--heading-font` persisted cleanly from MongoDB.

### ✅ BUG-C2: Express `helmet()` CSP Breaks Live Published Websites (`/live/:slug`)
- **Root Cause:** Global `app.use(helmet(...))` injected `Content-Security-Policy: script-src 'self'; img-src 'self' data:;` on `GET /live/:slug`, blocking external images, Google Fonts, `<model-viewer>`, and inline scripts.
- **Files Modified:**
  - `server/src/index.ts`
- **Live Verification:** Moved `helmet.contentSecurityPolicy()` strictly to `/api` routes while disabling default strict CSP on `/live/:slug`. Verified `/api/health` still serves CSP headers while `/live/:slug` loaded external CDN images (`naturalWidth: 120`) and executed inline `<script>` cleanly with `consoleErrors: []`.

### ✅ BUG-C3: Undo / Redo Permanently Loses Latest State
- **Root Cause:** `pushHistory()` snapshotted pre-mutation `pages` into `history[]` while `undo()` stepped backwards without capturing the current live state onto a redo stack, skipping states and losing the newest edit permanently. Also `Canvas.tsx` used `setTimeout(..., 0)` when adding an element to a newly created section.
- **Files Modified:**
  - `client/src/types/index.ts`
  - `client/src/store/editorStore.ts`
  - `client/src/components/editor/Canvas/Canvas.tsx`
- **Live Verification:** Executed sequential edits in Chrome (`1 -> 4 -> 5` elements), clicked **Undo** 3 times (`4 -> 1 -> 0` elements), and clicked **Redo** 3 times (`1 -> 4 -> 5` elements). Every step matched identically.

### ✅ BUG-C4: `RightPanel` `SpacingInput` Loses Keyboard Focus on Every Keystroke
- **Root Cause:** `SpacingInput` was defined inside `SpacingPanel`'s render body, causing React to unmount and remount the `<input>` whenever padding/margin state updated.
- **Files Modified:**
  - `client/src/components/editor/RightPanel/RightPanel.tsx`
- **Live Verification:** Typed multi-digit keystrokes (`1` then `8` / `2` then `4`) via Chrome `Input.dispatchKeyEvent` into `Padding Top`; verified `document.activeElement` stayed on the input across every keystroke, `inputValue === '18'` / `'24'`, and computed `paddingTop` updated live.

### ✅ BUG-C5: `3D Spatial CyberStudio` Template Hologram `iframe` Renders Blank
- **Root Cause:** Raw double quotes (`id="c"`, `class="badge"`) inside `interactive3dSrcDoc` prematurely terminated `<iframe srcdoc="...">`.
- **Files Modified:**
  - `client/src/templates/index.ts`
- **Live Verification:** Applied `3D Spatial CyberStudio` template in Chrome and confirmed the interactive rotating 3D icosahedron `<canvas id="c">` and `"✦ Drag to Orbit 3D"` badge rendered visually in both the Editor canvas and the live published `/live/:slug` page.

### ✅ BUG-M1: Unlayered `.input-base` CSS Overrides Tailwind Padding Utilities (Icon Overlap)
- **Root Cause:** `.input-base` (`padding: 0.425rem 0.65rem`) sat outside `@layer`, overriding Tailwind v4 `pl-9` / `pl-10` utilities on icon-prefixed inputs (`AuthPage`, `Dashboard`, `LeftSidebar`).
- **Files Modified:**
  - `client/src/index.css`
- **Live Verification:** Wrapped component classes inside `@layer components`. Computed `paddingLeft` verified in Chrome: Auth email (`35px`), Dashboard search (`31.5px`), LeftSidebar search (`28px`), with clean icon separation confirmed in screenshots.

---

## 2. Build & Automated Verification Summary

| Check | Command | Result |
|---|---|---|
| Server TypeScript | `npx tsc -p server/tsconfig.json --noEmit` | **Passed** (`0` errors) |
| Client Build (`tsc -b && vite build`) | `npm --prefix client run build` | **Passed** (`0` errors; `dist/assets/index-yvmflw2K.js` `663.67 kB`) |
| Client Linter | `npm --prefix client run lint` | **Passed** (`0` errors, `13` pre-existing warnings — down from `21`) |
| Live Browser Phase 1 Regression | Headless Chrome CDP (`Auth`, `Dashboard`, `3D Template`, `Spacing`, `Theme Persist`, `Live Publish`) | **Passed** (`consoleErrors: []`) |
| Server Health & Client Dev | `http://localhost:5000/api/health`, `http://localhost:5173/` | **Healthy** (`200 OK` / `status: ok`) |

---

## 3. Remaining Unresolved Issues (Queued for Phases 2–5)

### Phase 2: Core Functionality & Persistence
- **BUG-M2:** Demo Mode wipes projects on browser reload (no `localStorage` persistence), AI Section Generator rejects `'demo-token'` (`401`), and browser reload inside Editor returns to Dashboard (no URL routing `/editor/:id`).
- **BUG-M3 & BUG-m1:** `AssetsTab` stores uploads in ephemeral component `useState` (lost on tab switch) instead of backend storage; `projectsApi.duplicate` and `assetsApi.list`/`delete` in `client/src/api/index.ts` point to missing server routes (`404`).
- **BUG-M4:** `exportEngine.ts` issues: duplicate `style=` attribute in `gallery` JSX, `model3d` `interactive-crystal` export fallback, single-page-only `generateFullHtmlWebsite`, and unescaped JSX text.
- **BUG-M5:** `Editor.tsx` `handleSave()` catch block marks failed authenticated API saves as `"Saved"`.
- **BUG-M7:** Drag-and-drop cannot drop sidebar items directly inside multi-column `container` elements or reorder across nested containers.

### Phase 3: UI/UX & Responsive Polish
- **BUG-M6:** Navbar links overflow horizontally on `390px` mobile screens without wrapping or hamburger collapse.
- **BUG-m2, BUG-m3, BUG-m4, BUG-m5, BUG-m6, BUG-m7, BUG-m8:** Dashboard list project section counts (`-pages`), live Google Fonts injection inside Editor canvas, mobile Editor viewport auto-fit zoom & Toolbar layout, top `SectionToolbar` overlap with viewport chip, `AiPanel` `API_BASE` normalization, Section Inspector controls + responsive overrides, and remaining `13` `oxlint` warnings (including `Dashboard.tsx` `SidebarContent` and `App.tsx` `useEffect`).

### Phases 4 & 5: Advanced Features, Security & Production Readiness
- Missing capabilities: Form submission backend & leads inbox, SEO/Meta & custom publish slug UI, visual canvas resize handles, inline rich-text toolbar (`@tiptap/*` cleanup or integration), bundle code-splitting (`>500 kB`), `DOMPurify` XSS sanitization across `dangerouslySetInnerHTML`/exports, strict production `JWT_SECRET` enforcement, and automated CI test suite.

---

Ready for your review and approval before starting **Phase 2: Core Functionality & Persistence**.
