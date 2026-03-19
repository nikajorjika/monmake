# AI Image Enhancer — Phase 2 Roadmap

## Output file: `ROADMAP-PHASE2.md`

Stories are ordered for sequential implementation. Complete each story fully before moving to the next. Each story is self-contained and shippable.

---

## Epic 1: Multi-Tool Backend Foundation

### US-P2-001 — Extend ImageGeneration for Multi-Tool Support
**As a developer**, I want the `image_generations` table extended to support multiple tools and multi-image outputs so that Phase 2 features have a solid data foundation.

**Tasks**
- Add migration: `tool_type` enum column — `enhance | make_professional | headshot | background | outfit` (replaces `action_type` or coexists — align with existing `ActionType` enum)
- Add migration: `variant_count` integer (default 1) — number of output variants expected
- Add migration: `metadata` JSON column (nullable) — stores tool-specific params (e.g. background type, style)
- Create `variants` table migration: `id` (ulid), `image_generation_id` (FK), `processed_path` (string), `sort_order` (integer), `created_at`
- Create `ImageGenerationVariant` Eloquent model with `belongsTo(ImageGeneration::class)`
- Add `hasMany(ImageGenerationVariant::class)` relationship on `ImageGeneration`
- Extend `ActionType` enum (or create `ToolType` enum) with new values: `headshot`, `background`, `outfit`
- Update `creditCost()` method on the enum to return correct costs per tool

**Acceptance Criteria**
- [ ] `sail artisan migrate` runs cleanly on fresh and existing databases
- [ ] `ImageGeneration` has `tool_type`, `variant_count`, `metadata` columns with correct casts
- [ ] `ImageGenerationVariant` model exists with correct relationship
- [ ] `ActionType`/`ToolType` enum returns correct credit costs for all 5 tools
- [ ] Existing Phase 1 tests still pass (no breaking schema changes)

---

### US-P2-002 — Config-Driven Credit Pricing
**As a developer**, I want credit costs for each tool defined in a single config file so that pricing can be updated without touching business logic.

**Tasks**
- Create `config/tools.php`:
  ```php
  return [
      'enhance'          => ['cost' => 1, 'variants' => 1],
      'make_professional'=> ['cost' => 2, 'variants' => 1],
      'headshot'         => ['cost' => 6, 'variants' => 4],
      'background'       => ['cost' => 2, 'variants' => 1],
      'outfit'           => ['cost' => 3, 'variants' => 4],
  ];
  ```
- Update `ActionType`/`ToolType` enum `creditCost()` and `variantCount()` to read from this config
- Update frontend `ACTIONS` array in `app.tsx` to reflect Phase 2 tools and costs (or drive from page props)
- Add `tools` array to Inertia shared data (via `HandleInertiaRequests` middleware) so frontend always has authoritative costs

**Acceptance Criteria**
- [ ] Changing a cost in `config/tools.php` propagates to both backend deduction and frontend display
- [ ] Frontend credit cost display matches backend deduction — no mismatch possible
- [ ] Unit test: `ToolType::headshot->creditCost()` returns value from config
- [ ] Unit test: `ToolType::headshot->variantCount()` returns 4

---

## Epic 2: Job Architecture for Multi-Output

### US-P2-003 — Multi-Image Output Support
**As a developer**, I want the processing pipeline to support generating and storing multiple image variants per generation so that headshots and outfit suggestions can return several results.

**Tasks**
- Refactor `ProcessImageGeneration` job to handle `variant_count > 1`:
  - Loop over AI provider results
  - Store each to `images/processed/{user_id}/{generation_id}/variant_{n}.{ext}`
  - Insert one `ImageGenerationVariant` record per result
- Update `ImageController@result` (or add new endpoint `GET /image/{generation}/variants`) to return all variant paths
- Add `GET /image/{generation}/variant/{variant}` endpoint — streams individual variant file
- Protect all variant endpoints with ownership check (`abort_if(generation->user_id !== auth()->id(), 403)`)

**Acceptance Criteria**
- [ ] Single-variant generations (enhance, make_professional, background) continue to work unchanged
- [ ] Multi-variant generations create correct `image_generation_variants` rows
- [ ] Variant stream endpoint returns correct `Content-Type` based on file extension
- [ ] Ownership enforced on all new endpoints
- [ ] Feature test: multi-variant generation creates correct DB rows and files

---

### US-P2-004 — Per-Tool Job Strategy
**As a developer**, I want processing logic separated by tool type so that each tool's AI interaction can be developed and tested independently.

**Tasks**
- Create strategy interface: `App\Contracts\ImageProcessorStrategy` with `process(ImageGeneration $generation): array` returning array of result file paths
- Create concrete strategies: `EnhanceStrategy`, `MakeProStrategy`, `HeadshotStrategy`, `BackgroundStrategy`, `OutfitStrategy`
- Create `App\Services\ImageProcessorFactory` — resolves correct strategy from `ToolType`
- Update `ProcessImageGeneration` job to use `ImageProcessorFactory` instead of direct AI call
- Bind all strategies in `AppServiceProvider`
- Create stub/fake implementations for local dev (copy original, return N copies for multi-variant)

**Acceptance Criteria**
- [ ] Each strategy is independently unit testable with a fake provider
- [ ] Dispatching a `headshot` generation calls `HeadshotStrategy`
- [ ] Factory throws a meaningful exception for unknown tool types
- [ ] All Phase 1 feature tests still pass
- [ ] Unit test per strategy using the stub/fake implementation

---

## Epic 3: Credit Purchase & Billing Portal

### US-P2-005 — Credit Package Configuration
**As a product owner**, I want credit packages defined in config so that pricing can be updated without code changes.

**Tasks**
- Create `config/credits.php`:
  ```php
  return [
      'packages' => [
          ['id' => 'credits_25',  'credits' => 25,  'price_cents' => 499,  'label' => '25 credits'],
          ['id' => 'credits_60',  'credits' => 60,  'price_cents' => 999,  'label' => '60 credits'],
          ['id' => 'credits_150', 'credits' => 150, 'price_cents' => 1999, 'label' => '150 credits'],
      ],
  ];
  ```
- Add Stripe Price IDs to each package (mapped via env vars: `STRIPE_PRICE_CREDITS_25`, etc.)
- Pass packages to frontend via `HandleInertiaRequests` shared data
- Create `CreditPackage` value object for type-safe passing

**Acceptance Criteria**
- [ ] Adding/removing a package in config is immediately reflected in the frontend purchase UI
- [ ] Each package resolves its Stripe Price ID from env
- [ ] Unit test: package config loads correctly, price IDs resolve

---

### US-P2-006 — Stripe Checkout for Credit Purchase
**As a user**, I want to purchase a credit package via Stripe Checkout so that I can top up my balance when I run out.

**Tasks**
- Install `stripe/stripe-php` via Composer
- Create `BillingController@checkout` (POST `/billing/checkout`):
  - Validate `package_id` against config packages
  - Create Stripe Checkout Session (mode: `payment`, `success_url`, `cancel_url`)
  - Store Stripe `checkout_session_id` on user or in a `pending_purchases` table
  - Return redirect URL to frontend
- Create success page/route (`/billing/success`) — Inertia page showing "Credits added!" confirmation
- Create cancel route (`/billing/cancel`) — returns user to app with no change
- Add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` to `.env.example`
- Protect checkout route with `auth` middleware

**Acceptance Criteria**
- [ ] Clicking "Buy" for a package redirects to Stripe Checkout
- [ ] Cancel returns user to app with no credit change
- [ ] Success URL renders a clear confirmation
- [ ] Invalid `package_id` returns 422
- [ ] Feature test: checkout session creation with mocked Stripe SDK

---

### US-P2-007 — Stripe Webhook: Grant Credits on Payment
**As a developer**, I want Stripe webhooks handled so that credits are granted reliably after payment, even if the user closes the browser.

**Tasks**
- Create `StripeWebhookController@handle` (POST `/stripe/webhook`, exempt from CSRF)
- Verify Stripe webhook signature using `STRIPE_WEBHOOK_SECRET`
- Handle `checkout.session.completed` event:
  - Find user by `client_reference_id` or metadata
  - Resolve credit amount from package ID in session metadata
  - Use `CreditService` to grant credits (add to `users.credits`, insert `CreditTransaction direction=credit, reason=credit_purchase`)
  - Mark purchase as fulfilled (idempotency — check for duplicate webhook delivery)
- Register route in `routes/web.php` (no auth middleware, no CSRF)
- Add idempotency guard: store processed `stripe_event_id` in a `processed_webhook_events` table or cache

**Acceptance Criteria**
- [ ] Webhook with valid signature and correct event grants credits exactly once
- [ ] Duplicate webhook delivery does not double-grant credits
- [ ] Invalid signature returns 400 immediately
- [ ] `CreditTransaction` record created with `reason=credit_purchase`
- [ ] Feature test: simulated webhook payload grants correct credits

---

### US-P2-008 — Credits & Billing UI
**As a user**, I want a clear place to see my credit balance, purchase more credits, and view my transaction history so that I trust the platform and can manage my account.

**Tasks**
- Create `BillingPage` Inertia page (`/billing`):
  - Current balance prominently displayed
  - Credit package cards (from config): credits, price, "Buy" CTA
  - Recent credit transaction history (last 20 rows from `credit_transactions`)
- Add "Get credits" link in `AppShell` (near `CreditBadge`) — visible when credits < threshold or always
- Style package cards: dark surface, accent highlight on hover, price prominent, credits secondary
- Create `CreditHistory` component: simple list — date, reason, ±amount, running context
- `CreditBadge` in `AppShell`: clicking it navigates to `/billing`

**Acceptance Criteria**
- [ ] `/billing` shows correct balance and all available packages
- [ ] "Buy" on a package initiates Stripe Checkout flow
- [ ] Transaction history shows direction (credit/debit), reason, and amount
- [ ] Page matches dark premium visual language — no light backgrounds
- [ ] Mobile-responsive: package cards stack on small screens

---

## Epic 4: AI Headshots

### US-P2-009 — Headshot Job & AI Integration
**As a developer**, I want the `HeadshotStrategy` to call the AI provider, generate multiple portrait variants, and store them so that users receive professional headshot results.

**Tasks**
- Implement `HeadshotStrategy::process()`:
  - Load original image from storage
  - Call AI provider endpoint for portrait generation
  - Request `variant_count` (from config, default 4) outputs
  - Store each to `images/processed/{user_id}/{generation_id}/variant_{n}.png`
  - Return array of stored paths
- Update `ProcessImageGeneration` job to call strategy and persist all variants via `ImageGenerationVariant`
- Implement fake strategy for local dev: duplicate original N times, resize to portrait aspect
- Configure `HeadshotStrategy` provider params in `config/tools.php` (style: professional, format: portrait)

**Acceptance Criteria**
- [ ] Dispatching a headshot generation creates 4 `image_generation_variants` rows on completion
- [ ] Each variant path is correct and file exists in storage
- [ ] Fake strategy works locally with no API key
- [ ] Unit test covers fake strategy with variant count

---

### US-P2-010 — Headshot Result UI (VariantGrid)
**As a user**, I want to see all my headshot variants displayed in a grid so that I can pick my favourite and download it.

**Tasks**
- Create `VariantGrid.tsx` component:
  - Props: `generationId: string`, `variantCount: number`, `onStartOver: () => void`
  - Fetches variant URLs: `GET /image/{generation}/variants` (new endpoint returning array of variant URLs)
  - Displays 2-column grid (or 2×2)
  - Each cell: image fill, hover overlay with Download button
  - Download triggers `GET /image/{generation}/variant/{variant}` with `Content-Disposition: attachment`
- Create `GET /image/{generation}/variants` endpoint returning `{ variants: [{ id, url }] }` (signed/streamed URLs)
- Update `ResultFrame` to branch: single-variant → existing view; multi-variant → `VariantGrid`
- Add subtle "tap to download" hint on mobile

**Acceptance Criteria**
- [ ] After headshot completes, user sees 4 images in a grid
- [ ] Hovering each image shows a download affordance
- [ ] Each image downloads individually
- [ ] Grid is visually premium — consistent spacing, rounded corners, glow on hover
- [ ] Single-variant tools still use existing `ResultFrame` layout (no regression)

---

## Epic 5: Background Changer

### US-P2-011 — Background Changer Job & AI Integration
**As a developer**, I want the `BackgroundStrategy` to accept a background type parameter, segment the subject, and return an image with the new background applied.

**Tasks**
- Define background types in `config/tools.php`: `studio`, `office`, `outdoor`, `abstract`
- `BackgroundStrategy::process()`:
  - Read `background_type` from `ImageGeneration.metadata`
  - Call AI provider with segmentation + background replacement params
  - Store single result to `images/processed/{user_id}/{generation_id}/result.jpg`
  - Return single-element array
- Fake strategy: return original image with a solid color overlay tint per background type
- Update `ProcessImageRequest` to accept optional `metadata.background_type` field (validated against allowed values)
- Update `ImageController@process` to store `metadata` on the generation record

**Acceptance Criteria**
- [ ] `background` generation stores one output variant
- [ ] `metadata.background_type` is persisted and passed to the strategy
- [ ] Invalid background type returns 422
- [ ] Unit test: fake strategy returns one result path per background type
- [ ] Feature test: process endpoint stores metadata correctly

---

### US-P2-012 — BackgroundPicker Component
**As a user**, I want to visually select a background style before generating so that I know what I'm getting.

**Tasks**
- Create `BackgroundPicker.tsx` component:
  - Props: `selected: string | null`, `onSelect: (type: string) => void`, `disabled?: boolean`
  - Renders a row of background option cards: icon/gradient swatch + label
  - Selected state: accent border + subtle glow
  - Options: Studio (neutral gray), Office (warm interior), Outdoor (green/natural), Abstract (gradient)
- Integrate into the tool card in `app.tsx` — only shown when Background Changer tool is active
- Pass `selectedBackground` through to `processGeneration()` API call as `metadata.background_type`
- Update `api.ts` `processGeneration()` to accept optional `metadata` payload

**Acceptance Criteria**
- [ ] BackgroundPicker renders 4 options as visual cards
- [ ] Only one option selectable at a time
- [ ] Selected option passed to API on generate
- [ ] Picker hidden when other tools are selected
- [ ] Disabled state when uploading or processing
- [ ] Mobile: cards wrap or scroll horizontally

---

## Epic 6: Outfit Suggestions

### US-P2-013 — Outfit Job & AI Integration
**As a developer**, I want the `OutfitStrategy` to generate multiple styled outfit suggestions based on the user's photo so that users receive varied, creative results.

**Tasks**
- `OutfitStrategy::process()`:
  - Call AI provider with styling/outfit generation params
  - Request `variant_count` (default 4) outputs
  - Store each to `images/processed/{user_id}/{generation_id}/variant_{n}.jpg`
  - Return array of stored paths
- Fake strategy: return original image with hue-shift filter applied per variant (simulate variety)
- No metadata params needed for MVP (no style selection — rely on AI variety)

**Acceptance Criteria**
- [ ] Dispatching an outfit generation creates 4 variants on completion
- [ ] Fake strategy produces N outputs locally
- [ ] Unit test covers fake strategy

---

### US-P2-014 — Outfit Results UI
**As a user**, I want to see my outfit suggestions in a gallery so that I can browse, compare, and download the ones I like.

**Tasks**
- Reuse `VariantGrid` component from US-P2-010 (no new component needed)
- Ensure grid layout works for 4 portrait-ratio images
- Add subtle "Outfit idea" badge on each cell (optional, accent/muted)
- Verify mobile layout: 2-column grid at all sizes

**Acceptance Criteria**
- [ ] Outfit completion renders VariantGrid with 4 images
- [ ] All download interactions work (same as headshots)
- [ ] No new component needed — VariantGrid is reused correctly

---

## Epic 7: Tool Selector & UI Evolution

### US-P2-015 — ToolSelector Component
**As a user**, I want to browse all available tools as visual cards so that the product feels like an AI creative workspace rather than a single-function tool.

**Tasks**
- Create `ToolSelector.tsx` component:
  - Props: `tools`, `selected`, `onSelect`, `disabled`
  - Renders horizontal scrollable row (mobile) or wrapped grid (desktop) of tool cards
  - Each card: tool name, one-line description, credit cost badge, subtle icon
  - Selected: accent border, slight glow, accent text on name
  - Idle: muted, `border-border/50 bg-surface-2`
  - Hover: `border-border text-foreground`
- Replace `ActionTab` row in `app.tsx` with `ToolSelector`
- Add all 5 tools to the `TOOLS` config array in `app.tsx` (or drive from page props via `config/tools`)

**Acceptance Criteria**
- [ ] All 5 tools appear as selectable cards
- [ ] One tool active at a time; selection is clear
- [ ] Credit cost is visible on each card
- [ ] Cards scroll horizontally on mobile without cutting off
- [ ] Selecting a tool updates the description row and shows relevant sub-UI (BackgroundPicker for background tool)

---

### US-P2-016 — Updated App Page: Multi-Tool Integration
**As a user**, I want the main page to unify all tools in one coherent flow so that switching between tools feels seamless.

**Tasks**
- Update `AuthenticatedTool` in `app.tsx`:
  - Replace `ACTIONS` array with `TOOLS` array (all 5 tools)
  - Integrate `ToolSelector` above the upload surface
  - Show `BackgroundPicker` below upload surface only when `background` tool selected
  - Pass correct `metadata` to `handleGenerate` based on selected tool and sub-options
  - Update credit display to reflect selected tool's cost
  - `VariantGrid` already handled by `ResultFrame` branching (US-P2-010)
- Update `BeforeAfterPlaceholder` left panel: show tool-specific ambient illustration or keep generic (TBD — generic acceptable for MVP)
- Update page title / meta copy: "AI Image Studio" or keep existing

**Acceptance Criteria**
- [ ] All 5 tools selectable and functional end-to-end
- [ ] BackgroundPicker only appears for background tool
- [ ] Credit cost updates correctly when switching tools
- [ ] Enhance and Make Professional still work exactly as in Phase 1 (regression test)
- [ ] Guest landing (`GuestCallToAction`) unchanged

---

## Epic 8: Polish & Deployment

### US-P2-017 — Transitions & Motion Polish
**As a user**, I want smooth transitions between tool selections and result states so that the expanded product still feels premium.

**Tasks**
- `ToolSelector` card selection: `transition-all duration-150 ease-out`
- `BackgroundPicker` appearance/disappearance: fade-in `animate-in fade-in duration-200`
- `VariantGrid` reveal: `animate-in fade-in zoom-in-95 duration-300` (stagger per card with `[animation-delay]`)
- Billing page package cards: hover glow transition
- All transitions ≤ 300ms, ease-out — consistent with Phase 1 motion system

**Acceptance Criteria**
- [ ] No jarring state transitions across all tools
- [ ] VariantGrid images reveal with a pleasant stagger
- [ ] BackgroundPicker slides in/out smoothly
- [ ] No layout shift from any transition

---

### US-P2-018 — Mobile Responsiveness
**As a mobile user**, I want all Phase 2 features to work on my phone so that the full product is usable on any device.

**Tasks**
- `ToolSelector`: horizontal scroll on mobile, no wrapping, full card visible
- `VariantGrid`: 2-column grid at all breakpoints
- `BackgroundPicker`: cards scroll horizontally on small screens
- Billing page packages: single column on mobile, full-width Buy button
- Test at 375px (iPhone SE) and 390px (iPhone 14)

**Acceptance Criteria**
- [ ] All tools selectable on mobile
- [ ] VariantGrid images are large enough to evaluate (min ~40vw each)
- [ ] BackgroundPicker does not overflow
- [ ] Billing page fully usable at 375px
- [ ] All touch targets ≥ 44px

---

### US-P2-019 — Deployment & Smoke Test
**As a developer**, I want Phase 2 deployed and smoke-tested so that all new tools are validated end-to-end.

**Tasks**
- Run `sail artisan migrate --force` on production (new `variants` table + columns)
- Update env: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*` vars
- Register Stripe webhook endpoint in Stripe Dashboard (`/stripe/webhook`)
- Smoke test per tool: upload → select → generate → result
- Smoke test billing: buy smallest package → credits granted → transaction appears
- Verify queue worker handles multi-variant jobs within acceptable time
- Confirm variant endpoints serve files with correct `Content-Type`

**Acceptance Criteria**
- [ ] All 5 tools complete end-to-end in production
- [ ] Credit purchase flow completes and grants credits
- [ ] Duplicate webhook delivery does not double-grant credits (test with Stripe CLI)
- [ ] Variant downloads trigger correct browser download behavior
- [ ] No `APP_DEBUG=true` in production

---

## PRD Gaps Resolved

| Issue | Resolution |
|---|---|
| PRD lists `tool_type` as new field but Phase 1 already has `action_type` | Extend `ActionType` enum with new values, rename to `ToolType` via migration alias for backwards compatibility |
| PRD says "multiple outputs per request" but no variants table defined | Added `image_generation_variants` table for clean multi-output storage |
| Billing/credit purchase missing from PRD | Added as Epic 3 (US-P2-005 through US-P2-008) with Stripe Checkout + webhook |
| "Optional preview before generation" for Background Changer | Deferred — marked nice-to-have, not in Phase 2 scope |
| No Stripe refunds in Phase 2 | Consistent with Phase 1 policy: no refunds on failed jobs in this phase |
| PRD mentions `ProcessEnhanceJob`, `ProcessHeadshotJob` etc as separate classes | Implemented as Strategy pattern instead — one job class, per-tool strategy objects — cleaner and easier to test |
