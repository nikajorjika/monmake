# AI Image Enhancer — Claude Code Project Guidelines

## Project Overview

This is an AI-powered image enhancement web application (Phase 1 MVP). Users upload an image, choose a transformation action, spend credits, and receive a processed downloadable result.

The product must feel like a **premium AI creative studio** — not a SaaS dashboard, not a default shadcn app.

**Working directory:** `/Users/nika/projects/money-maker`
**Roadmap:** See `ROADMAP.md` for user stories and implementation order.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Laravel 13 (PHP 8.3) |
| Frontend | React + Inertia.js |
| Styling | Tailwind CSS v4 |
| UI Primitives | shadcn/ui (heavily customized — see UI rules) |
| Auth | Laravel Fortify (already scaffolded) |
| Queues | Laravel Queues (database driver for MVP) |
| Storage | Laravel Filesystem / S3-compatible object storage |
| Testing | Pest v4 |

---

## Architecture Decisions

### Authentication
Laravel Fortify is already included in the starter kit. Auth is **in scope**. Every credit and image generation record is tied to an authenticated user.

### Credit System
The credit system is **real and database-backed** — not mocked. What is mocked (deferred to Phase 2) is the *credit purchase flow* (Stripe). For Phase 1, users receive 10 starter credits on registration.

### Queue Driver
Use `database` queue driver for MVP (no Redis required). Jobs can be migrated to Redis later.

### File Storage
Use Laravel's `Storage` facade with a configurable disk. Default to `local` for dev, `s3` for production. Never store file paths as full URLs — store relative paths and resolve at read time.

---

## Domain Models

### User
Standard Fortify/starter kit user. Extended with:
- `credits` (integer, default: 10) — current spendable balance

### ImageGeneration
Tracks the full lifecycle of one image transformation request.

```
id                  ulid, primary key
user_id             FK → users
original_path       string — relative storage path
processed_path      string|null — relative storage path, set on completion
action_type         enum: enhance | make_professional
status              enum: pending | processing | completed | failed
error_message       string|null — last error for debugging
credits_used        integer — credits deducted for this job
attempts            integer, default: 0 — job retry tracking
created_at
updated_at
```

### CreditTransaction
Immutable audit log of every credit change. Never update or delete rows.

```
id                  ulid, primary key
user_id             FK → users
amount              integer — absolute value (always positive)
direction           enum: debit | credit
reason              string — human-readable label (e.g. "enhance_action", "starter_grant")
reference_type      string|null — morphable model type (e.g. "ImageGeneration")
reference_id        string|null — morphable model id
created_at
```

> No `updated_at` on CreditTransaction — records are immutable.

---

## Backend Conventions

### Controllers
- Keep controllers thin. Delegate business logic to dedicated service classes or actions.
- Use Form Requests for validation.
- Return Inertia responses from web controllers.

### Credit Logic
Always wrap credit deduction in a database transaction:
1. Lock the user row (`lockForUpdate`)
2. Check balance >= cost
3. Deduct from `users.credits`
4. Insert a `CreditTransactions` record (direction: debit)
5. Create the `ImageGeneration` record with `status: pending`
6. Dispatch the job

If any step fails, roll back the entire transaction. Credits are only deducted when the job is **accepted**, not when it completes.

### Jobs
Single job class: `App\Jobs\ProcessImageGeneration`

Responsibilities:
- Load the `ImageGeneration` record
- Set status → `processing`, increment `attempts`
- Call the external AI provider
- On success: store result, set status → `completed`, persist `processed_path`
- On failure: set status → `failed`, persist `error_message`, do not refund credits in Phase 1

### AI Provider
Wrap the AI provider call behind an interface:
```php
interface ImageProcessorInterface {
    public function process(string $imagePath, string $action): string; // returns processed file path
}
```
Bind a concrete implementation in a service provider. This makes swapping providers trivial.

### File Storage
- Uploaded originals: `images/originals/{user_id}/{ulid}.{ext}`
- Processed results: `images/processed/{user_id}/{ulid}.{ext}`
- Always use `Storage::disk(config('filesystems.default'))`

### Migrations
- Use ULIDs for all primary keys (`$table->ulid('id')->primary()`)
- Add indexes on `user_id` and `status` on `image_generations`

---

## Frontend Conventions

### Page Structure
This is a **single-screen experience**. There is one main page (`/`) that transitions through states:

1. **Idle** — upload surface + action selector
2. **Ready** — image previewed, action selected, Generate CTA active
3. **Processing** — locked UI, animated loader
4. **Result** — processed image displayed, download + start-over actions

Manage this with a local React state machine (simple string: `'idle' | 'ready' | 'processing' | 'result' | 'error'`).

### Inertia Data Flow
- Page props: `{ user: { credits: number }, latestGeneration?: ImageGeneration }`
- Use `router.post()` for generation submission
- Poll for status updates using `router.reload({ only: ['latestGeneration'] })` every 2 seconds while in `processing` state

### Custom Component Naming
Build these custom wrapper components — do not use raw shadcn components directly in pages:

| Component | Purpose |
|---|---|
| `AppShell` | Root layout wrapper, dark background, brand positioning |
| `HeroCanvas` | Full-screen centered composition container |
| `UploadSurface` | Drag-and-drop + click upload zone with preview |
| `ActionPill` | Selectable transformation chip with cost and description |
| `CreditBadge` | Current balance display, subtle, always visible |
| `GenerateButton` | Primary CTA, luminous accent style |
| `ProcessingState` | Animated loading state overlay |
| `ResultFrame` | Completed image display with download action |

### State and Props
- TypeScript strict mode is on — type all props
- Co-locate component types with component files
- No `any` types

---

## UI/UX Rules

These are **non-negotiable** for this product. The visual identity is a primary deliverable.

### DO
- Dark near-black background (`#0a0a0f` range)
- Dark graphite panel surfaces (`#111118` range)
- Cool blue/electric accent for selected states and CTAs (use sparingly)
- Large, light-weight headings that carry visual weight
- Generous whitespace — the interface should breathe
- Soft glow on hover and selected states (box-shadow, not border)
- Smooth fade and scale transitions (150–300ms, ease-out)
- Shimmer/pulse loading states
- Rounded large panels (`rounded-2xl` or `rounded-3xl`)
- Subtle ambient texture or faint grid on background (CSS only, no images)

### DO NOT
- Do not use default shadcn card styles (no white/light backgrounds, no default borders)
- Do not use default shadcn button variants without heavy overrides
- Do not use dashboard/admin layout patterns (sidebars, breadcrumbs, data tables)
- Do not use more than 2 accent colors total
- Do not use bouncy/spring animations
- Do not crowd the interface — if something feels like too many elements, remove one
- Do not use light mode — dark mode only for MVP
- Do not use generic SaaS typography scales

### Typography
- Headings: large scale, weight 300–400, letter-spacing slightly wide
- Body/labels: weight 400, muted gray (`text-gray-400` range)
- Limit text on screen — copy should be product-like and brief

### Tailwind Config
Extend the theme with custom CSS variables for:
- `--color-surface-1`: main background
- `--color-surface-2`: panel background
- `--color-accent`: primary glow/highlight color
- `--color-accent-muted`: 30% opacity accent for borders/hover

---

## Copy Guidelines

Match these tones:

| Context | Good | Bad |
|---|---|---|
| Action labels | "Enhance your image" | "Apply Enhancement Filter" |
| CTA | "Generate" | "Submit and Process" |
| Loading | "Processing your result..." | "Your image is being processed by our AI system" |
| Error | "Something went wrong. Try again." | "Error code 500: Processing failed" |
| Empty state | "Upload an image to begin" | "No image has been selected yet" |

---

## What Is Out of Scope for Phase 1

Do not implement or scaffold these — they create complexity with no current value:

- Stripe / credit purchase flow
- Image history gallery page
- Before/after comparison slider (optional stretch only if < 30 min effort)
- Multiple AI model selection
- Social sharing
- Admin panel
- Email notifications
- Image editing tools
- Clothing / try-on features (not relevant to this product)

---

## Testing

- Use Pest for all tests
- Feature tests for: credit deduction flow, upload validation, job dispatch, status polling
- Unit tests for: `ImageProcessorInterface` implementations (use fake/mock), credit transaction logic
- Do not test UI rendering — test behavior and data flow
- Run tests with `composer test`

---

## Environment Variables Required

```env
# AI Provider (configure when integrating)
AI_PROVIDER_KEY=
AI_PROVIDER_URL=

# Storage
FILESYSTEM_DISK=local  # or s3

# Queue
QUEUE_CONNECTION=database
```

---

## Deployment Notes (Day 3)

- Run `php artisan optimize` before deploying (already in `post-update-cmd`)
- Ensure queue worker is running (`php artisan queue:work`)
- Ensure storage is linked (`php artisan storage:link`)
- Check `APP_ENV=production` and `APP_DEBUG=false`
