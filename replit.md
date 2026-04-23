# Real Food Festival - Trader Portal

## Overview

This is a multi-role web application designed to streamline the management of food festival markets. It serves traders, festival organisers, and on-site market managers by providing tools for document compliance, market scheduling, stall booking, real-time messaging, and operational checklists. The project aims to enhance efficiency for all stakeholders involved in running and participating in food festivals.

## User Preferences

Preferred communication style: Simple, everyday language.

## Development Rules

### File Size Limits
- No single file may exceed 400 lines. If a file is approaching this limit, split it by domain/responsibility before it gets there.
- This applies to all layers: storage, routes, pages, components, and schema.

### Storage Layer Structure
- Storage must be split into domain-specific files under `server/storage/` (e.g., `server/storage/traders.ts`, `server/storage/markets.ts`).
- Each file exports its own focused interface and implementation.
- An `index.ts` file re-exports everything and composes interfaces if needed.
- Mirror the route file structure — if there's a `routes/traders.ts`, there should be a `storage/traders.ts`.

### Frontend Page Structure
- Large pages must be broken into smaller components. Extract repeated patterns, form sections, tab contents, and data tables into their own component files.
- Page components in `client/src/pages/` should primarily handle layout and data fetching. Heavy UI logic should live in extracted components.

### Matching Layers
- Routes, storage, and services should follow the same domain grouping. If a domain has its own route file, it should have its own storage file and service file (if business logic is needed).

### Things the Agent Must NEVER Do Without Explicit Permission
- Delete or remove any existing feature or functionality.
- Change the authentication or login flow.
- Reduce security in any way (remove validation, weaken rate limiting, relax RLS policies, etc.).
- Change the database schema in ways that could break existing data (dropping columns, changing types).
- Make any change that could negatively impact the app or its security.

### Design Consistency
- All new UI must follow the existing color theme: cream/off-white backgrounds (`40 30% 98%`), deep forest green primary (`140 35% 25%`), harvest gold accents. Reference `client/src/index.css` for the full theme variables.
- All new UI must match the existing component style — use the existing shadcn/ui components from `client/src/components/ui/` rather than creating custom alternatives.
- All new UI must be mobile-first and fully responsive. Follow the existing patterns: 44px minimum tap targets, bottom-sheet dialogs on mobile, safe-area insets, no hover-only interactions.

### Code Organization
- Business logic that spans multiple storage domains belongs in `server/services/`, not inside storage or route files.
- Route files should be thin — validate input, call storage/services, return response. No complex logic in routes.
- Shared helpers, types, and constants go in `shared/` or the appropriate `utils/` directory.

### Before Building
- Always check the existing codebase for similar patterns before creating something new. Follow established conventions.
- If a new feature needs a new database table, define it in `shared/schema.ts` with insert schema, insert type, and select type.
- Add RLS policies for any new table that contains tenant-scoped (trader-specific) data.

## System Architecture

### PWA Support
- **Manifest**: `client/public/manifest.json` — app name, theme color, icons
- **Service Worker**: `client/public/sw.js` — network-first caching for static assets, push notification handling (push + notificationclick events)
- **Registration**: Service worker registered in `client/src/main.tsx` on window load; disabled when running inside Capacitor native shell
- **Meta Tags**: Apple PWA meta tags and theme-color in `client/index.html`

### Capacitor (Native Mobile App)
- **Config**: `capacitor.config.ts` — app ID `uk.co.realfoodfestival.traders`, web dir `dist/public`. Reads `CAP_SERVER_URL` / `CAP_ENV` at build time so the same codebase can target production (`https://app.realfoodfestival.co.uk`), staging, or a custom dev tunnel.
- **Platforms**: iOS (`ios/`, marketing v1.1.0 build 2) and Android (`android/`, versionCode 2 / versionName 1.1.0)
- **Plugins**: `@capacitor/preferences`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/camera`, `@capacitor/push-notifications`, `@capacitor/keyboard`, `@capacitor/haptics`, `@capacitor/app`, `@capacitor/network`, `@capacitor/filesystem`, `@capacitor/share`
- **Platform Detection**: `client/src/lib/capacitor.ts` — every native code path feature-detects via `isNativePlatform()` so the web app remains the source of truth
- **Native Helpers**: `client/src/lib/nativeCamera.ts` (camera/gallery → `File`), `client/src/lib/nativeShare.ts` (share + haptics), `client/src/hooks/useCapacitorBridge.ts` (status bar / Android back button / keyboard insets), `client/src/hooks/useNativePush.ts` (APNs/FCM registration); mounted globally via `<NativeBridge />` in `App.tsx`
- **Camera**: Document upload (`DocumentReviewDialog`) and Site Diary photo capture (create + edit) show "Take Photo" / "Choose from Gallery" buttons on native, fall back to file input on web
- **Token Persistence**: `client/src/lib/capacitorStorage.ts` — saves/restores auth tokens via Capacitor Preferences so users stay logged in between app launches
- **PWA Banner**: Automatically hidden when running inside Capacitor native shell (`usePwaInstall` hook checks `isNativePlatform()`)
- **Service Worker**: Disabled inside Capacitor WebView (files served from local filesystem)
- **Permissions**: Camera/photo library/notifications declared with human-readable strings in `Info.plist` and `AndroidManifest.xml`; Android also enables `adjustResize` for keyboard and registers an HTTPS deep-link intent filter for `app.realfoodfestival.co.uk`
- **Brand Assets**: Source artwork in `resources/icon.png` and `resources/splash.png`; regenerate per-platform assets with `npx capacitor-assets generate --assetPath resources`
- **Build Workflow**: `npm run cap:build` (build + sync), `npm run cap:open:ios` / `npm run cap:open:android`. Full submission guide at `docs/mobile-app-build.md`.
- **Status Bar**: Configured for dark content on `#1a3a2a` background; viewport already uses `viewport-fit=cover` for safe area insets
- **Splash Screen**: Dark green background (#1a3a2a) with white spinner, full-screen immersive

### Push Notifications (Web + Native)
- **Web (VAPID)**: Keys in `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT`; subscriptions stored in `push_subscriptions`
- **Native (APNs/FCM)**: Capacitor `@capacitor/push-notifications` registers on app launch and POSTs the device token to `/api/push/native-register`; tokens stored in `device_push_tokens` (with `platform` ios/android). Server delivery uses the **FCM HTTP v1 API** authenticated via a Firebase service account, gated on `FIREBASE_SERVICE_ACCOUNT_JSON` (or `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`) — silent no-op with a single startup warning when unset. `sendPushToTrader` / `sendPushToAllStaff` fan out to both web and native subscribers in parallel.
- **Schema**: `push_subscriptions` (web) + `device_push_tokens` (native)
- **Push Service**: `server/services/pushNotifications.ts` — `sendPushToTrader(traderId, title, body, url?)` and `sendPushToAllStaff(title, body, url?)`
- **Trader Push**: Fires on ALL trader notification types (messages, document approvals/rejections, market invitations, etc.) via `createTraderNotification` hook
- **Organiser Push**: Fires ONLY for new messages from traders and new trader registrations via `createOrganiserNotification` hook
- **Frontend Hook**: `client/src/hooks/usePushNotifications.ts` — auto-subscribes users 3s after layout mount, requests permission if needed
- **API Routes**: `GET /api/push/vapid-key`, `POST /api/push/subscribe`, `DELETE /api/push/unsubscribe` (ownership-scoped)
- **CSP**: `connect-src` updated to allow push service endpoints (Mozilla, Google FCM, Windows)

### Scalability (200 concurrent users)
- **Database Pool**: 50 max connections with utilization monitoring (warns at 80%)
- **File Uploads**: Disk-based staging via `/tmp` with concurrent upload semaphore (max 5 simultaneous)
- **OpenAI Document Parsing**: In-process queue with max 5 concurrent AI calls, exponential backoff retry
- **Socket.IO**: Per-user connection limit (max 3), tuned ping timeout/interval (20s/25s)
- **Auth0 Management API**: All calls wrapped with exponential backoff retry (3 attempts)
- **Resend Email**: All sends wrapped with retry logic covering both thrown errors and returned errors
- **Cache**: LRU eviction with 500-entry max size, hit/miss metrics
- **Database Indexes**: Composite indexes on `siteDiaryEntries(marketId, createdAt)`, `traderCheckIns(checkInDate)`, `gearRequests(marketId, createdAt)`
- **Health Endpoint**: `/health` reports pool stats, cache stats, WebSocket connections, uptime, and memory usage

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter with React.lazy code splitting for all page components
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui built on Radix UI
- **Styling**: Tailwind CSS v4 with CSS variables
- **Build Tool**: Vite

### Backend
- **Runtime**: Node.js with Express
- **Language**: TypeScript
- **API Pattern**: RESTful JSON endpoints (`/api/*`)
- **Real-time**: Socket.io WebSocket server for live updates
- **Development**: Vite dev server proxied through Express

### WebSocket Live Sync
The application uses Socket.io for real-time updates. WebSocket connections require session authentication — unauthenticated connections are rejected. Authenticated users are placed in role-based rooms: traders join `trader_{entityId}`, staff/organisers join `staff`. All events are emitted to targeted rooms using `io.to()` instead of global broadcasts, ensuring traders only receive events about their own data. The session middleware is exported from `server/auth.ts` as `sessionMiddleware` and shared with Socket.io's `io.use()` middleware in `server/index.ts`.

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Schema**: Defined in `shared/schema.ts`
- **Migrations**: Drizzle Kit + custom SQL migrations in `server/migrations/`
- **Connection Pooling**: `server/db.ts` configured with max 20 connections, 30s idle timeout, 5s connection timeout
- **Indexes**: ~46 indexes across all tables covering foreign keys, WHERE clause columns, and JOIN conditions. Every FK column and frequently filtered column is indexed.
- **Query Caching**: `server/cache.ts` provides in-memory TTL cache for expensive queries (market categories 300s, notification counts 30s, document stats 60s, activity log count 60s). Cache is invalidated on relevant mutations.
- **Pagination**: All list endpoints support `?limit=N&offset=N` query params, capped at 100 items max per page. Internal callers (exports, duplicate checks) can bypass pagination by omitting params.
- **N+1 Prevention**: Multi-step queries (getCategoriesForTrader, getMarketsForTrader, getAcceptedMarketsForTrader, getRelevantMarketsForTrader, getInductionsByTraderId) use JOINs instead of sequential queries. getDocumentStats uses single COUNT with FILTER. upsertTraderCheck uses ON CONFLICT DO UPDATE. getComplianceMap returns per-trader compliance summary (hasExpired, expiredCount, approvedCount, totalCount) in a single bulk query, used by the organiser trader matrix.
- **Column Selection**: List endpoints (getAllTradersForList, getAllTraderApplicationsForList) select only essential columns to reduce payload size.

### Row-Level Security (RLS)
PostgreSQL RLS is enabled as a second layer of defense beneath application-level middleware. A limited `app_user` database role (non-superuser, no BYPASSRLS) is used via `SET LOCAL ROLE app_user` within per-request transactions, ensuring RLS policies are enforced even though the pool connects as `postgres`.

**Architecture** (`server/rls.ts`):
- Uses Node.js `AsyncLocalStorage` to provide per-request scoped database clients
- Express middleware (`rlsMiddleware`) wraps authenticated API requests in a transaction with `SET LOCAL ROLE app_user` and sets `app.current_user_role` and `app.current_user_id` session variables
- `server/db.ts` exports `getDb()` which returns the RLS-scoped client if available, falling back to the default pool
- `server/storage.ts` uses `getDb()` for all queries, making RLS transparent
- Background services (scheduler, seed) use the default `db` directly, bypassing RLS as intended

**RLS-Protected Tables** (23 tables with FORCE ROW LEVEL SECURITY):
- `traders` — trader sees only own row; anon SELECT+UPDATE (for invite acceptance)
- `compliance_documents` — scoped by `trader_id`
- `trader_staff` — scoped by `trader_id`
- `staff_inductions` — scoped via `staff_id` → `trader_staff.trader_id`
- `conversation_threads` — scoped by `trader_id`
- `conversation_messages` — scoped via `thread_id` → `conversation_threads.trader_id`
- `trader_notifications` — scoped by `trader_id`
- `trader_category_access` — scoped by `trader_id`
- `trader_market_invitations` — scoped by `trader_id`
- `trader_interest_requests` — scoped by `trader_id`
- `trader_messages` — scoped by `trader_id`
- `trader_check_ins` — scoped by `trader_id`
- `trader_checks` — scoped by `trader_id`
- `scorecard_feedback` — scoped by `trader_id`
- `scorecard_notes` — scoped by `trader_id`
- `markets` — traders scoped to accepted invitations/categories; anon SELECT (for public listing)
- `market_categories` — traders read-only
- `stalls` — traders read only assigned stalls
- `trader_applications` — staff/service only; anon INSERT+SELECT (for registration)
- `site_diary_entries` — staff/service only
- `market_photos` — staff/service only
- `daily_summaries` — staff/service only
- `security_audit_logs` — staff read-only, service full access

**Policy Structure**: Each table has staff + role-specific policies:
1. **Staff policy** — allows all operations when `app.current_user_role` is `organiser`, `market_manager`, or `service`
2. **Trader policy** — allows operations only when the row's `trader_id` matches `app.current_user_id`
3. **Anonymous policy** (select tables) — allows specific operations when `app.current_user_role` is empty (unauthenticated requests via public routes)

**Migration**: `server/migrations/add-rls-policies.sql` — creates the `app_user` role, grants permissions, enables RLS, and defines all policies. Run via `psql $DATABASE_URL -f server/migrations/add-rls-policies.sql`.

### File Storage
- **Provider**: Replit Object Storage (Google Cloud Storage via `@google-cloud/storage`)
- **Client**: `server/objectStorage.ts` wraps the GCS client with `uploadBuffer`, `downloadToBuffer`, `streamToResponse`, `deleteObject` utilities
- **Upload Flow**: Files are received via multer (memory storage), validated for type/size, then uploaded to Object Storage. Database stores `/objects/uploads/{uuid}.{ext}` paths.
- **Serving**: Auth-gated `GET /objects/*` route in `server/index.ts` streams files from Object Storage with trader ownership checks
- **Document Parser**: `server/services/documentParser.ts` downloads files from Object Storage to temp directory for PDF-to-image conversion
- **Venue Documents**: Market categories (venues) support three document types uploaded via `POST /api/market-categories/:id/upload-document`: `market_manual`, `code_of_conduct`, and `floorplan`. Each stores a URL and filename in the `market_categories` table. Deletion via `DELETE /api/market-categories/:id/document/:documentType`.
- **Migration**: `server/migrations/migrateUploads.ts` runs on startup, migrating any remaining `/uploads/` paths in the database to Object Storage
- **Integration Files**: `server/replit_integrations/object_storage/` contains the blueprint boilerplate (ACL, presigned URL routes, React components)

### Route Modularization
API routes are organized into domain-specific modules under `server/routes/`:
- `auth.ts` — setup, login, activity logs, password verification
- `traders.ts` — trader CRUD, search, compliance status, exports, notes
- `markets.ts` — market categories, markets CRUD, category access, stalls, market documents
- `notifications.ts` — push subscriptions, organiser & trader notifications
- `invitations.ts` — market invitations, interest requests (CRUD + accept/reject)
- `trader-staff.ts` — trader staff members and inductions
- `calendar-events.ts` — custom calendar events CRUD, recurrence expansion, exclude-date, delete-future
- `messaging.ts` — message templates, messages, conversations, broadcasts, booking summaries
- `applications.ts` — trader applications (CRUD, duplicates, approve, status)
- `documents.ts` — compliance documents (upload, review, parse, confirm, expiry alerts)
- `market-manager.ts` — check-ins, incidents, diary, checklists, daily summaries, summary data
- `staff-members.ts` — staff member CRUD, invite flows (staff + trader)
- `scorecard.ts` — scorecard feedback/notes/summary, trader checks, issues, shift sign-ins
- `shared.ts` — shared helpers (paginationSchema, isTraderRole, denyAccess, withAutoStatus, hasExpiredDocuments, logActivity, upload, documentConfirmSchema)

The main `server/routes.ts` is a thin orchestrator that imports and calls all `register*Routes()` functions.

Note: `staff-members.ts` handles organiser-level staff members (users who log into the admin portal), while `trader-staff.ts` handles trader employees (staff that traders manage within their own team). These are intentionally separate domains.

### Component Extraction (Refactored)
Large page components have been split into focused sub-components:
- **OrganiserTraderDetail** (1,137 lines): Uses `TraderDetailContext` pattern; 8 domain files in `trader-detail/`
- **OrganiserEvents** (1,414 lines): 6 dialogs extracted to `events/EventDialogs.tsx` (~645 lines)
- **Waitlist** (803 lines): Details + invite dialogs extracted to `waitlist/WaitlistDialogs.tsx` (~799 lines)
- **BulkMessaging** (794 lines): Inbox tab extracted to `messaging/BulkMessagingInbox.tsx` (~423 lines); 5 dialogs extracted to `messaging/BulkMessagingDialogs.tsx` (~265 lines)
- **Registration forms**: Shared `ContactFields` and `InvoiceFields` in `trader/registration/` used by both `Register.tsx` and `CraftRegister.tsx`

### Key Design Patterns
- **Shared Types**: Centralized schema definitions for client and server.
- **Storage Interface**: Abstracted database operations — `server/storage.ts` defines `IStorage` and delegates to 7 domain modules in `server/storage/` (trader, market, messaging, notification, compliance, operations, scorecard, system).
- **Layout Components**: Role-specific layouts for consistent UI and navigation.
- **Error Boundary**: Global React error boundary (`client/src/components/ErrorBoundary.tsx`) wraps the app to catch render crashes and show a friendly fallback UI.
- **Toast Error Notifications**: All data-fetching catch blocks show user-facing toast notifications (destructive variant) instead of silently logging errors.
- **Route Authorization**: All API routes protected with role-based middleware (`requiresAuth`, `requireStaff`, `requireOrganiser`). Public routes: `/api/auth/*`, `/api/staff-invite/:token` (rate-limited), `/api/trader-invite/:token` (rate-limited), `/api/trader-applications` POST (rate-limited). All URL parameters (`:id`, `:traderId`, `:marketId`, `:threadId`, `:categoryId`, `:staffId`, `:token`, etc.) are validated via `validateParams()` middleware with strict UUID or hex-token format schemas before reaching storage queries.
- **Trader Data Isolation**: `enforceTraderScope` middleware ensures traders can only access their own data via URL params. Inline ownership checks on resource-by-ID routes (staff, inductions, invitations, documents, messages, notifications, conversations, interest requests) verify the resource belongs to the requesting trader. POST routes enforce `body.traderId` matches session. PATCH routes strip `traderId`/`marketId`/`staffId` from the body when the user is a trader to prevent cross-tenant data reassignment. Scorecards and trader-checks are staff-only. Uploaded files are served through an auth-gated route (`/objects/*`) that verifies trader ownership via Object Storage. Invite GET routes return only the fields needed for the UI (no PII, no internal IDs, no tokens).
- **PATCH Validation**: All PATCH routes validate input with Zod `.partial()` schemas, returning 400 with details on validation failure.
- **Input Validation & Sanitization** (`server/validation.ts`): All API endpoints use Zod schemas for request body, params, and query validation. XSS sanitization via the `xss` package strips HTML tags from all user-submitted text before storage (`sanitizeString`, `sanitizeObject`). Drizzle-Zod insert schemas enforce max lengths (emails 254, names 200, content 5000-10000 chars), format patterns (`.email()`, `.url()`), and enum constraints. File uploads check both extension and MIME type. A global `zodErrorHandler` middleware returns consistent 400 errors for validation failures. JSON body size limited to 1MB. Upload filenames validated with safe character regex.
- **Security Headers** (`server/index.ts`): Comprehensive security headers applied globally to all responses via early Express middleware:
  - `Content-Security-Policy` with per-request cryptographic nonce (production uses `'nonce-{random}'`; development relaxes to `'unsafe-inline' 'unsafe-eval'` for Vite HMR). Allows Google Fonts, WebSocket connections, and external images.
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: geolocation=(), microphone=(), camera=()`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains` (set when request arrives over HTTPS)
  - `X-Powered-By` disabled
  - HTTP-to-HTTPS redirect via `x-forwarded-proto` header check (Replit terminates TLS at proxy)
  - In production, `server/static.ts` injects the CSP nonce into HTML `<script>` tags before serving
- **Rate Limiting** (`server/rateLimit.ts`): Tiered rate limiting using `express-rate-limit` applied across all API endpoints:
  - **General**: 100 requests/minute per IP on all `/api/*` routes (organisers whitelisted)
  - **Authentication**: 5 attempts per 15 minutes per IP+email on login, setup, invite acceptance routes
  - **File Uploads**: 5 uploads/minute per user on document/photo upload endpoints
  - **Expensive Operations**: 10 requests/minute per user on AI parsing, exports, bulk messaging, duplicate detection
  - **Re-authentication**: 5 attempts per 15 minutes per IP+email on password verification routes
  - **Invite Token Validation**: 15 requests per 15 minutes per IP on staff/trader invite token lookup endpoints
  - **Trader Applications**: 5 submissions per 15 minutes per IP on public application endpoint
  - Returns 429 with `Retry-After` header and JSON error message. Violations logged with IP, user, role, and path.
- **CSRF Protection** (`server/csrf.ts`): Double-submit cookie CSRF protection using `csrf-csrf` package on all state-changing (POST/PATCH/DELETE) endpoints for authenticated users. CSRF token fetched via `GET /api/csrf-token` and sent in `x-csrf-token` header. Public/unauthenticated endpoints (login, setup, application submission, invite acceptance) are exempt. Frontend `apiRequest()` helper automatically fetches and includes CSRF tokens with retry on token expiry.
- **Email Enumeration Prevention**: Public trader application endpoint (`POST /api/trader-applications`) returns identical 201 response whether or not the email is already in use, preventing attackers from determining registered emails. Confirmation emails only sent for genuinely new applications.
- **Invite Token Redaction**: Resend-invite endpoints (`POST /api/staff-members/:id/resend-invite` and `POST /api/traders/:traderId/resend-invite`) no longer return raw invite tokens in responses. Dedicated invite-link endpoints (`POST /api/staff-members/:id/invite-link` and `POST /api/traders/:traderId/invite-link`) return tokens on demand for "Copy Link" functionality.
- **Socket.IO CORS**: WebSocket CORS restricted to allowed origins via `ALLOWED_ORIGINS` env var (comma-separated), Replit deployment domains (auto-derived), and localhost in development. Wildcard origin (`*`) is no longer permitted.
- **Accessibility**: All icon-only buttons have descriptive `aria-label` attributes.
- **Mobile Optimization**: Touch-friendly UI with 44px minimum tap targets on buttons/inputs/icon buttons, mobile-first bottom-sheet dialogs, safe-area inset support for notched devices, always-visible action buttons on photo cards (no hover dependency), tap-to-open popovers replacing hover tooltips on stall maps, sidebar auto-close on navigation for all portals, and optimized image loading for mobile bandwidth.

### Trader Issue Photos & Issue Log
The `trader_issue_photos` table stores photos attached to trader notes or scorecard notes, linked via `traderNoteId` and `scorecardNoteId`. Photos are stored in object storage via the existing upload pipeline. The `market_incidents` table has an optional `traderId` field allowing incidents to be linked to specific traders. The organiser trader detail page includes an "Issue Log" tab that displays a unified chronological timeline of all trader notes, scorecard notes, and linked incidents — each with photo thumbnails, severity badges, and author info. The timeline is filterable by type (warning, complaint, equipment, safety, etc.). Managers can upload photos to notes, view them full-size, and delete individual photos with confirmation.

### Category-Based Market Access
A category-based permission model allows traders to access markets associated with specific venue brands (e.g., "Canopy Market"). Organisers grant access at the brand level, and traders can then view and request spots at events under those categories.

### Organiser Notifications
A real-time notification system alerts organisers to messages, new applications, document updates, and system alerts from traders, stored in `organiser_notifications` and displayed in the UI.

### Trader Notifications
A real-time notification system informs traders about new messages from organisers, document approval/rejection statuses, and outcomes of market interest requests. These are stored in `trader_notifications` and displayed via a UI bell icon.

### Trader Profile Features
Traders manage a comprehensive profile including business description, logo, website, social media links, food specialization, dietary options, contact information, and operational requirements (stall size, power, water, gas, vehicle dimensions).

### Trader Onboarding Flow
1. Trader registers interest via a public form (no login required)
2. Organiser reviews interest requests in the organiser portal
3. On approval, trader receives a branded Real Food Festival invite email
4. Trader clicks the invite link (`/trader-invite/:token`), reviews pre-filled info, and sets a password
5. Auth0 account is created, trader can log in to their portal
6. Traders table has `auth0UserId`, `inviteToken`, and `inviteStatus` fields for tracking

### Interest Request & Invitation System
Traders register interest in markets. Organisers review these requests, and upon acceptance, assign a stall and generate an invitation. Traders then submit specific market-day details (products, arrival time, assigned staff members, special requests) via the invitation. Staff selection is restricted to team members who have completed induction for the market's category — this is enforced both in the UI and server-side. The "Stall Booking" page has two tabs: "Invites" (pending/accepted/declined invitations) and "My Bookings" (accepted invitations shown as confirmed bookings). The `assignedStaffIds` text array column on `trader_market_invitations` stores which staff members are assigned to a market.

### Document Expiry Notification System
A daily background scheduler checks all compliance documents for approaching expiry dates. Notifications are sent to both traders and organisers at 30 days, 7 days before expiry, and on the expiry day itself. Expired documents are automatically marked with status 'expired'. Alert tracking fields (alert_30_day_sent, alert_7_day_sent, alert_expired_sent) prevent duplicate notifications. When a document is re-uploaded or its expiry date is updated, these flags are reset. Traders with any expired documents are blocked from being booked into events. Document cards display faint orange for documents expiring within 30 days and faint red for expired documents across trader, organiser, and market manager views.

### Conversation Messaging
The threaded conversation system (`conversation_threads` + `conversation_messages`) supports communication between organisers and traders. Each organiser message stores a `senderName` (nullable text column) so that when multiple organisers participate in a thread, their name is displayed on each message. The frontend falls back to "Organiser" for older messages without a sender name.

### Booking Summary Feature
Organisers can send consolidated booking summaries to traders as in-app messages. This can be done for individual traders or in bulk for a chosen date range, detailing market name, date, location, time, and stall number for each booking.

### Authentication & Role-Based Access
- **Provider**: Auth0 (session-based Resource Owner Password Grant — no redirects, keeps branded login page)
- **Session Storage**: PostgreSQL via `connect-pg-simple`
- **Session Cookie**: `connect.sid` — `HttpOnly`, `Secure`, `SameSite=Lax` (or `None` on Replit), 12-hour expiration. Logout clears cookie with matching options.
- **Session Data**: Includes `role` ("organiser" | "market_manager" | "trader") and `entityId` (staff member or trader ID). No passwords, API keys, or sensitive PII stored in session.
- **Routes**: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/forgot-password`, `/api/auth/reset-password` (POST + GET /:token)
- **Password Reset**: Custom branded flow via Resend (not Auth0 default email). Generates a `password_reset_tokens` record with 1-hour expiry, sends branded email matching invite email style, user resets password on `/reset-password/:token` page, and password is updated via Auth0 Management API.
- **Frontend**: `useAuth` hook (`client/src/hooks/useAuth.ts`) provides `isAuthenticated`, `user`, `role`, `login()`, `logout()`
- **Middleware** (`server/auth.ts`): `requiresAuth`, `requireOrganiser`, `requireStaff`, `requireTrader`
- **Portal Access**:
  - Organisers → organiser portal + market manager portal
  - Market Managers → market manager portal only
  - Traders → trader portal only (scoped to own data)
- **Login Flow**: Single login page (no role tabs); server determines role from Auth0 user ID lookup and returns `redirectTo`
- **Auth0 Management API**: Used via `server/auth0Management.ts` to create users when staff/traders accept invitations
- **Re-authentication**: High-impact actions (e.g., market cancellation) require organisers to re-enter their Auth0 password for identity confirmation, with rate limiting (5 attempts per 15 minutes)
- **Configuration**: All Auth0 credentials (AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET) stored as Replit secrets
- **Environment Validation**: `server/env.ts` validates all required env vars (DATABASE_URL, AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET) at startup with clear error messages

### Email (Resend)
- **Integration**: Resend via Replit connector
- **Utility**: `server/resend.ts` provides `sendStaffInviteEmail()`, `sendTraderInviteEmail()`, `sendPasswordResetEmail()`, and `getUncachableResendClient()`
- **Usage**: Automatically sends branded Real Food Festival emails when organisers add staff members, approve trader applications, or when users request a password reset
- **Branding**: Deep forest green header, harvest gold CTA button, cream background, RFF logo

### Staffing System
Organisers can invite employees and freelancers via the Staffing section (`/organiser/staffing`). Staff members are created with a unique invite token and an invite email is sent via Resend. The recipient clicks the link (`/staff-invite/:token`) to set their password and complete their profile (name, phone, address, next of kin). An Auth0 account is created for them during profile completion. Each staff member is assigned a role: **Market Manager** (access to market manager portal only) or **Organiser** (access to organiser portal). Organisers have three granular permission toggles: approve/reject documents, approve/reject waitlist, and create/cancel markets. The `staff_members` table stores all details including invite status, permissions, and `auth0_user_id`. Zod validation on PATCH endpoints prevents privilege escalation via API.

### Market Manual & Code of Conduct
Organisers can upload a Market Manual and Code of Conduct document (PDF, DOC, JPG, PNG) for each market category. These are stored as files in the `uploads/` directory with URLs saved in the `market_categories` table (`market_manual_url`, `market_manual_file_name`, `code_of_conduct_url`, `code_of_conduct_file_name`). Upload/replace/delete controls are available directly on each market card in the organiser Markets page. Traders see these documents on their Schedule page (as badges on market cards) and on the Market Details/Logistics page (as a dedicated "Market Documents" card). Documents open in a new tab.

### Emergency Contact Information
Emergency contacts, key locations, and quick reference data are stored at the market category level as JSONB columns (`emergency_contacts`, `key_locations`, `quick_reference`) on the `market_categories` table. When organisers create or edit a market category, a collapsible "Emergency Contact Information" section provides inputs for 6 emergency contacts (name, role, phone), 6 key locations (name, location details), and quick reference info (assembly point, evacuation signal, all-clear signal). This data automatically applies to all events created under that category. The Market Manager portal's Emergency Procedures page fetches this data via `GET /api/markets/:marketId/emergency-info`, which looks up the market's parent category. Default fallback values are shown if no data has been configured.

### Activity Log
An activity log tracks every significant action across the platform and is visible only to organisers via a slide-out sidebar panel in the organiser portal. Logged actions include: market creation/cancellation, invitation sent, interest request accepted/rejected, document uploaded/approved/rejected, application approved, and messages sent. Data is stored in the `activity_logs` table and fetched via `GET /api/activity-logs`. The sidebar auto-refreshes every 15 seconds. Each entry shows an icon, description, and timestamp.

### Trader Schedule Visibility
Traders see only markets relevant to them on the Schedule page — markets where they have an invitation (pending, accepted, or declined). This is fetched via `GET /api/markets/trader/:traderId/relevant`. Organisers continue to see all markets.

### Trader Tagging System
When organisers approve or save traders to the repository from the waitlist, a tagging dialog appears. Organisers select a primary tag (Produce, Food, or Crafts) and then multi-select sub-category tags specific to that primary tag. Tag constants are defined in `shared/tagConstants.ts`. Tags are stored as `primaryTag` (text) and `subTags` (JSON string) on both the `traders` and `trader_applications` tables. When approving from the repository tab, existing tags are pre-populated in the dialog.

### Organiser Daily Summaries View
Organisers can view all submitted daily summaries via `/organiser/daily-summaries`. Summaries are grouped by market name and show attendance breakdown (on time / late / no show), opening/closing checklist status, incident counts, highlights, issues, and manager notes. Data is fetched via `GET /api/daily-summaries` which joins `daily_summaries` with `markets` to include market name and date.

### Market Manager Attendance Tracking
The market manager daily summary page shows a full individual trader attendance list sourced from accepted invitations. Each trader shows their name, stall number, check-in status (On Time / Late / No Show / Expected), and check-in time. This uses the `attendanceList` field from the summary-data API endpoint.

### Trader Scorecard System
A comprehensive scorecard system that provides at-a-glance trader performance metrics for organisers. Scorecards are visible to organisers only (not traders). Five key categories are tracked:
- **Attendance** — auto-calculated from check-in data (on time / late / no show rates)
- **Document Compliance** — auto-calculated from compliance document status (approved / expired)
- **Attitude/Professionalism** — rated by market managers and organisers (1-5 stars)
- **Stall Presentation** — rated by market managers and organisers (1-5 stars)
- **Following Market Rules** — rated by market managers and organisers (1-5 stars)

Market managers can submit optional feedback via a "Feedback" button on the trader check-in page. Organisers can submit feedback and add typed notes (General, Positive, Warning, Complaint) from the scorecard detail view. An overall score (out of 5) is computed by averaging all available category scores. Data is stored in `scorecard_feedback` and `scorecard_notes` tables. Scorecard list view at `/organiser/scorecards` with drill-down detail at `/organiser/scorecards/:traderId`.

### Unified Checklists (Per-Category Templates)
Organisers configure all checklist templates from a single page (`/organiser/checklists`) with a market category selector and three collapsible sections: H&S, Opening, and Closing. Each market category can have its own template variation; if no category-specific template exists, the default template is used. Templates are stored in `hs_checklist_template` and `site_checks_template` DB tables with an optional `category_id` FK. API endpoints accept `?categoryId=` query param. Market managers automatically see the correct per-category template for their market's category (with fallback to defaults). Checklist History (`/organiser/checklist-history`) uses dynamic template labels instead of hardcoded ones.

### Site Checklist (Combined Opening & Closing)
Opening and Closing checklists are combined into a single page (`/market-manager/:marketId/checklist`) with two collapsible sections. The Opening section covers access, utilities, facilities, site, and safety checks. The Closing section includes a Today's Summary stats dashboard (traders attended, capacity, incidents) plus traders, utilities, facilities, site, security, and admin checks. Old routes (`/opening`, `/closing`) redirect to the combined page. Component: `SiteChecklist.tsx`. Market managers automatically see the per-category template for their market's category. Note: The Site Photos feature has been removed from the Market Manager portal (page, navigation, API endpoints, and all UI references).

### Shift Sign In/Out
Market managers can manually sign themselves in and out to start/end their shift. They can also add other personnel (security guards, first aiders, cleaners, etc.) by entering a name and selecting a role. The Shift Sign In/Out page (`/market-manager/:marketId/shift`) shows who is currently on shift and a history of completed shifts. All shift sign-in/out records are included in the Daily Summary page and exported in the PDF report. Data is stored in the `shift_sign_ins` table with fields for person name, role, sign-in/out timestamps, and who recorded the entry. API routes: GET/POST `/api/markets/:marketId/shift-sign-ins`, PATCH `/api/markets/:marketId/shift-sign-ins/:signInId/sign-out`.

### Trader Compliance Checks
Market managers can complete compliance checklists for each trader linked to a market. The system supports two check types:
- **Full Check** (Day 1): Comprehensive checklist covering General checks, Food Hygiene/Safety, High-Risk Food Traders, Gas, Electrical Equipment, Fire Fighting, Low-Risk Food Traders, and Alcohol Traders. Uses Variation B (InteractionFirst) design: button-style Yes/No/NA responses (not radio buttons), collapsible sections with ChevronDown/Right toggles, overall progress bar with clickable category stat tiles that auto-expand and scroll to sections, per-category N/A switch, and hidden-by-default notes that auto-expand on "No" response or via "Add note or photo" toggle. Each check item card includes a photo attachment option (Take Photo / Upload from Gallery).
- **Visual Check** (Day 2+): Once a trader has had a full check submitted at a market, subsequent days show a lighter visual check form. This includes a confirmation checkbox ("I have completed a visual check"), a feedback/notes textarea, and the existing Previous Issues section for follow-up on ongoing issues.
The check type is determined automatically: if a submitted full check exists for the trader at the market, subsequent days default to a visual check. Data is stored in the `trader_checks` table with `check_type` ("full" or "visual"), `check_items` (JSONB, empty for visual), and `visual_check_notes` (text). Forms can be saved as drafts and returned to later, or submitted. Submitted checks appear in the organiser Daily Summaries page under a collapsible "Trader Checks" section with distinct icons (green checkmark for full, blue eye for visual). The day selector passes the selected date to the form via URL query param. Routes: `/market-manager/:marketId/trader-checks` (list), `/market-manager/:marketId/trader-checks/:traderId?date=YYYY-MM-DD` (form), `GET /api/markets/:marketId/trader-checks/:traderId/has-full-check` (check type detection).

### Multi-Day Issue Tracking
For markets spanning multiple days, a dedicated issue tracking system helps market managers track compliance problems across the full duration. When a check is submitted with items marked "No", those items are automatically flagged as open issues in the `trader_check_issues` table. On subsequent days, if the same item passes ("Yes" or "N/A"), the issue is auto-resolved. Key features:
- **Day selector**: Multi-day markets show a day selector on the trader checks list, filtering checks by date
- **Issue badges**: Trader cards display red badges for open issues and orange badges for escalated issues, with cards border-highlighted accordingly
- **Issue filter**: A toggle to show only traders with open/escalated issues, with affected traders sorted to the top
- **Previous Issues section**: On the check form, outstanding issues from previous days are shown at the top with Resolve/Escalate actions and notes
- **Highlighted checklist items**: Items with open issues get amber left borders; escalated items get red borders with status badges
- **Issue History timeline**: A collapsible section showing all issues for a trader at this market, grouped by date
- **API routes**: `GET /api/markets/:marketId/issues` (with optional `?traderId=`), `GET /api/markets/:marketId/issues/summary` (counts per trader), `PATCH /api/markets/:marketId/issues/:issueId` (resolve/escalate/reopen)
- **Issues Dashboard**: embedded as a tab within the Trader Checks page (`/market-manager/:marketId/trader-checks?view=issues`). A toggle at the top switches between "Checklist" and "Issues" views. The `IssuesView` component is exported from `IssuesDashboard.tsx` and accepts a `marketId` prop. The standalone route `/market-manager/:marketId/issues` still works (wraps `IssuesView` in layout). Dashboard stat card and quick action card link to the trader-checks page with `?view=issues` query param. The view toggle syncs with the URL so deep links and browser back/forward work correctly.
- **Inline attendance tracking**: Sign In / Late / No Show buttons appear directly on each trader card in the Trader Checks list for traders with a check-in record that are "expected" or "no-show". Uses the existing `PATCH /api/check-ins/:id` endpoint. Attendance badges (Signed In, Late, No Show) are shown beside trader names. This replaces the need for the separate Trader Check-In page.
- **Multi-day market support**: MarketSelect.tsx uses `isMarketActiveToday()` to check if today falls within a market's date range (`date` to `endDate`), showing active markets under "Today's Markets" for all days they run

### Email Uniqueness
Unique email constraints are enforced at both the database level (unique indexes on `traders.email`, `trader_applications.email`, and `staff_members.email`) and the application level (cross-table `isEmailInUse()` check in storage). All email inserts are normalized to lowercase. Creation routes for staff members, traders, trader applications, and the setup route all validate email uniqueness before inserting, returning 409 with a user-friendly message. Client-side forms (Register, Staffing) parse and display these errors.

### Route Structure
- **Authentication**: `/`, `/login`, `/setup` (one-time first account creation)
- **Trader Portal**: `/dashboard`, `/schedule`, `/documents`, `/messages`, `/profile`
- **Organiser Admin**: `/organiser/*` (includes `/organiser/staffing`, `/organiser/daily-summaries`, `/organiser/scorecards`)
- **Market Manager**: `/market-manager/:marketId/*` (includes `/shift`, `/trader-checks`, `/trader-checks/:traderId`, `/issues`)
- **Staff Invite**: `/staff-invite/:token`
- **Trader Invite**: `/trader-invite/:token`

## External Dependencies

### Database
- **PostgreSQL**
- **Drizzle ORM**
- **connect-pg-simple** (for session storage)

### UI Libraries
- **Radix UI**
- **Recharts**
- **Embla Carousel**
- **date-fns**

### Validation
- **Zod**
- **drizzle-zod**
- **@hookform/resolvers**

### Development Tools
- **Vite**
- **tsx**
- **esbuild**

## Bug Fixes

### db() Function Call Fix (March 2026)
Fixed 18 instances in `server/storage.ts` where `await db` was used instead of `await db()`. Since `db` is a function (wrapper around `getDb()`), omitting the parentheses caused runtime errors (`db.update is not a function`) whenever those storage methods were invoked. Affected methods included `updateTrader`, `searchTraders`, `updateEmployee`, `updateMarketCategory`, `updateMarket`, `updateInvitation`, `updateStall`, `updateMessageTemplate`, `updateMessage`, `markTraderMessagesAsRead`, `markTraderMessageAsDelivered`, `deleteTraderMessage`, `updateTraderApplicationStatus`, `getTraderMessages` (multiple variants), and `updateStaffMember`.