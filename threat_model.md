# Threat Model

## Project Overview

Real Food Festival Trader Portal is a production Express + React application for organisers, market managers, and traders. It manages trader onboarding, invitations, compliance documents, market bookings, messaging, notifications, and on-site operations. The backend lives in `server/`, the frontend in `client/src/`, shared schema/types in `shared/`, authentication is handled through Auth0 plus Express sessions, data is stored in PostgreSQL via Drizzle, and uploaded files are stored in Replit Object Storage.

Production scope for security review is the live app code in `server/`, `client/src/`, and `shared/`. `artifacts/mockup-sandbox/`, `dist/`, native wrapper scaffolding under `android/` and `ios/`, and attached reference assets are normally out of scope unless a production code path proves they are reachable. The mockup sandbox is assumed never to be deployed. In production, `NODE_ENV` is assumed to be `production`, and platform-managed TLS protects traffic in transit.

## Assets

- **User accounts and sessions** — Auth0 identities, session cookies, bootstrap/setup state, password-reset tokens, invite tokens, and any mobile/replit auth bootstrap tokens. Compromise enables impersonation and privilege escalation.
- **Trader and staff personal data** — names, email addresses, phone numbers, addresses, next-of-kin fields, staff records, trader staff records, and conversation history. Exposure affects privacy and safety.
- **Compliance and operational documents** — uploaded insurance certificates, food safety documents, issue photos, market manuals, floorplans, and diary photos. These often contain PII, signatures, addresses, and business-sensitive details.
- **Market and business records** — invitations, bookings, stall assignments, calendar events, site diary entries, checklists, notifications, and planner data. Tampering can affect trading access and on-site operations.
- **Application secrets and privileged integrations** — Auth0 management credentials, session secret, database credentials, object storage access, email/push keys, and OpenAI credentials. Leakage could let an attacker mint accounts, reset passwords, access data, or send spoofed messages.
- **Audit and compliance history** — activity logs and security audit logs are relied upon to reconstruct sensitive actions and investigate abuse.

## Trust Boundaries

- **Browser / mobile client to API** — all client input is untrusted. Every `/api/*` request must be authenticated, authorized, validated, and scoped server-side.
- **Unauthenticated public flows to privileged account state** — setup, login, password reset, trader application, and invite-acceptance routes cross directly into account lifecycle and identity management.
- **API to PostgreSQL** — the backend has broad database access. Any failure to parameterize queries or enforce row scoping can expose cross-tenant data.
- **API to Auth0 Management API** — the server can create, update, and delete user accounts. Invite and reset flows must not let user-controlled input hijack an existing Auth0 identity.
- **API to Object Storage / filesystem** — uploaded documents and generated temp files cross from untrusted user content into persistent storage and parsing pipelines.
- **Authenticated trader to staff / organiser boundary** — traders must never gain access to organiser or market-manager data or actions.
- **Market manager to organiser boundary** — market managers can access operational data but must not gain organiser-only account-management or administrative capabilities.
- **Backend to realtime channels and push delivery** — websocket rooms and push subscriptions must deliver only to the intended trader or staff audience.

## Scan Anchors

- **Production entry points**: `server/index.ts`, `server/routes.ts`, `server/routes/*.ts`, `server/auth.ts`, `server/storage/*.ts`, `server/objectStorage.ts`, `client/src/main.tsx`.
- **Highest-risk areas**: Auth0 account lifecycle (`server/auth.ts`, `server/routes/auth.ts`, `server/routes/staff-members.ts`, `server/auth0Management.ts`), trader/staff access control in route modules, file-serving and upload paths (`server/objectStorage.ts`, `server/services/documentParser.ts`), and RLS plumbing (`server/db.ts`, `server/rls.ts`, `server/migrations/add-rls-policies.sql`).
- **Public vs authenticated vs admin**: public setup/login/reset/invite flows plus trader application submission; most business routes are authenticated; organiser-only administration is concentrated in staff-management, exports, activity logs, and some market/document-type actions.
- **Usually dev-only**: `artifacts/mockup-sandbox/`, `dist/`, native wrapper scaffolding, local reference assets.

## Threat Categories

### Spoofing

Attackers will target login, invite acceptance, password reset, and any token-to-session bridge to impersonate staff or traders. The system must verify Auth0-backed identity on every protected request, issue unpredictable session and bootstrap tokens, and ensure invite or reset flows cannot bind an unrelated pre-existing Auth0 account to a new local role.

### Tampering

Organisers and market managers can create bookings, edit records, upload files, and change operational data. The server must compute authorization and state transitions itself, validate all request bodies and params, and prevent client-controlled identifiers from reassigning records across traders, staff, markets, or categories.

### Repudiation

Sensitive actions such as document review, invite issuance, staff creation, market booking changes, and password resets need reliable server-side audit trails. Logs must capture who performed the action and what target was affected without exposing secrets or passwords.

### Information Disclosure

The app stores sensitive trader/staff PII and private documents. Responses, file-serving routes, websocket events, notifications, and logs must only expose data to the correct trader or staff audience. Object storage paths, invite lookups, and read endpoints must not become alternate channels for cross-tenant data access.

### Denial of Service

Public auth flows, document parsing, uploads, and exports are higher-cost operations. The application must rate-limit public endpoints, bound request and upload sizes, cap concurrency for parsing/upload work, and avoid unauthenticated paths that can trigger expensive backend or third-party operations at scale.

### Elevation of Privilege

This project’s main security risk is broken separation between traders, market managers, and organisers. All protected routes must enforce role checks server-side, resource ownership checks must survive parameter tampering, and the database layer must enforce row scoping with a role that does not bypass RLS. File and messaging features must not let lower-privileged users reach staff-only or organiser-only data.
