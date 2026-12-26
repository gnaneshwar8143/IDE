# WebCraft Studio — Complete End-to-End Engineering, QA, Security & UI/UX Audit

**Audit Date:** December 1, 2026  
**Audited Scope:** Full-Stack Monorepo (`client/` React 19 + Vite 8 + TypeScript + Tailwind v4 + Zustand/Immer + `@dnd-kit`, `server/` Express + Mongoose + MongoDB + JWT)  
**Audit Method:** Complete static codebase review (`oxlint`, `tsc`, architectural inspection), direct HTTP API probing (`localhost:5000`), and live interactive browser automation using headless Google Chrome CDP (`localhost:5173`) with network/console monitoring and visual screenshot inspection.  
**Application Code Status:** Read-only audit. **No source code was modified during this audit.**

---

## Executive Summary & Test Verification Matrix

WebCraft Studio has a solid visual editor foundation—split auth, SaaS dashboard shell, dual-rail Framer/Webflow-inspired editor, 17 element types including native `<model-viewer>` / Spline / WebGL 3D support, responsive breakpoint overrides, CSS animation presets, 1-click live publishing, and HTML/React export. However, live end-to-end execution uncovered **critical persistence, history, CSP, template rendering, and input-focus bugs** alongside UI/UX polish issues and unused/mismatched client-server contracts.

### Verification Status Legend
- **Tested and Passed:** Executed directly in live Chrome browser or via live HTTP/CLI tooling and verified working.
- **Tested and Failed:** Executed directly in live Chrome browser or via live HTTP/CLI tooling and reproduced failure.
- **Not Tested (Runtime):** Not executed end-to-end at runtime (for example, external LLM API keys or opening downloaded `.zip` archives on disk); deterministic defects found by static code reading are separated cleanly below.
- **Recommended Improvement:** Architectural, UX, or feature enhancement beyond a bug fix.

### Phase 2 & Phase 5 Live Execution Matrix

| # | Flow / Test Case | Status | Observed Result & Evidence |
|---|---|---|---|
| 1 | Signup (`POST /api/auth/register`) | **Tested and Passed** | Created new user in MongoDB, received JWT, redirected to Dashboard (`Welcome back, QA`). |
| 2 | Login (`POST /api/auth/login`) | **Tested and Passed** | Authenticated with created credentials, loaded Dashboard. |
| 3 | Logout | **Tested and Passed** | Cleared session and returned to `Welcome back` Auth screen. |
| 4 | Dashboard Navigation & Tabs | **Tested and Passed** | `Dashboard`, `My Projects`, `Templates` (5 curated templates), and `Settings` (showing user email) all rendered properly. |
| 5 | Create Project (`POST /api/projects`) | **Tested and Passed** | Created project with default `Home` page and opened Editor empty canvas. |
| 6 | Rename & Duplicate Project | **Tested and Passed** | Renamed project to `Audit Project Renamed` (`PUT /api/projects/:id`), duplicated in Dashboard (`(Copy)`). |
| 7 | Delete Project (`DELETE /api/projects/:id`) | **Tested and Passed** | Deleted duplicate card cleanly from Dashboard and database. |
| 8 | Open Website Editor | **Tested and Passed** | Opened project via `GET /api/projects/:id` and mounted 3-panel Editor. |
| 9 | Add Website Elements & Quick-Add | **Tested and Passed** | Quick-added `3D Model` inside empty 2-column layout (`<model-viewer>` mounted in DOM). |
| 10 | Drag & Drop Elements (Sidebar → Canvas) | **Tested and Passed** | Real Chrome pointer drag (`>8px` movement) dropped `Heading` and `2 Columns` container onto Canvas. |
| 11 | Edit Element Properties (`SpacingInput`) | **Tested and Failed** | Selecting element opens `RightPanel`, **but typing in `Padding`/`Margin` loses focus on every single keystroke** (`LOST_FOCUS_ON_KEYSTROKE`). |
| 12 | Duplicate & Delete Elements | **Tested and Passed** | Element action bar Duplicate (`5` elements) and Delete (`4` elements) functioned properly. |
| 13 | Recursive Layers Tree & Selection | **Tested and Failed** | Tested right after Undo/Redo bug: because Undo/Redo failed to restore the nested 3D child, `Layers` did not display it and RightPanel did not open. (Also `Layers` works when tree exists, but failed in sequence due to Undo/Redo loss.) |
| 14 | Templates (`3D Spatial CyberStudio`) | **Tested and Failed** | Template structure applied, **but the signature 3D Hologram `iframe srcdoc` rendered completely blank** (`canvasExistsInIframe: false`). |
| 15 | Pages (Add & Switch) | **Tested and Passed** | Added `Page 2` and switched back to `Home`. |
| 16 | Assets Upload & Persistence | **Tested and Failed** | Uploaded `test_asset.png` visually, **but switching to `Elements` and back to `Assets` wiped all uploaded assets** (`Persisted after switching tab=false`). |
| 17 | Undo & Redo | **Tested and Failed** | Had `5` elements → clicked **Undo** (dropped to `1` element, skipping intermediate state) → clicked **Redo** (only restored `4` elements; **5th element permanently lost**). |
| 18 | Save Project (`PUT /api/projects/:id`) | **Tested and Passed** (Partial) | `Saved` badge appeared and page sections persisted, **but failed silently for `project.theme`**. |
| 19 | Browser Refresh Persistence | **Tested and Failed** | (a) Refreshing inside Editor **bounced back to Dashboard**; (b) Custom Theme `--primary-color: #ec4899` **reverted to `#4f46e5`** after MongoDB save/reload; (c) **Demo Mode refresh wiped all projects**. |
| 20 | Preview Website Modal | **Tested and Passed** | Opened Preview modal; 3D template hologram iframe still blank inside preview. |
| 21 | Desktop, Tablet & Mobile Previews | **Tested and Failed** (Visual) | Viewport frames resized (`390px` mobile), **but Navbar links overflowed horizontally on `390px` mobile**. |
| 22 | Export Dropdown (HTML + React TSX) | **Tested and Passed** (UI) / **Not Tested** (Zip Build) | Export dropdown opened and offered HTML + React `.tsx`; actual downloaded `.zip` extraction & compilation was **Not Tested** at runtime (static defects documented below). |
| 23 | Publish Live (`POST /api/projects/:id/publish` & `GET /live/:slug`) | **Tested and Failed** (CSP) | `GET /live/:slug` returned HTTP `200` with title, **but `helmet()` injected `Content-Security-Policy: script-src 'self'; img-src 'self' data:` blocking external CDN images, `<model-viewer>`, and inline scripts**. |
| 24 | AI Section Generator (Demo Mode) | **Tested and Failed** | Clicking Generate Section in Demo Mode failed with HTTP `401: Invalid or expired token`. |
| 25 | Dead Client API Methods (`duplicate`, `assets.list`) | **Tested and Failed** | `POST /api/projects/:id/duplicate` and `GET /api/assets` both returned HTTP `404`. |
| 26 | CSS Icon Overlap (`AuthPage` & `Dashboard`) | **Tested and Failed** (Visual) | Unlayered `.input-base` padding overrode Tailwind `pl-9`/`pl-10`, causing icons to overlap input placeholder text. |
| 27 | Build & Static Checks (`tsc`, `vite`, `oxlint`) | **Tested and Passed** | `vite build` (0 errors), `server tsc --noEmit` (0 errors), `oxlint` (0 errors, **21 warnings**). |
| 28 | OpenAI / Gemini External LLM Calls | **Not Tested** | External API keys not exercised; rule-based AI fallback inspected/tested on backend. |
| 29 | Inline `contentEditable` Blur Commit & Cross-Section Drag | **Not Tested** | Not interactively triggered in automated Chrome script. |

---

## 1. Critical Bugs

### BUG-C1: `project.theme` Is Silently Dropped by MongoDB on Save
- **Severity:** Critical  
- **Priority:** `P0`  
- **Affected Files:**
  - `server/src/models/Project.ts`
  - `server/src/routes/projects.ts` (lines 22–45, 67–84)
- **Description:** `ProjectSchema` in Mongoose does not define a `theme` field (`ThemeConfig`), and `PUT /api/projects/:id` only destructures `{ name, pages, settings, description }`. Mongoose ignores unknown fields in strict mode, so every theme change made in `ThemePanel.tsx` (colors, fonts, border radius) is discarded when saving to MongoDB.
- **Reproduction Steps:**
  1. Sign in and open a project in the Editor.
  2. Open `Theme` tab → change Primary color from `#4f46e5` to `#ec4899`.
  3. Click Save (`Ctrl+S`), then refresh the browser and reopen the project.
- **Expected Result:** Theme primary color remains `#ec4899`.
- **Actual Result:** Confirmed in live E2E test: `PUT /api/projects/:id` returned HTTP `200`, `Saved` badge turned green, **yet after reload `--primary-color` reverted to `#4f46e5`** (`GET /api/projects/:id` returned `theme: undefined`).
- **Recommended Solution:** Add `theme: { type: Schema.Types.Mixed, default: null }` to `ProjectSchema` in `server/src/models/Project.ts`, accept `theme` in `POST /api/projects` and `PUT /api/projects/:id`, and ensure `theme` updates in `editorStore` sync cleanly on load.

---

### BUG-C2: Express `helmet()` CSP Breaks All Live Published Websites (`/live/:slug`)
- **Severity:** Critical  
- **Priority:** `P0`  
- **Affected Files:**
  - `server/src/index.ts` (line 20)
  - `server/src/routes/live.ts`
- **Description:** Global `app.use(helmet(...))` applies strict default `Content-Security-Policy` headers (`script-src 'self'; img-src 'self' data:;`) to `GET /live/:slug`. Because published user websites load external Unsplash/CDN images, `<model-viewer>` module scripts (`https://ajax.googleapis.com/...`), Spline iframes, and inline scripts, browsers block these resources on live published URLs.
- **Reproduction Steps:**
  1. Publish any site containing images or 3D models via `Publish`.
  2. Open `http://localhost:5000/live/<slug>`.
  3. Inspect HTTP response headers.
- **Expected Result:** Live published static HTML renders external images, Google Fonts, `<model-viewer>` scripts, and Spline embeds.
- **Actual Result:** Verified live header on `GET /live/...`:  
  `Content-Security-Policy: default-src 'self'; ... img-src 'self' data:; object-src 'none'; script-src 'self'; ...`
- **Recommended Solution:** Disable or relax CSP specifically for the `/live` router (or render user sites on an isolated sandboxed origin/subdomain with permissive `img-src * data: blob:`, `script-src 'self' 'unsafe-inline' https:`, `frame-src https:`), while keeping strict Helmet headers on `/api/*`.

---

### BUG-C3: Undo / Redo Permanently Loses the Latest State
- **Severity:** Critical  
- **Priority:** `P0`  
- **Affected Files:**
  - `client/src/store/editorStore.ts` (lines 140–141, 381–420)
- **Description:** `pushHistory()` snapshots `project.pages` **before** a mutation occurs. When the user makes their final edit without triggering another `pushHistory()`, the current live state is never stored in `history[]`. Clicking `undo()` immediately decrements `historyIndex` without first capturing the live tip state, so `undo()` jumps back 2 steps or `redo()` can never return to the newest state.
- **Reproduction Steps:**
  1. Start with a blank project and add Heading, 2 Columns container, and a 3D model (`5` elements total).
  2. Click `Undo`, then click `Redo`.
- **Expected Result:** `Undo` reverts the last addition (`4` elements) and `Redo` restores `5` elements.
- **Actual Result:** Confirmed in Chrome E2E: `Elements before=5`, after `Undo` dropped to `1`, after `Redo` only restored `4` (latest element lost permanently). Additionally, `Canvas.tsx` calls `pushHistory` followed by `setTimeout(() => addElement(...), 0)`, leaving intermediate empty-section snapshots in history.
- **Recommended Solution:** Push snapshots **after** mutations complete (or push the current live snapshot onto `history[historyIndex + 1]` the first time `undo()` is called from the tip), and construct/insert new section + element synchronously instead of `setTimeout(..., 0)`.

---

### BUG-C4: `RightPanel` `SpacingInput` Loses Keyboard Focus on Every Keystroke
- **Severity:** Critical  
- **Priority:** `P0`  
- **Affected Files:**
  - `client/src/components/editor/RightPanel/RightPanel.tsx` (lines 167–178)
- **Description:** `SpacingInput` is declared as an inline functional component **inside** `SpacingPanel`'s render body. Every keystroke calls `onStyle` → updates Zustand store → re-renders `SpacingPanel` → generates a brand-new `SpacingInput` component reference → React unmounts and remounts the `<input>`, kicking the user's cursor out after a single digit. (`Dashboard.tsx` has the same anti-pattern with `SidebarContent`.)
- **Reproduction Steps:**
  1. Select any element on canvas.
  2. Expand `Spacing` in `RightPanel`.
  3. Focus `Padding Top` input and type `24`.
- **Expected Result:** User can type multi-digit numbers seamlessly (`24`).
- **Actual Result:** Confirmed in Chrome test: `RightPanel SpacingInput Focus Bug: Result=LOST_FOCUS_ON_KEYSTROKE`.
- **Recommended Solution:** Move `SpacingInput` outside `SpacingPanel` (and move `SidebarContent` outside `Dashboard`) as top-level components accepting props.

---

### BUG-C5: Signature Template `3D Spatial CyberStudio` Hologram `iframe` Renders Blank
- **Severity:** Critical  
- **Priority:** `P0`  
- **Affected Files:**
  - `client/src/templates/index.ts` (lines 396–501, 560)
- **Description:** `threeDStudioTemplate` embeds `interactive3dSrcDoc` inside `<iframe srcdoc="${interactive3dSrcDoc}">`, but the HTML string inside `interactive3dSrcDoc` contains unescaped double quotes (e.g., `<canvas id="c">`, `<div class="badge">`). The first `"` terminates the HTML `srcdoc="..."` attribute, corrupting the iframe document so the interactive 3D wireframe hologram never mounts.
- **Reproduction Steps:**
  1. Open Templates and apply `3D Spatial CyberStudio`.
  2. Observe the right Hero viewport in Editor, Preview Modal, and Live Site.
- **Expected Result:** Interactive rotating 3D glowing icosahedron canvas renders.
- **Actual Result:** Confirmed in screenshots (`03_editor_template.png`, `04_preview_desktop.png`, `07_live_published_site.png`) and DOM inspection (`hasSrcdoc: true, canvasExistsInIframe: false`).
- **Recommended Solution:** Replace the raw HTML `iframe` hack in `threeDStudioTemplate` with the native `model3d` element (`provider: 'interactive-crystal'` or `model-viewer`), or HTML-encode `"` as `&quot;` inside `srcdoc`.

---

## 2. Major Bugs

### BUG-M1: Unlayered `.input-base` CSS Overrides Tailwind Padding Utilities (Icon Overlap)
- **Severity:** Major  
- **Priority:** `P0`  
- **Affected Files:**
  - `client/src/index.css` (lines 112–128)
  - `client/src/components/dashboard/AuthPage.tsx` (lines 158, 170, 182)
  - `client/src/components/dashboard/Dashboard.tsx` (line 459)
- **Description:** `.input-base` sets `padding: 0.425rem 0.65rem;` outside `@layer`, which takes cascade precedence over Tailwind v4 utility classes `pl-9` and `pl-10`. Consequently, left-aligned Lucide icons (`Mail`, `Lock`, `User`, `Search`) render directly on top of input placeholder text and typed characters.
- **Reproduction Steps:** Open `AuthPage` or `Dashboard` and look at Email, Password, or Search inputs.
- **Actual Result:** Visually verified in `01_auth_page.png`, `02_dashboard.png`, and `08_mobile_dashboard.png`: icons overlap `"you@company.com"`, `"Minimum 6 characters"`, and `"Search projects or templates..."`.
- **Recommended Solution:** Wrap base utility classes (`.input-base`, `.btn-primary`, `.btn-secondary`, etc.) inside `@layer components { ... }` in `client/src/index.css` so Tailwind `@layer utilities` (`pl-9`, `pl-10`, `py-3`) always win cleanly.

---

### BUG-M2: Demo Mode Wipes All Data on Refresh & Breaks AI Section Generator (`401`)
- **Severity:** Major  
- **Priority:** `P1`  
- **Affected Files:**
  - `client/src/components/dashboard/Dashboard.tsx` (lines 198–244)
  - `client/src/components/dashboard/AuthPage.tsx` (lines 38–46)
  - `client/src/components/editor/LeftSidebar/AiPanel.tsx` (lines 32–40)
  - `server/src/middleware/auth.ts`
- **Description:**
  1. Demo Mode sets `'demo-token'` in `authStore`, which `authMiddleware` rejects with HTTP `401: Invalid or expired token`, breaking the **AI Section Generator** completely in Demo Mode.
  2. Demo projects are kept only in local React `useState([])` inside `Dashboard.tsx`; refreshing the browser erases all projects (`Project survived reload=false`).
  3. Even for logged-in users, `App.tsx` does not sync Editor state with URL routes (`/editor/:projectId`), so pressing F5 inside the Editor kicks the user back to the Dashboard.
- **Recommended Solution:**
  - Persist projects and active editor state in `localStorage` when in Demo Mode, and implement React Router / URL hash routing (`#/editor/:id`).
  - Provide a client-side fallback in `AiPanel.tsx` when running in Demo Mode or offline (or allow rule-based section generation on a non-auth or demo-scoped endpoint).

---

### BUG-M3: `AssetsTab` Loses All Uploaded Images When Switching Sidebar Tabs
- **Severity:** Major  
- **Priority:** `P1`  
- **Affected Files:**
  - `client/src/components/editor/LeftSidebar/LeftSidebar.tsx` (lines 322–390)
  - `client/src/api/index.ts` (lines 38–48)
  - `server/src/routes/assets.ts`
- **Description:** `AssetsTab` stores uploaded images in local React `useState([])` using `FileReader.readAsDataURL` and never calls `assetsApi.upload(file)`. Because `LeftSidebar` conditionally renders `{sidebarTab === 'assets' && <AssetsTab />}`, clicking any other tab unmounts `AssetsTab` and destroys all uploaded assets. Meanwhile, `assetsApi.list()` and `assetsApi.delete()` point to endpoints that do not exist (`GET /api/assets` returned HTTP `404`).
- **Actual Result:** Verified in Chrome E2E: `Uploaded=true, Persisted after switching tab=false`.
- **Recommended Solution:** Move asset state into `editorStore` / MongoDB (or upload via `POST /api/assets/upload` + persist asset list endpoints `GET /api/assets` & `DELETE /api/assets/:filename`), instead of storing raw base64 blobs inside `Page` JSON.

---

### BUG-M4: Export Engine Defects (`exportToReactComponent` Invalid JSX, Single-Page Publish, `interactive-crystal`)
- **Severity:** Major  
- **Priority:** `P1`  
- **Affected Files:**
  - `client/src/export/exportEngine.ts` (lines 125–133, 297–340, 465, 526–531)
- **Description:** Code inspection revealed four defects in `exportEngine.ts`:
  1. **Invalid Duplicate `style=` in Gallery JSX (line 465):** `<div${styleAttr} style={{ display: 'grid' ... }}>` outputs two `style` props when `el.styles` is non-empty, causing a React TSX syntax error.
  2. **`model3d` `interactive-crystal` Ignored on Export/Publish:** Both `elementToHtml` and `elementToJsx` render `<model-viewer src="...Astronaut.glb">` for `interactive-crystal` instead of exporting its WebGL crystal canvas script.
  3. **Live Publish Ignores Multi-Page Projects:** `generateFullHtmlWebsite()` only compiles `project.pages[0]` — any pages added via `PagesTab` are omitted from published sites.
  4. **TypeScript JSX Error in React Export:** `<model-viewer>` is emitted directly in `.tsx` without a `declare namespace JSX` type shim, and `el.content` text in buttons/cards/navbars is not JSX-escaped (`{`, `}`).
  *(Status: **Not Runtime Executed** as extracted `.zip` compile; verified by static inspection.)*
- **Recommended Solution:** Merge `gallery` inline styles into `stylesToInlineStyle`, serialize multi-page routes or anchor/page navigation in `generateFullHtmlWebsite`, export a self-contained WebGL crystal script for `interactive-crystal`, and emit a `custom-elements.d.ts` file inside React `.zip` exports.

---

### BUG-M5: Silent Save Failures Mark Unsaved Changes as "Saved"
- **Severity:** Major  
- **Priority:** `P1`  
- **Affected Files:**
  - `client/src/components/editor/Editor.tsx` (lines 97–108)
- **Description:** `handleSave()` catches API failures and blindly calls `markSaved()`, turning the top status badge green (`Saved`) even if `PUT /api/projects/:id` returned `401`, `500`, or network timeout. Also, `handleSave` passes the entire `project` payload (including large `publishedHtml` strings) rather than only editable fields.
- **Recommended Solution:** Distinguish demo/offline local save from backend API errors; surface an explicit non-blocking error toast + "Save Failed" badge when an authenticated API save fails, and strip `publishedHtml` from `PUT /api/projects/:id`.

---

### BUG-M6: Navbar Overflows Horizontally on Mobile (`390px`)
- **Severity:** Major  
- **Priority:** `P1`  
- **Affected Files:**
  - `client/src/components/renderer/ElementRenderer.tsx` (lines 373–392)
  - `client/src/export/exportEngine.ts` (lines 53–59)
- **Description:** `Navbar` renders links in an unwrapped `flex` `<ul>` with `gap: 32px` and no responsive hamburger toggle or `flexWrap: wrap`.
- **Actual Result:** Visually confirmed in `05_preview_mobile.png` and `09_mobile_editor.png`: navbar items overflow past the right edge of `390px` screens, introducing a horizontal scrollbar on mobile.
- **Recommended Solution:** Enable responsive mobile menu toggle or `flex-wrap` + compact spacing at `@media (max-width: 768px)` in both `ElementRenderer` and exported HTML/CSS.

---

### BUG-M7: Drag-and-Drop Cannot Drop Elements Inside Multi-Column Containers
- **Severity:** Major  
- **Priority:** `P1`  
- **Affected Files:**
  - `client/src/components/editor/Canvas/Canvas.tsx` (lines 487–505, 576–605)
  - `client/src/components/renderer/ElementRenderer.tsx` (lines 321–371)
- **Description:** `useDroppable` is only attached to `SectionDropZone` (`section-drop-*`) and `EmptyCanvasDrop`. Child `container` elements (such as 2-Column / 3-Column layouts) are not droppable or sortable containers. Once a user adds an element to a column via quick-add, they cannot drag additional sidebar elements into that column, drag-reorder children inside a column, or drag elements between sections reliably across nested hierarchies.
- **Recommended Solution:** Attach `useDroppable({ id: 'container-drop-' + element.id })` and nested `SortableContext` inside `ElementRenderer` for `container` elements, and update `resolveOverSection` / `handleDragEnd` to detect `container-drop-*` targets.

---

## 3. Minor Bugs

### BUG-m1: Dead Client API Methods (`projectsApi.duplicate`, `assetsApi.list`, `assetsApi.delete`)
- **Severity:** Minor  
- **Priority:** `P2`  
- **Affected Files:** `client/src/api/index.ts` (lines 34, 46–47)  
- **Observed Result:** Direct HTTP probes confirmed `POST /api/projects/:id/duplicate` and `GET /api/assets` return HTTP `404` because those routes do not exist in `server/src/`.

### BUG-m2: `GET /api/projects` Omits `pages` Array, Showing `0 sec` on Dashboard Cards
- **Severity:** Minor  
- **Priority:** `P2`  
- **Affected Files:** `server/src/routes/projects.ts` (line 14), `client/src/components/dashboard/Dashboard.tsx` (lines 44, 108)  
- **Description:** `.select('-pages')` prevents Dashboard project cards from knowing how many pages/sections exist (`pageCount` defaults to `1` and section count badge disappears). Either return lightweight metadata (`sectionCount`, `pageCount`) via aggregation or include minimal page summaries.

### BUG-m3: Dynamic Google Fonts Selected in Editor Are Not Loaded Live on Canvas
- **Severity:** Minor  
- **Priority:** `P2`  
- **Affected Files:** `client/src/components/editor/Editor.tsx`, `client/src/components/editor/RightPanel/RightPanel.tsx` (`TypographyPanel`), `client/src/components/editor/LeftSidebar/ThemePanel.tsx`  
- **Description:** Selecting fonts such as `Playfair Display`, `Montserrat`, `Oswald`, or `Space Grotesk` updates CSS `fontFamily`, but only `Inter` and `JetBrains Mono` are loaded in `client/src/index.css`. Fonts only render accurately after export unless dynamically injected via `<link>` into `<head>` during editing.

### BUG-m4: Mobile Editor Viewport Clips Canvas When `previewMode` Is `desktop` (`1180px`)
- **Severity:** Minor  
- **Priority:** `P2`  
- **Affected Files:** `client/src/components/editor/Canvas/Canvas.tsx` (line 366), `client/src/components/editor/Toolbar/Toolbar.tsx` (line 106)  
- **Observed Result:** Visually confirmed in `09_mobile_editor.png`: opening the Editor on a `390px` phone screen shows the toolbar project name truncated to `"A"` and `Desktop · 1180px` canvas text clipping on the right because zoom does not auto-fit to container width.

### BUG-m5: `SectionToolbar` Slightly Collides with Viewport Pill on Top Section
- **Severity:** Minor  
- **Priority:** `P3`  
- **Affected Files:** `client/src/components/editor/Canvas/Canvas.tsx` (line 69)  
- **Observed Result:** Seen in `03_editor_template.png`: hovering the first section shows `Hero 3D` floating at `-top-7` overlapping the `Desktop · 1180px · Home` chip above the canvas. Add `mt-6` spacing below the viewport indicator pill.

### BUG-m6: `AiPanel` `API_BASE` Path Inconsistency
- **Severity:** Minor  
- **Priority:** `P2`  
- **Affected Files:** `client/src/components/editor/LeftSidebar/AiPanel.tsx` (lines 7, 32)  
- **Description:** `api/index.ts` expects `VITE_API_URL` to end with `/api` (`http://localhost:5000/api`), whereas `AiPanel.tsx` appends `/api/ai/generate-section` onto `VITE_API_URL`. Setting `VITE_API_URL` in production would cause a broken `/api/api/ai/generate-section` URL. Migrate `AiPanel` to use the shared Axios `api` client from `src/api/index.ts`.

### BUG-m7: Section Inspector Lacks Rename, Visibility, Delete, and Breakpoint Override Controls
- **Severity:** Minor  
- **Priority:** `P2`  
- **Affected Files:** `client/src/components/editor/RightPanel/RightPanel.tsx` (lines 1262–1265, 1372–1397)  
- **Description:** `handleSectionStyle` writes only to `section.styles` regardless of `previewMode`, and the Section header in `RightPanel` offers no rename, hide, duplicate, or delete controls.

### BUG-m8: ESLint / Oxlint Warnings (21 Warnings Across Client Codebase)
- **Severity:** Minor  
- **Priority:** `P3`  
- **Affected Files:** `App.tsx` (4 warnings: `setState` in `useEffect` + missing deps), `RightPanel.tsx` (10 warnings: inline `SpacingInput` + unused `X` & `label`), `Dashboard.tsx` (3 warnings: inline `SidebarContent` + unused `CheckCircle2`), `ElementRenderer.tsx` (2 warnings), `exportEngine.ts` (1 warning: unused `stylesToTailwind`), `templates/index.ts` (1 warning: unused `divider`).

---

## 4. UI/UX Improvements (Phase 4 Evaluation)

1. **Fix Input Icon Collision Across All Forms:** Fixing `.input-base` CSS specificity immediately eliminates the icon overlap on `AuthPage` and `Dashboard` search seen in `01_auth_page.png` and `02_dashboard.png`.
2. **Real Miniature Previews on Dashboard Cards:** Currently `ProjectCard` shows a generic wireframe placeholder regardless of project content. Store or render an actual scaled miniature preview / first-section snapshot so users visually distinguish their projects.
3. **Click-to-Add Fallback in Elements Sidebar:** Requiring drag-and-drop only is awkward on touch devices and small laptops. Adding click-to-insert (or a quick `+` button on element hover) improves accessibility on tablets and mobile.
4. **Auto-Fit Canvas Zoom on Narrow Screens:** When `window.innerWidth < canvasWidth` (e.g., opening a `1180px` desktop design on a tablet or phone), automatically scale the canvas or default `previewMode` to fit cleanly without right-edge text clipping (`09_mobile_editor.png`).
5. **Inline Rich-Text Formatting Bar:** Although `Heading`, `Paragraph`, and `Button` support `contentEditable`, there is no floating inline toolbar for bold/italic/underline/link on selected text, nor inline editing for `Card` titles, `Navbar` brand logos, or `Footer` copyright.
6. **Toast Notification System:** Save failures, copy-to-clipboard confirmations, template replacements, and delete operations currently rely on silent catches or inline button swaps instead of clean toast feedback.
7. **Project Name Visibility on Mobile Toolbar:** Adjust mobile Toolbar flex layout so essential actions don't squeeze the project title down to a single letter (`"A"` in `09_mobile_editor.png`).

---

## 5. Missing Website Builder Capabilities (Phase 3 Evaluation)

Expected in modern commercial builders (Framer / Webflow) but currently missing:
1. **Direct Drag-and-Drop into Columns & Reordering Between Nested Containers** (currently limited to empty-column quick-add buttons).
2. **Visual Box-Handle Resizing on Canvas** (resize handles on width/height corners for images, videos, 3D models, spacers, containers).
3. **Rich-Text Inline Formatting** (Bold, Italic, Highlight, Inline Links — note `@tiptap/*` is already installed in `package.json` but unused).
4. **Element Alignment & Quick Positioning Tools** (Center horizontally, Fill container, Hug content, Sticky header, Z-Index layering UI).
5. **Reusable Components / Symbols** (save a customized Navbar/Footer once and sync updates across all pages).
6. **Stock Media Library (Unsplash / Pexels Search)** inside `AssetsTab` + **Custom `.glb` 3D File Upload** for `model3d`.
7. **Functional Form Submission Backend** (`POST /api/forms/:projectId` + Dashboard Leads Inbox so published Contact Forms capture real submissions instead of failing `method="post"` on `/live/:slug`).
8. **Per-Page SEO & Custom Code Editor** UI (`page.meta.title`, `description`, `keywords`, favicon, and `project.settings.globalStyles` currently have no editor UI!).
9. **Custom Published Slug UI** (publishing currently hardcodes `project._id` as slug instead of letting users pick `/live/my-brand`).
10. **Hover / Pressed State Style Editor** (beyond preset `.wc-hover-*` classes, e.g., custom button hover color).

---

## 6. Performance Improvements

1. **Remove 8 Unused `@tiptap/*` Packages (`client/package.json`):** `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/pm`, and 5 extensions are installed in dependencies without a single import—removing or lazy-loading them cleans up dependency weight and install times.
2. **Code-Split Export & Template Chunks (`dist/assets/index-*.js` is `662.93 kB`):** `vite build` warns about chunks exceeding `500 kB`. Dynamically import `jszip` / `exportEngine.ts` only when the user clicks Export or Publish, and split `TEMPLATES` / `ThreeD` assets for faster initial load.
3. **Optimize `ElementRenderer` Store Access:** `ElementRenderer` reads `useEditorStore.getState()` inside container renders; passing selection/update callbacks from parent or subscribing cleanly avoids unnecessary stale closures.
4. **Avoid Base64 Images in Project JSON:** Storing images via `POST /api/assets/upload` (disk/object storage URLs) rather than base64 strings keeps MongoDB documents small and auto-save payloads fast.
5. **Debounce Inspector Slider Updates & History:** Dragging sliders in `Transforms3DPanel` or `ColorInput` triggers synchronous full-tree React re-renders and marks `isDirty` on every pixel move; batching/throttling prevents sluggishness on large pages.

---

## 7. Security Improvements

1. **Stored XSS in `exportEngine.ts` & `ElementRenderer.tsx` (`CRITICAL` for Live/Exported Sites):**
   - `heading.content` and `paragraph.content` are rendered via `dangerouslySetInnerHTML` in React and raw-interpolated into HTML (`<p${attrs}>${el.content}</p>`) without DOMPurify / HTML sanitization.
   - `html` custom element allows arbitrary `<script>` tags inside `ElementRenderer` and exported pages.
   - In `exportEngine.ts`, `button.text`, `navbar.logo`, `card`, `pricing`, and `iframe src` attributes inside `elementToJsx` are not sanitized.
   - **Fix:** Sanitize rich text with `DOMPurify` before rendering or exporting, and validate all URLs (`http:`, `https:`, relative `/`, `#`) with `escapeAttr`.
2. **Hardcoded Fallback JWT Secret (`server/src/middleware/auth.ts` & `routes/auth.ts`):**
   - Falls back to `'dev-secret-change-in-production'` if `JWT_SECRET` is unset. Enforce a strong startup check failing fast in production if `JWT_SECRET` is missing.
3. **Slug Collision / Overwrite Risk on `POST /api/projects/:id/publish`:**
   - `ProjectSchema.publishedSlug` is indexed but not `unique`, and publish endpoint does not verify whether another user already owns a requested `slug`. Add unique index and ownership collision check (`409 Conflict`).
4. **No Password Reset / Token Revocation / Account Deletion / Email Validation Hardening:**
   - Add `express-validator` (already installed in `server/package.json` but unused!) on auth & project endpoints, plus proper MIME/magic-byte verification for uploaded files (notably SVG upload `image/svg+xml` in `assets.ts` can carry embedded `<script>` XSS payloads unless sanitized or served with `Content-Disposition: attachment`).

---

## 8. Architecture Improvements

1. **Unify HTTP Client (`AiPanel.tsx` → `api/index.ts`):** Consolidate all network calls through Axios with centralized error handling, loading state, and 401 refresh/redirect handling.
2. **Introduce Client-Side Routing (`react-router-dom` or URL state sync):** Support `/login`, `/dashboard`, `/templates`, `/editor/:projectId` so browser back/forward navigation and page refreshes preserve user context.
3. **Add Automated Test Suite (Vitest + Supertest + Playwright):** Zero unit, integration, or E2E test scripts currently exist in `client/package.json` or `server/package.json`.
4. **Persist `theme` & `responsiveStyles` Uniformly Across Sections + Elements:** Ensure both `Section` and `WebElement` share the same responsive breakpoint cascade and MongoDB persistence schema.
5. **Clean Up Dead Code & State Synchronization:** Fix `App.tsx` `useEffect` cascading `setState` warnings and remove unused functions (`stylesToTailwind`, `accentBg`, `divider`) flagged by `oxlint`.

---

## 9. Recommended New Features

1. **Working Form Submissions & Leads Inbox:** Wire published `<form>` elements to `POST /api/forms/:projectId` and display submitted leads inside a Dashboard "Leads" tab.
2. **SEO & Meta Tag Inspector + Custom Slug Publishing Modal:** Allow users to configure page `<title>`, `description`, OpenGraph image, favicon, and custom `/live/:slug` directly in Editor.
3. **Stock Photo & 3D Asset Browser:** Built-in Unsplash image search + curated GLB 3D model library inside `AssetsTab`.
4. **Reusable Section Blocks & Global Symbols:** Save custom Header/Footer/CTA blocks to reuse across pages with linked updates.
5. **Visual Resize Handles & Floating Rich-Text Bar:** Direct canvas corner resizing and inline typography formatting (integrating or removing unused TipTap packages cleanly).

---

## Phase 6: Prioritized Development Roadmap

### Phase 1: Critical Fixes (Immediate Stability)
1. **Fix MongoDB `theme` Persistence** (`server/src/models/Project.ts`, `routes/projects.ts`) — `BUG-C1`.
2. **Fix Live Site `helmet()` CSP** so external images, fonts, `<model-viewer>`, and inline scripts load on `/live/:slug` — `BUG-C2`.
3. **Fix Undo/Redo History Stack** (`pushHistory` post-mutation / tip preservation + synchronous section+element add) — `BUG-C3`.
4. **Extract `SpacingInput` & `SidebarContent` Outside Render** to fix input focus loss on keystroke — `BUG-C4`.
5. **Fix `threeDStudioTemplate` Broken `srcdoc` Quotes** (or switch hero hologram to native `model3d` `interactive-crystal`) — `BUG-C5`.
6. **Wrap `.input-base` & Base Utilities in `@layer components`** in `index.css` to fix icon overlaps — `BUG-M1`.

### Phase 2: Core Functionality & Persistence
1. **URL Routing (`/editor/:id`) & Demo Mode `localStorage` Persistence** (`App.tsx`, `Dashboard.tsx`, `editorStore.ts`) — `BUG-M2`.
2. **AI Generator Demo Mode Support & Unified `api/index.ts` Client** (`AiPanel.tsx`, `routes/ai.ts`) — `BUG-M2`, `BUG-m6`.
3. **Persistent Asset Uploads** (`AssetsTab` → `POST /api/assets/upload` + `GET`/`DELETE /api/assets`, move asset state to store) — `BUG-M3`, `BUG-m1`.
4. **Fix `exportEngine.ts` Bugs** (gallery duplicate `style=`, `interactive-crystal` export, multi-page live publishing, JSX escaping + `custom-elements.d.ts`) — `BUG-M4`.
5. **Honest Error Handling in `Editor.tsx` `handleSave`** + remove `publishedHtml` from auto-save payload — `BUG-M5`.
6. **True Drag-and-Drop Inside Nested Columns/Containers** (`Canvas.tsx`, `ElementRenderer.tsx`) — `BUG-M7`.

### Phase 3: UI/UX & Responsive Polish
1. **Responsive Mobile Navbar Collapse / Wrap** in `ElementRenderer` and `exportEngine` — `BUG-M6`.
2. **Auto-Fit Canvas Zoom on Small Viewports & Mobile Toolbar Layout** — `BUG-m4`, `BUG-m5`.
3. **Live Google Fonts Loader in Editor** (`TypographyPanel` + `ThemePanel` font previews) — `BUG-m3`.
4. **Section Inspector Controls** (rename, delete, duplicate, responsive overrides) & Toast Notification System — `BUG-m7`.
5. **Click-to-Add Component Support & Inline Card/Navbar/Footer Editing**.

### Phase 4: Advanced Builder Features
1. **SEO & Meta Settings Panel + Custom Publish Slug Picker**.
2. **Functional Contact Form Endpoint & Dashboard Leads Inbox**.
3. **Visual Canvas Resize Handles + Rich-Text Inline Toolbar** (either wire `@tiptap/*` or remove unused packages).
4. **Stock Image Search & Reusable Global Components (Header/Footer Sync)**.

### Phase 5: Production Readiness, Security & QA
1. **XSS Sanitization (`DOMPurify`)** across inline editing, Custom HTML blocks, SVG uploads, and exported code.
2. **Input Validation (`express-validator`) & Strict Production `JWT_SECRET` Enforcement + Unique Slug Collision Checks**.
3. **Code-Splitting (`lazy` load `exportEngine` & `TEMPLATES`)** to bring main client bundle under `500 kB`.
4. **Automated CI Test Suite**: Add backend integration tests (Vitest/Supertest), unit tests for `editorStore` & `exportEngine`, and Playwright E2E regression tests covering all 23 user flows.

---

**Ready for your review.** Let me know if you approve proceeding with **Phase 1: Critical Fixes** (or specific phases/items), and I will begin implementing and verifying them step by step.
