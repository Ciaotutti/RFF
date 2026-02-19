# Real Food Festival - Trader Portal

## Overview

This is a multi-role web application for managing food festival markets. It serves three distinct user types:

1. **Traders** - Food vendors who apply to sell at markets, manage documents, book stalls, and track their business
2. **Organisers** - Festival administrators who manage traders, events, approvals, and communications
3. **Market Managers** - On-site staff who handle day-of operations like check-ins, incidents, and site management

The application provides document compliance tracking, market scheduling, stall booking, messaging, and operational checklists for running live market events.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with CSS variables for theming
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript compiled with tsx
- **API Pattern**: RESTful JSON endpoints under `/api/*`
- **Real-time**: Socket.io WebSocket server for live updates
- **Development**: Vite dev server proxied through Express for HMR

### WebSocket Live Sync (Jan 2026)
The application uses Socket.io for real-time updates across all connected clients:

**Server Setup** (`server/index.ts`):
- Socket.io server attached to HTTP server with CORS configured
- `io` instance exported for use in routes

**Broadcasted Events:**
- `document:uploaded` - When a trader uploads a new document
- `document:updated` - When a document is confirmed or reviewed
- `notifications:updated` - When trader/organiser notifications change
- `interest:updated` - When interest requests are accepted/rejected
- `message:sent` - When messages are sent

**Client Hook** (`client/src/hooks/useLiveSync.ts`):
- Connects to Socket.io server on component mount
- Listens for events and invalidates relevant React Query caches
- Used in Layout.tsx (traders) and OrganiserLayout.tsx (organisers)

**Usage:**
```tsx
// In Layout components
useLiveSync({ traderId: currentTraderId }); // For traders
useLiveSync({ isOrganiser: true }); // For organisers
```

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` defines all tables
- **Migrations**: Drizzle Kit handles schema pushes to database

### Key Design Patterns
- **Shared Types**: Schema definitions in `shared/` directory are used by both client and server
- **Storage Interface**: `server/storage.ts` provides a clean abstraction over database operations
- **Layout Components**: Role-specific layouts (`Layout.tsx`, `OrganiserLayout.tsx`, `MarketManagerLayout.tsx`) handle navigation and chrome

### Category-Based Market Access (Jan 2026)
The system uses a **category-based permission model** for trader market access:

- **Market Categories** (`market_categories` table): Represents permanent venue brands (Canopy Market, Kings Cross, Euston, Duke of York Square, Elephant Park, Greenwich Peninsula)
- **Trader Category Access** (`trader_category_access` table): Links traders to venue brands they can access
- **Markets** have a `categoryId` field linking each event to its parent venue brand

When a trader is granted access to a venue brand, they can view and request spots at any upcoming events under that category. Organisers manage access at the brand level (not individual event dates).

**Key API endpoints:**
- `GET /api/market-categories` - List all market venue brands
- `GET /api/market-categories/:id` - Get a specific market category
- `POST /api/market-categories` - Create a new market category
- `PATCH /api/market-categories/:id` - Update a market category
- `DELETE /api/market-categories/:id` - Delete a market category
- `GET /api/category-access` - Bulk fetch all trader category access records
- `GET /api/category-access/trader/:traderId` - Get categories a trader has access to
- `POST /api/category-access` - Grant trader access to a category
- `DELETE /api/category-access/trader/:traderId/category/:categoryId` - Revoke access
- `GET /api/markets/trader/:traderId` - Get markets trader can access (respects category permissions)

**Market Category Fields:**
- `name` - Market brand name (e.g., "Canopy Market")
- `location` - Physical location of the market
- `description` - Brief description
- `siteContacts` - Contact information for site staff

**Note:** The legacy `traders.markets` field still exists but is deprecated in favor of the category-based access system. Demo pages fetch the first trader dynamically until authentication is implemented.

### Daily Summary Feature (Jan 2026)
The system includes a comprehensive daily summary feature for market managers to submit end-of-day reports:

**Database Tables:**
- `trader_check_ins` - Track trader attendance (expected, checked-in, no-show, late)
- `market_incidents` - Log safety issues, disputes, equipment problems, etc.
- `site_diary_entries` - General notes and observations during the market
- `market_photos` - Site documentation photos (setup, busy, packdown, incident)
- `market_checklists` - Opening/closing checklists with completion status
- `daily_summaries` - Completed daily reports with attendance, weather, highlights, issues

**Key API endpoints:**
- `GET /api/markets/:id/summary-data` - Fetch all summary-related data for a market
- `GET /api/markets/:id/daily-summary` - Get existing daily summary
- `POST /api/markets/:id/daily-summary` - Create a new daily summary
- `PATCH /api/daily-summaries/:id` - Update an existing summary
- `GET/POST /api/markets/:id/check-ins` - Manage trader check-ins
- `GET/POST /api/markets/:id/incidents` - Manage incidents
- `GET/POST /api/markets/:id/diary` - Manage diary entries
- `GET/POST /api/markets/:id/photos` - Manage photos
- `GET/POST /api/markets/:id/checklists` - Manage checklists

**Workflow:**
1. Market managers fill out operational data during the market day
2. At end of day, they add highlights, issues, weather, and notes
3. Click "Save & Submit" to save the summary
4. Organisers can view submitted summaries in the Events page

### Organiser Notifications Feature (Jan 2026)
Real-time notification system for organisers to receive messages from traders:

**Database Table:**
- `organiser_notifications` - Stores notifications for organisers with type, title, content, trader reference, and read status

**Notification Types:**
- `message` - Direct messages from traders
- `application` - New trader applications
- `document` - Document submission updates
- `system` - System-generated alerts

**Key API endpoints:**
- `GET /api/organiser-notifications` - List all notifications
- `GET /api/organiser-notifications/unread` - List unread notifications
- `GET /api/organiser-notifications/count` - Get unread count
- `POST /api/organiser-notifications` - Create new notification
- `PATCH /api/organiser-notifications/:id/read` - Mark as read
- `POST /api/organiser-notifications/mark-all-read` - Mark all as read

**Trader Messaging:**
- Traders can send messages to organisers via "Contact Organiser" button in their Messages page
- Traders can reply to organiser messages, which creates a notification
- Notifications appear in real-time in the organiser's header bell icon

### Trader Notifications Feature (Jan 2026)
Real-time notification system for traders to receive updates about documents and markets:

**Database Table:**
- `trader_notifications` - Stores notifications for traders with type, title, content, related ID reference, and read status

**Notification Types:**
- `message` - New messages from organisers
- `document_approved` - Document has been approved
- `document_rejected` - Document was rejected and needs attention
- `market_accepted` - Market interest request was accepted
- `market_rejected` - Market interest request was rejected
- `system` - System-generated alerts

**Key API endpoints:**
- `GET /api/trader-notifications/:traderId` - List all notifications for a trader
- `GET /api/trader-notifications/:traderId/unread` - List unread notifications
- `GET /api/trader-notifications/:traderId/count` - Get unread count
- `POST /api/trader-notifications` - Create new notification (Zod validated)
- `PATCH /api/trader-notifications/:id/read` - Mark as read
- `POST /api/trader-notifications/:traderId/mark-all-read` - Mark all as read

**Notification Triggers:**
- When organiser approves/rejects a compliance document
- When organiser accepts/rejects a market interest request
- When organiser sends a message to traders

**UI:**
- Bell icon appears in trader sidebar header (desktop) and mobile header
- Clicking bell shows dropdown with notification list
- Red badge shows unread count
- Clicking notification navigates to relevant page (documents, schedule, messages)

**Note:** This app currently uses demo users without real authentication. In production, endpoints should be protected to ensure traders can only access their own notifications.

### Trader Profile Features (Jan 2026)
Traders have a comprehensive profile with business information and operational requirements:

**Business Profile Fields (traders table):**
- `description` - About the business
- `logoUrl` - Logo/profile photo URL
- `websiteUrl` - Business website
- `instagram` - Instagram handle
- `facebook` - Facebook page
- `foodSpecialization` - Type of food offered
- `dietaryOptions` - Array of dietary options (vegan, gluten-free, halal, etc.)

**Operational Requirements:**
- `stallSize` - Preferred stall size (small/medium/large/extra-large)
- `powerRequirements` - Power needs (none/0-500w/500-1000w/1000-2000w/2000w+)
- `waterRequired` - Boolean for water/sink needs
- `gasUsage` - Boolean for LPG usage
- `vehicleDimensions` - Vehicle dimensions for food trucks

**Multiple Contact Support:**
- `contactNames` - Array of contact person names
- `emails` - Array of email addresses
- `phones` - Array of phone numbers

The legacy single fields (`contactName`, `email`, `phone`) are retained for backwards compatibility.

**Trader Profile Page (`/profile`):**
- Business Information section (name, description, logo, website, social links)
- Food Details section (specialization, dietary options)
- Contact Information section (multiple contacts)
- Operational Requirements section (stall, power, water, gas, vehicle)
- All changes saved via `PATCH /api/traders/:id`

**Organiser Trader Matrix:**
- Contact names are displayed stacked (one below another)
- Each contact shows their associated email
- Search includes all contact names, not just the primary one

### Interest Request & Invitation System (Jan 2026)
The system implements a two-stage booking workflow:

**Stage 1: Interest Requests**
Traders browse available markets and register interest. Organisers review and accept/reject requests.

**Database Table:**
- `trader_interest_requests` - Tracks interest registrations with status, organiser response, and assigned stall

**Interest Request Fields:**
- `traderId`, `marketId` - Links to trader and market
- `status` - pending, accepted, rejected
- `message` - Trader's message when registering interest
- `organiserResponse` - Organiser's message when accepting/rejecting
- `assignedStallNumber` - Stall assigned when accepting (creates invitation)

**Stage 2: Invitation Details Submission**
After accepting an invitation, traders are prompted to submit market-specific details.

**New Invitation Fields:**
- `productsToSell` - What they plan to sell at this specific market
- `arrivalTime` - When they'll arrive for setup
- `staffCount` - Number of staff attending
- `specialRequests` - Any special requirements
- `detailsSubmittedAt` - Timestamp of details submission

**Key API endpoints:**
- `GET /api/interest-requests/trader/:traderId` - Get trader's interest requests
- `GET /api/interest-requests` - Get all interest requests (organisers)
- `POST /api/interest-requests` - Submit new interest request
- `PATCH /api/interest-requests/:id` - Update request (accept/reject)
- `PATCH /api/invitations/:id/details` - Submit market-specific details (Zod validated)

**Workflow:**
1. Trader browses markets and clicks "Register Interest"
2. Organiser receives notification and reviews request
3. Organiser accepts (assigns stall, creates invitation) or rejects (with message)
4. Trader receives notification of outcome
5. If accepted, trader accepts invitation and submits market details

**Organiser UI:**
- `/organiser/interest-requests` - View all requests with tabs (Pending/Accepted/Rejected/All)
- Each request shows trader info, market, dates, and action buttons

### Booking Summary Feature (Feb 2026)
Organisers can send consolidated booking summaries to traders as in-app messages:

**Two entry points:**
1. **Trader Profile** (`/organiser/traders/:id`) - "Send Booking Summary" button sends a single trader their bookings for a chosen date range
2. **Messaging Centre** (`/organiser/messaging`) - "Booking Summaries" tab allows bulk sending: select multiple traders, pick a date range, and each trader receives their own personalised summary

**Key API endpoints:**
- `POST /api/booking-summary/send` - Send booking summaries to one or more traders (accepts `traderIds[]`, `startDate`, `endDate`)
- `GET /api/booking-summary/preview/:traderId?startDate=&endDate=` - Preview bookings for a trader in a date range

**Data Sources:**
- Accepted interest requests (`trader_interest_requests` with status 'accepted')
- Invitations (`trader_market_invitations` with status 'accepted' or 'pending')
- Markets within the specified date range

**Message Format:**
- Sent as an in-app conversation message from organiser
- Lists each booking with market name, date, location, time, and stall number
- Traders with no bookings in the period are skipped (no empty messages sent)

**Note:** Email sending via SendGrid can be added later. Currently uses the existing in-app messaging/conversation system.

### Route Structure
- `/` and `/login` - Authentication
- `/dashboard`, `/schedule`, `/documents`, `/messages`, `/profile` - Trader portal
- `/organiser/*` - Organiser admin panel
- `/market-manager/:marketId/*` - Market manager operations

## External Dependencies

### Database
- **PostgreSQL** - Primary data store (requires `DATABASE_URL` environment variable)
- **Drizzle ORM** - Type-safe database queries and schema management
- **connect-pg-simple** - Session storage in PostgreSQL

### UI Libraries
- **Radix UI** - Accessible component primitives (dialogs, dropdowns, tabs, etc.)
- **Recharts** - Data visualization for analytics dashboards
- **Embla Carousel** - Touch-friendly carousels
- **date-fns** - Date manipulation and formatting

### Validation
- **Zod** - Runtime schema validation
- **drizzle-zod** - Auto-generate Zod schemas from Drizzle tables
- **@hookform/resolvers** - Form validation integration

### Development Tools
- **Vite** - Development server and build tooling
- **tsx** - TypeScript execution for server
- **esbuild** - Production bundling for server code