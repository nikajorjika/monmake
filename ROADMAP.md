# AI Image Enhancer — Phase 1 Roadmap

Stories are ordered for sequential implementation. Complete each story fully before moving to the next. Each story is self-contained and shippable.

---

## Epic 1: Foundation

### US-001 — Design System & Theme Setup
**As a developer**, I want a custom Tailwind theme and base component overrides in place so that every component I build from this point forward uses the correct visual language.

**Tasks**
- Extend `tailwind.config` with custom CSS variables: `--color-surface-1`, `--color-surface-2`, `--color-accent`, `--color-accent-muted`
- Set global `body` background to `--color-surface-1` (near-black `#0a0a0f`)
- Override shadcn CSS variables in `app.css` to match dark premium palette
- Add a subtle CSS grid or noise texture to the base background (CSS only)
- Install and configure a premium font (e.g. Inter or Geist via Google Fonts / npm)
- Set Tailwind dark mode to `class` strategy, apply `dark` class to `<html>`

**Acceptance Criteria**
- [ ] App background is near-black — no white or light surfaces visible anywhere
- [ ] Custom CSS variables resolve correctly in Tailwind utilities
- [ ] Font renders at correct weights (300, 400, 500)
- [ ] No default shadcn/light theme visible

---

### US-002 — Database Schema & Migrations
**As a developer**, I want all Phase 1 database tables created so that the application has a complete data foundation before business logic is written.

**Tasks**
- Add `credits` integer column (default: 10) to `users` table via migration
- Create `image_generations` migration with fields per CLAUDE.md spec (ULID primary key, all status/path fields)
- Create `credit_transactions` migration with fields per CLAUDE.md spec (no `updated_at`)
- Add indexes: `image_generations.user_id`, `image_generations.status`, `credit_transactions.user_id`
- Create Eloquent models: `ImageGeneration`, `CreditTransaction` with correct casts and relationships
- Add `credits()` relationship on `User` model and `imageGenerations()` relationship

**Acceptance Criteria**
- [ ] `php artisan migrate` runs cleanly with no errors
- [ ] All models have correct `$fillable` and `$casts` (status as enum, action_type as enum)
- [ ] `ImageGeneration` belongs to `User`, `CreditTransaction` belongs to `User`
- [ ] `direction` cast to enum: `debit | credit`

---

### US-003 — Credit Grant on Registration
**As a new user**, I want to receive 10 starter credits automatically when I register so that I can immediately use the product without any purchase.

**Tasks**
- Hook into `Registered` event (via `EventServiceProvider` or listener) after user creation
- Set `users.credits = 10`
- Insert a `CreditTransaction` record: `amount=10`, `direction=credit`, `reason=starter_grant`

**Acceptance Criteria**
- [ ] Newly registered user has `credits = 10` in database
- [ ] A `credit_transactions` row exists with `direction=credit`, `reason=starter_grant`
- [ ] Existing users are not affected
- [ ] Feature test covers this flow

---

## Epic 2: App Shell & Layout

### US-004 — AppShell Layout Component
**As a user**, I want a polished, dark full-screen app layout so that the product feels premium from the first render.

**Tasks**
- Create `resources/js/components/AppShell.tsx` as the root layout wrapper
- Dark background fills 100vh minimum
- Logo / brand name top-left (text logo acceptable for MVP)
- `CreditBadge` top-right (component stub acceptable, wired up in US-008)
- No heavy navigation bar — minimal chrome only
- Create `resources/js/pages/App.tsx` as the single Inertia page (route: `/`)
- Register route in `routes/web.php`, protect with `auth` middleware

**Acceptance Criteria**
- [ ] Visiting `/` while authenticated shows the dark shell
- [ ] Visiting `/` while unauthenticated redirects to login
- [ ] Logo top-left, credit area top-right
- [ ] No default Laravel/Inertia starter kit chrome visible (remove if present)
- [ ] Shell renders cleanly at 1280px+ and 375px (mobile)

---

### US-005 — HeroCanvas & Central Composition
**As a user**, I want the main interaction area to feel like an AI studio canvas so that the product communicates premium value immediately.

**Tasks**
- Create `HeroCanvas.tsx` — full-screen centered container for the main interaction zone
- Headline copy: "Transform your image with AI" (large, weight 300, wide tracking)
- Sub-headline: "Upload an image. Choose an action. Get your result." (muted, small)
- Centered vertical layout with generous top padding
- The canvas area should feel intentional and spacious — not a form

**Acceptance Criteria**
- [ ] Headline renders large (text-4xl or larger) with light weight
- [ ] Sub-headline is visually subordinate (muted gray, smaller size)
- [ ] No borders, cards, or panels visible in the default empty state
- [ ] Looks premium at first glance — not like a form or dashboard

---

## Epic 3: Image Upload

### US-006 — UploadSurface Component
**As a user**, I want to upload an image by dragging and dropping or clicking so that starting the flow feels natural and modern.

**Tasks**
- Create `UploadSurface.tsx` with:
  - Large centered drop zone (dashed subtle border, rounded-3xl)
  - Accepts click-to-upload (hidden `<input type="file">`)
  - Drag-over visual state (subtle glow, border highlight)
  - Shows icon and "Drop your image here, or click to upload" copy
  - File type label: "JPG, JPEG, PNG — max 10MB"
- On file select: generate local `URL.createObjectURL()` preview
- Show preview image inside the surface (replace the drop prompt)
- Show "Change image" affordance on preview
- Validate file type client-side (JPG/JPEG/PNG only)
- Show inline error for unsupported type

**Acceptance Criteria**
- [ ] Drag-and-drop works in Chrome and Safari
- [ ] Click to upload opens file picker
- [ ] Preview renders inside the surface after selection
- [ ] Non-image files show a clear error message
- [ ] Files >10MB show a clear error message (client-side check)
- [ ] UI matches dark premium style — no white backgrounds, no default input styles

---

### US-007 — Server-Side Upload & Storage
**As a developer**, I want image uploads validated and stored server-side so that only valid files proceed to processing.

**Tasks**
- Create `StoreImageRequest` Form Request: validates `image` field (mimes: jpg,jpeg,png, max: 10240)
- Create `ImageController@store` (POST `/image`)
- Store original file to `images/originals/{user_id}/{ulid}.{ext}` via `Storage::disk()`
- Create `ImageGeneration` record: `status=pending`, `action_type` not yet set
- Return the new `ImageGeneration` id to the frontend as JSON

**Acceptance Criteria**
- [ ] Valid upload stores file and returns generation id
- [ ] Invalid file type returns 422 with clear error
- [ ] File over 10MB returns 422 with clear error
- [ ] Stored file path is relative (not a full URL)
- [ ] Feature test covers valid and invalid upload cases

---

## Epic 4: Action Selection & Credit Display

### US-008 — ActionPill & CreditBadge Components
**As a user**, I want to see the transformation options and their credit costs clearly so that I understand what I'm choosing before I commit.

**Tasks**
- Create `ActionPill.tsx`:
  - Props: `action`, `label`, `description`, `cost`, `selected`, `onSelect`
  - Idle style: dark graphite surface, muted text
  - Selected style: cool blue glow (box-shadow), accent border, luminous label
  - Cost badge on each pill: "1 credit" / "2 credits"
  - Short description below label (from PRD Section 5.2)
  - Hover: subtle glow transition
- Create `CreditBadge.tsx`:
  - Props: `credits: number`
  - Shows current balance: "12 credits" or similar
  - Restrained — small, top-right, muted unless balance is low
  - Low balance state (< 3 credits): amber/warning tone
- Wire `CreditBadge` into `AppShell` using page prop `user.credits`
- Render two `ActionPill` components below `UploadSurface`:
  - Enhance (1 credit) — "Sharpen, brighten, and clean up your image"
  - Make Professional (2 credits) — "Transform into a polished, professional portrait"

**Acceptance Criteria**
- [ ] Two action pills render below the upload area
- [ ] Selecting a pill gives it a strong visual selected state
- [ ] Only one pill can be selected at a time
- [ ] Credit costs are clearly visible on each pill
- [ ] CreditBadge shows correct balance from page props
- [ ] CreditBadge turns amber when credits < 3

---

### US-009 — Generate Button & Pre-Submit Validation
**As a user**, I want a clear Generate CTA that only activates when I have an image and have chosen an action so that I know when I'm ready to proceed.

**Tasks**
- Create `GenerateButton.tsx`:
  - Disabled state: muted, no glow
  - Active state: cool electric accent, subtle glow, high contrast label
  - Loading state: spinner + "Processing..." text
- Button is disabled unless: image is selected AND action is selected AND user has sufficient credits
- If user clicks Generate with insufficient credits: show inline message "Not enough credits" (do not submit)
- Show selected action's credit cost next to the button: "This will use 2 credits"

**Acceptance Criteria**
- [ ] Button is visually disabled until both image and action are selected
- [ ] Clicking while disabled does nothing (no form submission)
- [ ] Insufficient credits shows clear message without page reload
- [ ] Active button has premium luminous appearance
- [ ] Credit cost confirmation text visible near CTA

---

## Epic 5: Processing Flow

### US-010 — Generation Submit & Job Dispatch
**As a user**, I want my image and chosen action to be submitted and queued for processing so that the AI can begin transforming my image.

**Tasks**
- Add `action_type` to the submission (POST `/image/{generation}/process` or combined with upload)
- Create `CreditService` class with `deduct(User $user, int $amount, string $reason, Model $reference): void`
  - Uses DB transaction + `lockForUpdate` per CLAUDE.md spec
  - Throws `InsufficientCreditsException` if balance < cost
- In controller: validate credits → deduct → update `ImageGeneration.action_type` → set `status=pending` → dispatch `ProcessImageGeneration` job
- Create `ProcessImageGeneration` job (stub — real AI call in US-011)
  - On execute: set `status=processing`, increment `attempts`
  - On success: set `status=completed`
  - On failure: set `status=failed`, log `error_message`

**Acceptance Criteria**
- [ ] Submitting deducts correct credits from `users.credits`
- [ ] `CreditTransaction` record inserted with correct `direction=debit`
- [ ] `InsufficientCreditsException` returns 422 with user-facing message
- [ ] Job is dispatched and visible in `jobs` table
- [ ] Credit deduction is atomic (transaction) — no partial states
- [ ] Feature test covers: success, insufficient credits, invalid action

---

### US-011 — AI Provider Integration
**As a developer**, I want the ProcessImageGeneration job to call an external AI API and store the result so that real image transformations are produced.

**Tasks**
- Create `ImageProcessorInterface` with `process(string $localPath, string $action): string`
- Create a concrete implementation bound in `AppServiceProvider`
- Map `action_type` to provider-specific parameters inside the implementation
- Download/store the provider's result to `images/processed/{user_id}/{ulid}.{ext}`
- Update `ImageGeneration.processed_path` and `status=completed`
- Log provider errors to Laravel log, set `status=failed`, `error_message` to sanitized message
- Create a `FakeImageProcessor` implementation for local dev / testing (returns a copy of the original)
- Bind `FakeImageProcessor` when `AI_PROVIDER_KEY` is not set

**Acceptance Criteria**
- [ ] Job calls provider and stores result file
- [ ] `processed_path` is set on completion
- [ ] Provider failure sets `status=failed` without crashing the queue
- [ ] `FakeImageProcessor` works locally with no API key configured
- [ ] Unit test covers `FakeImageProcessor` behavior

---

### US-012 — Processing State UI & Polling
**As a user**, I want to see an animated loading state while my image is processing so that I know the system is working and the wait feels premium.

**Tasks**
- Create `ProcessingState.tsx` component:
  - Full-surface overlay or centered state
  - Animated shimmer or pulsing glow element
  - Status text: "Processing your result..." (no technical jargon)
  - Optional: show retained thumbnail of uploaded image during wait
- Switch main page to `processing` screen state after Generate is clicked
- Poll `/image/{generation}/status` every 2 seconds using `router.reload({ only: ['latestGeneration'] })`
- Transition to `result` state when `status === 'completed'`
- Transition to `error` state when `status === 'failed'`
- Stop polling on either terminal state

**Acceptance Criteria**
- [ ] Processing state is visually distinct and premium — not a spinner in a white box
- [ ] Polling starts immediately after submit
- [ ] Polling stops when status is `completed` or `failed`
- [ ] No visible page flicker during polling
- [ ] Status endpoint returns only the fields needed (`status`, `processed_path`)

---

## Epic 6: Result & Error States

### US-013 — Result Display & Download
**As a user**, I want to see my processed image and download it so that I can use the result immediately.

**Tasks**
- Create `ResultFrame.tsx`:
  - Displays processed image prominently (large, centered, slightly elevated with shadow)
  - Download button: generates signed/temporary URL, triggers browser download
  - "Enhance another image" / "Start over" button — resets all state to idle
  - Optional stretch: side-by-side before/after if < 30 min effort
- Create a signed URL endpoint: `GET /image/{generation}/download` — returns temporary URL or streams file
- Update page props to include `latestGeneration.processed_url` (temporary signed URL, not raw path)

**Acceptance Criteria**
- [ ] Processed image renders at a large size — feels like a featured result, not a thumbnail
- [ ] Download button triggers file download (not navigation)
- [ ] "Start over" returns screen to idle state with cleared image and selection
- [ ] Download URL is signed/temporary — raw storage paths are never exposed
- [ ] Result frame matches dark premium visual language

---

### US-014 — Error & Failure States
**As a user**, I want to see a clear, calm error message when processing fails so that I trust the product and know what to do next.

**Tasks**
- Create error state in the main page (within existing screen state machine)
- Message: "Something went wrong. Your credits have not been refunded." (Phase 1 — no refund logic)
- Action: "Try again" button — returns to idle state (image cleared)
- Handle `InsufficientCreditsException` inline (before submission, no page needed)
- Handle network errors during polling gracefully (show error state, stop polling)

**Acceptance Criteria**
- [ ] Failed job shows error state, not a broken/empty screen
- [ ] Error copy is calm and brief — not technical
- [ ] "Try again" button works and resets state correctly
- [ ] Insufficient credits never reaches the server without client-side guard

---

## Epic 7: Polish & Deployment

### US-015 — Transitions & Motion Polish
**As a user**, I want smooth, purposeful transitions between states so that the product feels refined and high-quality.

**Tasks**
- Fade-in on page load (AppShell opacity transition)
- Smooth state transitions: idle → ready → processing → result (fade + slight scale)
- Hover glow on `ActionPill` and `GenerateButton`
- Shimmer effect on `ProcessingState`
- Result reveal: fade in + slight scale-up on `ResultFrame`
- All transitions: 150–300ms, ease-out — no bouncy or spring animations

**Acceptance Criteria**
- [ ] All state transitions are smooth — no jarring jumps
- [ ] Hover states on interactive elements have glow/highlight feedback
- [ ] Result reveal feels intentional and premium
- [ ] No animation causes layout shift
- [ ] Motion is subtle — it communicates polish, not playfulness

---

### US-016 — Mobile Responsiveness
**As a mobile user**, I want the core flow to work on my phone so that I can use the product on any device.

**Tasks**
- `UploadSurface` full-width on mobile, adequate touch target
- `ActionPill` stacks vertically on small screens
- `GenerateButton` full-width on mobile
- Typography scales down gracefully (no overflow, no tiny text)
- `ResultFrame` image fills width on mobile
- Test at 375px (iPhone SE) and 390px (iPhone 14)

**Acceptance Criteria**
- [ ] Complete user flow works at 375px width
- [ ] No horizontal scroll
- [ ] All touch targets >= 44px height
- [ ] Typography remains readable at all breakpoints

---

### US-017 — Deployment & Smoke Test
**As a developer**, I want the application deployed and smoke-tested so that real users can validate the product.

**Tasks**
- Set production environment variables (see CLAUDE.md)
- Run `php artisan migrate --force` on production database
- Ensure queue worker is running
- Run `php artisan storage:link`
- Run `php artisan optimize` (already in `post-update-cmd`)
- Smoke test: register → upload → select action → generate → download result
- Confirm queue worker processes jobs within reasonable time
- Confirm failures surface correctly (test with `FakeImageProcessor` failure mode)

**Acceptance Criteria**
- [ ] Full happy-path flow works end-to-end in production
- [ ] Queue processes jobs and completes within 30 seconds
- [ ] Failed jobs show correct error state to user
- [ ] No `APP_DEBUG=true` in production
- [ ] Storage is not publicly browsable (signed URLs only)

---

## PRD Inconsistencies Resolved

| Issue | Resolution |
|---|---|
| "Mocked credit system" in scope vs. "credits stored in database" in Section 5.3 | Credit system is **real and DB-backed**. "Mocked" referred only to the payment/purchase flow being deferred. |
| "Local auth only if included in starter kit" — ambiguous | Auth **is** in scope. `laravel/fortify` is already installed. Every resource is user-scoped. |
| `CreditTransaction.direction` had no defined values | Defined as enum: `debit \| credit` |
| "Try-on / clothing fitting" in out-of-scope section | Removed — this belongs to a different product and is not relevant here |
| `ImageGeneration` had no retry tracking field | Added `attempts` integer field for job retry visibility |
| No mention of signed URLs for processed image delivery | Added signed URL requirement — raw storage paths must never be exposed in API responses |
