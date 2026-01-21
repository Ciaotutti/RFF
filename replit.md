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
- **Development**: Vite dev server proxied through Express for HMR

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` defines all tables
- **Migrations**: Drizzle Kit handles schema pushes to database

### Key Design Patterns
- **Shared Types**: Schema definitions in `shared/` directory are used by both client and server
- **Storage Interface**: `server/storage.ts` provides a clean abstraction over database operations
- **Layout Components**: Role-specific layouts (`Layout.tsx`, `OrganiserLayout.tsx`, `MarketManagerLayout.tsx`) handle navigation and chrome

### Route Structure
- `/` and `/login` - Authentication
- `/dashboard`, `/schedule`, `/documents` - Trader portal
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