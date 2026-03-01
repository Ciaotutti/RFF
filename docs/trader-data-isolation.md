# Trader Data Isolation — Security Reference

This document explains how the platform enforces data isolation between traders. The goal is that no trader can access, view, or modify another trader's data — even by inspecting network requests in browser developer tools. Below is a breakdown of every layer of protection, how they work, and where they are implemented.

---

## Table of Contents

1. [Roles and Access Levels](#1-roles-and-access-levels)
2. [Authentication Helpers](#2-authentication-helpers)
3. [How API Routes Are Protected](#3-how-api-routes-are-protected)
4. [What Traders CAN See](#4-what-traders-can-see)
5. [What Traders CANNOT See](#5-what-traders-cannot-see)
6. [Developer Tools — What Shows Up in the Network Tab](#6-developer-tools--what-shows-up-in-the-network-tab)
7. [WebSocket (Real-Time) Isolation](#7-websocket-real-time-isolation)
8. [Uploaded File Access Control](#8-uploaded-file-access-control)
9. [Mutation Protection — Preventing Cross-Tenant Writes](#9-mutation-protection--preventing-cross-tenant-writes)
10. [Stall Layout Anonymisation](#10-stall-layout-anonymisation)
11. [Summary Table](#11-summary-table)

---

## 1. Roles and Access Levels

The platform has three roles, each with different access:

| Role | Who | Access Level |
|------|-----|-------------|
| **organiser** | Platform owner/admin | Full access to everything |
| **market_manager** | Staff who manage markets | Access to all trader data for management purposes |
| **trader** | Business operators at markets | Access to **only their own data** |

The key principle: **traders are fully sandboxed**. They operate in their own bubble and have zero visibility into other traders.

---

## 2. Authentication Helpers

Several helper functions enforce access control. They fall into two groups: **shared middleware** (exported from `server/auth.ts` and used as Express middleware on routes) and **route-local utilities** (defined in `server/routes.ts` for use inside individual handlers).

### Shared Middleware (from `server/auth.ts`)

#### `requiresAuth`
The most basic check. Verifies the user has a valid session (is logged in). Used on every route that isn't public.

```
If no session exists → 401 "Not authenticated"
If session exists → allow through
```

#### `requireStaff`
Only allows organisers and market managers. Traders are blocked.

```
If role is "organiser" or "market_manager" → allow through
If role is "trader" → 403 "Access denied. Staff access required."
```

#### `requireOrganiser`
Only allows organisers. Even market managers are blocked.

```
If role is "organiser" → allow through
Everyone else → 403 "Access denied. Organiser access required."
```

#### `requireTrader`
Only allows traders. Staff and organisers are blocked. Used on trader-specific flows.

```
If role is "trader" → allow through
Everyone else → 403 "Access denied. Trader access required."
```

#### `enforceTraderScope(paramName)`
This is the most important helper for trader isolation. It checks the URL parameter (like `:traderId`) and ensures it matches the logged-in trader's own ID. Staff and organisers pass through freely (they need to manage any trader).

```
If user is not a trader → allow through (staff can view any trader)
If URL param matches the trader's own ID → allow through
If URL param is a DIFFERENT trader's ID → 403 "Access denied"
```

**Example:** If Trader A (ID: `abc123`) tries to call `/api/documents/trader/xyz789`, the middleware catches the mismatch and blocks it. Trader A can only call `/api/documents/trader/abc123`.

### Route-Local Utilities (defined in `server/routes.ts`)

#### `isTraderRole(req)`
A simple check that returns `true` if the logged-in user is a trader. Used inside route handlers for conditional logic — for example, deciding whether to sanitise response data before sending it back.

#### `denyAccess(res)`
A convenience function that sends a 403 response. Used when manual ownership checks fail inside route handlers.

### A Note on Public Routes

A small number of routes are intentionally public (no auth required): login, registration, setup-check, and trader application submission. These don't return any existing trader data — they either accept new input or return session info for the current user only.

---

## 3. How API Routes Are Protected

Authenticated API routes use one of four protection patterns. (A small number of public routes — login, registration, setup check, trader application submission — are intentionally unauthenticated and don't return existing trader data.)

### Pattern 1: Staff-Only Routes
Routes that traders cannot access at all. These use `requireStaff` or `requireOrganiser`.

**Examples:**
- `GET /api/traders` — list all traders (staff only)
- `GET /api/traders/search/:query` — search traders (staff only)
- `GET /api/traders/export/xlsx` — export trader data (organiser only)
- `GET /api/trader-applications` — view applications (organiser only)
- `POST /api/stalls` — create stalls (staff only)
- `DELETE /api/stalls/:id` — delete stalls (staff only)

A trader calling any of these routes receives a 403 error. The response contains no data.

### Pattern 2: URL-Scoped Routes (enforceTraderScope)
Routes where the trader's own ID is in the URL. The middleware ensures the URL ID matches the session.

**28 routes use this pattern, including:**
- `GET /api/traders/:id` — view own profile
- `GET /api/documents/trader/:traderId` — view own documents
- `GET /api/trader-messages/:traderId` — view own messages
- `GET /api/conversations/trader/:traderId` — view own conversations
- `GET /api/trader-notifications/:traderId` — view own notifications
- `GET /api/invitations/trader/:traderId` — view own invitations
- `GET /api/booking-summary/preview/:traderId` — view own booking summary

If Trader A tries to substitute Trader B's ID into any of these URLs, they get a 403.

### Pattern 3: Ownership-Checked Routes
Routes where the resource ID (not trader ID) is in the URL. The handler fetches the resource first, then checks if the trader owns it.

**Examples:**
- `GET /api/documents/:id` — fetches the document, checks `traderId` matches
- `PATCH /api/employees/:id` — fetches the employee, checks `traderId` matches
- `DELETE /api/employees/:id` — fetches the employee, checks `traderId` matches
- `GET /api/conversations/:threadId/messages` — fetches the thread, checks `traderId` matches
- `PATCH /api/invitations/:id` — fetches the invitation, checks `traderId` matches

```
1. Fetch the resource from the database
2. If the resource's traderId !== logged-in trader's ID → 403
3. Otherwise → return the data
```

### Pattern 4: Body-Checked Routes
POST routes where the trader sends their ID in the request body. The handler verifies the body's `traderId` matches the session.

**Examples:**
- `POST /api/employees` — body must contain the trader's own ID
- `POST /api/interest-requests` — body must contain the trader's own ID
- `POST /api/documents/upload` — body must contain the trader's own ID
- `POST /api/conversations` — body must contain the trader's own ID

```
If body.traderId !== session.user.entityId → 403
```

---

## 4. What Traders CAN See

These are the data types a trader has legitimate access to:

| Data | Why |
|------|-----|
| Their own profile (business name, contact info) | It's their own data |
| Their own documents (insurance, licences) | Uploaded by them |
| Their own employees and staff | Created by them |
| Their own stall assignments (with their name) | They need to know where they're placed |
| Their own messages and conversations | Direct communication with organisers |
| Their own notifications | System alerts for them |
| Their own invitations and interest requests | Market participation management |
| Their own booking summary | Overview of their bookings |
| Market details (name, date, location) | They need to know about markets they attend |
| Market broadcasts/announcements | Organisational messages sent to all traders |
| Market documents (site plans, rules) | Operational documents they need to follow |
| Emergency information | Safety-critical information |
| Stall layouts (positions, sizes, status) | They can see the map, but not who else is where |

---

## 5. What Traders CANNOT See

These data types are completely invisible to traders:

| Data | How It's Blocked |
|------|-----------------|
| Other traders' IDs | Stripped from stall data; not included in any trader-accessible response |
| Other traders' names | Stripped from stall data; not in broadcasts/market data |
| Other traders' email addresses | Only in trader profile (scoped to own), invite routes return limited fields |
| Other traders' phone numbers | Same as above |
| Other traders' documents | `enforceTraderScope` on document routes |
| Other traders' employees/staff | `enforceTraderScope` on employee/staff routes |
| Other traders' messages/conversations | `enforceTraderScope` and ownership checks |
| Other traders' notifications | `enforceTraderScope` on notification routes |
| Other traders' invitations | `enforceTraderScope` on invitation routes |
| Other traders' booking summaries | `enforceTraderScope` on booking routes |
| The full trader list | `requireStaff` on `/api/traders` |
| Trader search results | `requireStaff` on `/api/traders/search` |
| Trader applications | `requireOrganiser` on application routes |
| Trader notes and scorecards | `requireStaff` on these routes |
| Other traders' uploaded files | Auth-gated file serving with ownership checks |

---

## 6. Developer Tools — What Shows Up in the Network Tab

This is the critical question: if a trader opens Chrome DevTools and inspects every network request, what can they see?

### API Responses (Network > XHR/Fetch)

**Their own data — visible (expected):**
```json
GET /api/traders/abc123
→ { "id": "abc123", "businessName": "Pizza Palace", "email": "trader@example.com", ... }
```

**Stall layout — anonymised:**
```json
GET /api/stalls/category/cat001
→ [
    { "id": "s1", "number": "A1", "status": "booked", "traderId": "abc123", "traderName": "Pizza Palace" },
    { "id": "s2", "number": "A2", "status": "booked", "traderId": null, "traderName": null },
    { "id": "s3", "number": "A3", "status": "available", "traderId": null, "traderName": null }
  ]
```
Stall s1 is the trader's own — they see their name. Stall s2 belongs to someone else — `traderId` and `traderName` are replaced with `null`. They know it's booked but not by whom.

**Market data — no trader info present:**
```json
GET /api/markets/m001
→ { "id": "m001", "name": "Sunday Market", "date": "2026-03-15", "status": "active", ... }
```
Market objects don't contain any trader references in the schema.

**Broadcasts — no trader info present:**
```json
GET /api/markets/m001/broadcasts
→ [{ "id": "b1", "message": "Setup begins at 6am", "urgency": "normal", ... }]
```
Broadcast records contain message text, urgency, and timestamps. No trader data.

**Other traders' routes — blocked entirely:**
```
GET /api/traders/xyz789
→ 403 { "error": "Access denied" }

GET /api/documents/trader/xyz789
→ 403 { "error": "Access denied" }

GET /api/traders
→ 403 { "error": "Access denied. Staff access required." }
```
No data is returned. The response body contains only the error message.

### Invite Route Responses — Limited Fields

When invite data is returned, PII fields are stripped. Only operational fields are included:

**Staff invite response:** `id, name, email, role, inviteStatus, profileCompleted`
**Trader invite response:** `id, businessName, contactName, email, phone, category, primaryTag, inviteStatus`

Sensitive fields like `address`, `next-of-kin`, `auth0UserId`, `inviteToken`, `permission flags`, and `notes` are excluded.

---

## 7. WebSocket (Real-Time) Isolation

The platform uses Socket.io for real-time updates (new messages, document status changes, notifications). This channel is also fully isolated.

### How It Works

**Step 1 — Authentication on connect:**
When a WebSocket connection is established, the server validates the user's session. If there's no valid session, the connection is rejected immediately.

```
Socket connects → Server checks session → No session? → Reject connection
```

**Step 2 — Room assignment:**
After authentication, the server places the socket into a room based on role:
- Traders join room `trader_{their_entity_id}` (e.g., `trader_abc123`)
- Staff and organisers join room `staff`

Each trader has their own private room. No trader can join another trader's room.

**Step 3 — Targeted emissions only:**
All socket events are sent to specific rooms using `io.to()`, not broadcast globally. All previous `io.emit()` calls were replaced with targeted `io.to()` emissions during the security hardening process.

**Examples:**
```
New message for trader abc123:
  io.to("trader_abc123").emit("message:created", ...)
  → Only trader abc123 receives this

Document reviewed for trader xyz789:
  io.to("trader_xyz789").to("staff").emit("document:reviewed", ...)
  → Only trader xyz789 and staff receive this

Staff notification:
  io.to("staff").emit("notifications:updated", ...)
  → Only staff receive this
```

**What this means in DevTools:**
If a trader opens the WebSocket tab in developer tools, they will only see events directed to their own room. They will never see events for other traders, because those events are never sent to their socket connection.

---

## 8. Uploaded File Access Control

Uploaded documents (insurance certificates, food hygiene certificates, etc.) are served through an authenticated route, not a static file directory.

### How It Works

```
Request: GET /uploads/doc-1709312456-a7b3c.pdf

1. requiresAuth → Is the user logged in? No → 401
2. File exists? No → 404
3. Is the user a trader?
   a. Check: Does the trader own this document? → Yes → Serve file
   b. Check: Is the file a market document for an accepted market? → Yes → Serve file
   c. Check: Is the file a category document for their category? → Yes → Serve file
   d. None of the above → 403
4. Is the user staff? → Serve file (staff can view all documents)
```

**Key point:** There is no `express.static('uploads')` middleware. Files cannot be accessed by guessing URLs. Every file request goes through ownership verification.

**Filenames** use the format `doc-{timestamp}-{random}.{ext}` (e.g., `doc-1709312456-a7b3c9d.pdf`), making them practically impossible to guess.

---

## 9. Mutation Protection — Preventing Cross-Tenant Writes

Even on routes where traders can modify data, there are guards against a trader reassigning their data to another trader (or claiming another trader's data).

### Body Stripping on PATCH Routes

When a trader sends a PATCH request to update a resource, the server strips `traderId`, `marketId`, or `staffId` from the request body before applying the update. This prevents a trader from changing ownership of a record.

**Example — updating an employee:**
```
PATCH /api/employees/emp001
Body: { "name": "New Name", "traderId": "other_trader_id" }

Server:
1. Fetches employee emp001
2. Checks employee.traderId matches session → abc123 ✓
3. Strips traderId from the update body
4. Applies update with only { "name": "New Name" }
```

Even if a trader crafts a malicious request with a different `traderId` in the body, the server removes it before the database update.

### Body Checking on POST Routes

When creating new resources, the server verifies the `traderId` in the body matches the session:

```
POST /api/employees
Body: { "name": "John", "traderId": "other_trader_id" }

Server:
1. isTraderRole? → Yes
2. body.traderId !== session.user.entityId → MISMATCH
3. → 403 "Access denied"
```

---

## 10. Stall Layout Anonymisation

Stall layouts show the physical arrangement of a market — which stalls exist, their sizes, positions, and whether they're available or booked.

### The Problem (Before Fix)
Stall records include `traderId` and `traderName` fields showing which trader is assigned to each stall. Without filtering, any trader viewing the layout could see every other trader's name and ID.

### The Solution
On both stall routes (`GET /api/stalls/category/:categoryId` and `GET /api/stalls/:id`), when the user is a trader:

1. Find all stalls in the response
2. For each stall, check if the `traderId` matches the logged-in trader
3. If it's their own stall → keep `traderId` and `traderName` intact
4. If it's another trader's stall → replace both fields with `null`

**Result:**
- Traders see their own stall placement clearly
- They can see the overall layout (which stalls exist, positions, availability)
- They cannot see who else is where
- Staff and organisers see the full data with all trader names

---

## 11. Summary Table

| Layer | Protection | What It Prevents |
|-------|-----------|-----------------|
| **Route-level auth** | `requireStaff` / `requireOrganiser` | Traders accessing admin-only endpoints |
| **URL scoping** | `enforceTraderScope()` | Traders substituting another trader's ID in URLs |
| **Ownership checks** | Manual `traderId` comparison in handlers | Traders accessing resources they don't own |
| **Body validation** | `traderId` match on POST, strip on PATCH | Traders creating/reassigning resources to other traders |
| **Response sanitisation** | `isTraderRole()` + field nulling | Trader identity leaking through shared data (stalls) |
| **Invite field stripping** | Limited field selection on GET | PII leaking through invitation responses |
| **WebSocket rooms** | `trader_{entityId}` room isolation | Traders receiving real-time events for other traders |
| **No global broadcasts** | All `io.emit()` replaced with `io.to()` | Events leaking to unintended recipients |
| **File access gating** | Auth + ownership verification on `/uploads/` | Traders downloading other traders' documents |
| **Session validation** | Socket.io `io.use()` middleware | Unauthenticated WebSocket connections |

### Defence in Depth

The platform doesn't rely on any single layer. Multiple overlapping protections ensure that even if one mechanism were bypassed, others would still block unauthorised access:

1. **Authentication** — Must be logged in
2. **Role check** — Must have the right role
3. **Scope check** — Must be requesting own data
4. **Ownership check** — Resource must belong to them
5. **Response filtering** — Sensitive fields removed before sending
6. **Transport isolation** — WebSocket events only reach intended recipients
7. **File gating** — Documents verified before serving

This layered approach means that for a trader to access another trader's data, multiple independent security mechanisms would all need to fail simultaneously. As audited, every authenticated route that touches trader data enforces at least one — and usually two or more — of these protections.
