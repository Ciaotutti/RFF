# Real Food Festival - Technology Stack Reference Document

This document explains every technology used to build and run the Real Food Festival Trader Portal. Use this as a reference during client discussions.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Frontend Technologies](#frontend-technologies)
3. [Backend Technologies](#backend-technologies)
4. [Database Technology](#database-technology)
5. [Hosting Platform](#hosting-platform)
6. [Development & Build Tools](#development--build-tools)
7. [Technology Summary](#technology-summary)
8. [Technology Terms Glossary](#technology-terms-glossary)

---

## Architecture Overview

### System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER'S BROWSER                           │
│                     (Chrome, Safari, etc.)                      │
└─────────────────────────────────────────────────────────────────┘
                                │
                                │ HTTPS (TLS 1.2+)
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│                                                                  │
│   React 18 + TypeScript + Tailwind CSS + shadcn/ui              │
│   (What users see and interact with)                            │
└─────────────────────────────────────────────────────────────────┘
                                │
                                │ API Calls (JSON)
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                         BACKEND                                  │
│                                                                  │
│   Node.js + Express + TypeScript                                │
│   (Business logic, API endpoints, validation)                   │
└─────────────────────────────────────────────────────────────────┘
                                │
                                │ Encrypted Connection (TLS)
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                         DATABASE                                 │
│                                                                  │
│   PostgreSQL (hosted by Neon)                                   │
│   (Where all data is stored)                                    │
└─────────────────────────────────────────────────────────────────┘
```

### How Data Flows

1. **User opens the app** → Browser loads the React frontend
2. **User takes an action** (e.g., views their documents) → Frontend sends API request to backend
3. **Backend processes request** → Validates data, applies business logic
4. **Backend queries database** → Retrieves or stores data in PostgreSQL
5. **Response returns** → Backend sends data back to frontend
6. **Frontend updates** → User sees the result

All connections are encrypted with TLS (the padlock in your browser).

---

## Frontend Technologies

*The frontend is what users see and interact with - the website itself.*

### React 18

**What it is:** A JavaScript library for building user interfaces, created and maintained by Meta (Facebook).

**In simple terms:** React is what makes the website interactive. When a trader clicks a button, fills in a form, or navigates between pages, React handles all of that smoothly without reloading the entire page.

**Why it's used:**
- Industry standard - used by Facebook, Instagram, Netflix, Airbnb, and thousands of other companies
- Fast and responsive user experience
- Large community means excellent support and regular updates
- Easy to maintain and extend

**Who else uses React:**
| Company | Application |
|---------|-------------|
| Facebook | Main website and app |
| Instagram | Entire platform |
| Netflix | User interface |
| Airbnb | Website and app |
| Uber | Driver and rider apps |
| WhatsApp | Web application |

---

### TypeScript

**What it is:** A programming language that adds type safety to JavaScript. Created and maintained by Microsoft.

**In simple terms:** TypeScript catches errors before the code runs. Instead of discovering a bug when a user reports it, TypeScript flags problems during development.

**Example:**
```
// Without TypeScript - error only found when user encounters it
function addNumbers(a, b) {
  return a + b;
}
addNumbers("5", 10);  // Returns "510" - wrong!

// With TypeScript - error caught immediately during development
function addNumbers(a: number, b: number): number {
  return a + b;
}
addNumbers("5", 10);  // Error flagged: "5" is not a number
```

**Why it matters:**
- Fewer bugs reach production
- Code is more reliable
- Easier for developers to understand and maintain
- Microsoft uses it for VS Code, Office Online, and Azure

---

### Tailwind CSS

**What it is:** A utility-first CSS framework for styling websites.

**In simple terms:** Tailwind provides pre-built styling classes that make it fast to create consistent, professional-looking designs without writing custom CSS from scratch.

**Why it matters:**
- Consistent visual design across all pages
- Responsive - works on mobile, tablet, and desktop
- Fast development - no need to write custom CSS
- Easy to maintain - styling is in the HTML

**Who uses Tailwind:**
- Shopify
- GitHub
- Netflix
- Twitch
- Medium

---

### shadcn/ui

**What it is:** A collection of pre-built, accessible UI components built on top of Radix UI.

**In simple terms:** Instead of building buttons, forms, dropdowns, and modals from scratch, we use these professionally designed, tested components. They're accessible to users with disabilities and work consistently across browsers.

**Components used:**
- Buttons, forms, and input fields
- Navigation menus and sidebars
- Modal dialogs and alerts
- Tables and data displays
- Date pickers and calendars
- Tabs and accordions

**Why it matters:**
- Accessibility built-in (screen reader support, keyboard navigation)
- Consistent look and feel
- Tested across different browsers
- Saves development time

---

### Wouter

**What it is:** A lightweight routing library for React applications.

**In simple terms:** Wouter handles navigation - when a user clicks on "Documents" it shows the documents page, when they click "Schedule" it shows the schedule, all without reloading the browser.

**Why we chose it:**
- Lightweight (under 2KB) - faster page loads
- Simple and reliable
- All we need for navigation without unnecessary complexity

---

### TanStack React Query

**What it is:** A data fetching and caching library for React.

**In simple terms:** When the app needs to load data from the server (like a list of traders or markets), React Query handles all the complexity - loading states, error handling, caching, and automatic refreshing.

**What it does:**
- Shows loading spinners while data loads
- Displays errors gracefully if something goes wrong
- Caches data so pages load instantly on repeat visits
- Automatically refreshes stale data in the background

**Why it matters:**
- Better user experience (faster, more responsive)
- Reduces server load (smart caching)
- Handles edge cases (network errors, timeouts)

---

## Backend Technologies

*The backend runs on servers - it's the "behind the scenes" part that handles data and business logic.*

### Node.js

**What it is:** A JavaScript runtime that allows JavaScript to run on servers, not just in browsers. Created in 2009, now maintained by the OpenJS Foundation.

**In simple terms:** Traditionally, JavaScript only worked in web browsers. Node.js changed that, allowing the same language to run on servers. This means our entire application uses one language (JavaScript/TypeScript), making it easier to develop and maintain.

**Why it's used:**
- Handles many simultaneous users efficiently
- Same language as frontend (TypeScript)
- Massive ecosystem of ready-to-use packages
- Used by PayPal, LinkedIn, Netflix, NASA

**Performance:** Node.js can handle thousands of concurrent connections with minimal overhead, making it excellent for real-time applications.

---

### Express

**What it is:** A minimal web framework for Node.js that handles HTTP requests and responses.

**In simple terms:** When a user's browser requests data (like "show me my documents"), Express receives that request, figures out what to do, and sends back the right response.

**What it handles:**
- API endpoints (the URLs the app talks to)
- Request validation (checking data is correct)
- Error handling (responding gracefully when things go wrong)
- Session management (keeping users logged in)

**Industry usage:** The most popular Node.js framework, used by IBM, Accenture, and Uber.

---

### Drizzle ORM

**What it is:** An Object-Relational Mapping (ORM) tool that lets us interact with the database using TypeScript instead of raw SQL.

**In simple terms:** Instead of writing database queries in SQL (a separate language), we write them in TypeScript. Drizzle translates our code into optimised database queries.

**Example:**
```
// Without ORM - raw SQL (error-prone, no type checking)
"SELECT * FROM traders WHERE id = " + traderId

// With Drizzle ORM - TypeScript (type-safe, validated)
db.query.traders.findFirst({ where: eq(traders.id, traderId) })
```

**Security benefit:** Drizzle automatically prevents SQL injection attacks by parameterizing all queries. User input is always treated as data, never as executable commands.

---

### Zod

**What it is:** A TypeScript-first schema validation library.

**In simple terms:** Before any data is saved to the database, Zod checks that it's valid. Is the email actually an email format? Is the phone number the right length? Is the required field present?

**What it validates:**
- Form submissions from users
- API request data
- Data types and formats
- Required vs optional fields

**Why it matters:**
- Prevents invalid data entering the system
- Provides clear error messages to users
- Catches problems before they cause issues
- First line of defence against malicious input

---

### Socket.io

**What it is:** A library for real-time, bidirectional communication between web clients and servers.

**In simple terms:** Normal websites are like letters - you send a request, wait for a response. Socket.io is like a phone call - both sides can talk at any time without waiting.

**How it's used in the app:**
- When a document is uploaded, all connected users see it immediately
- When a trader's market interest is accepted, they're notified instantly
- When an organiser sends a message, it appears in real-time

**Technical details:**
- Uses WebSocket protocol when available
- Falls back to HTTP long-polling for older browsers
- Handles reconnection automatically if connection drops

---

## Database Technology

*The database is where all data is stored - traders, markets, documents, messages, everything.*

### PostgreSQL

**What it is:** An open-source relational database management system, first released in 1996.

**In simple terms:** PostgreSQL is where all your data lives - traders, markets, documents, messages, everything. It's like a very sophisticated, secure filing cabinet that can store millions of records and retrieve them in milliseconds.

**Why PostgreSQL:**
- 28+ years of development and refinement
- ACID compliant (data integrity guaranteed)
- Handles complex queries efficiently
- Open source with no licensing fees
- Enterprise-grade reliability

**Who uses PostgreSQL:**
| Company | Use Case |
|---------|----------|
| Apple | iTunes and App Store |
| Spotify | Music streaming data |
| Instagram | User data and content |
| Netflix | Streaming infrastructure |
| Reddit | All platform data |
| Twitch | Live streaming data |

**ACID Compliance explained:**
- **A**tomicity: Transactions complete fully or not at all
- **C**onsistency: Database always stays valid
- **I**solation: Concurrent transactions don't interfere
- **D**urability: Completed transactions survive system failures

---

### Neon (Database Hosting)

**What it is:** A serverless PostgreSQL platform that hosts our database.

**In simple terms:** While PostgreSQL is the database software, Neon is the service that runs it, manages it, backs it up, and keeps it secure.

**Company background:**
- Founded: 2021
- Acquired by Databricks: May 2025 for approximately $1 billion
- Total funding: $129.6 million from investors including Microsoft, General Catalyst, and Menlo Ventures
- Customers: 18,000+ paying organisations

**Notable companies using Neon:**
| Company | Industry |
|---------|----------|
| OpenAI | Artificial Intelligence |
| Replit | Developer Tools |
| Vercel | Web Hosting |
| Adobe | Enterprise Software |
| Boston Consulting Group | Management Consulting |

**Key features:**
- Automatic scaling (handles traffic spikes)
- Point-in-time recovery (restore to any second)
- Branching (create database copies for testing)
- Auto-suspend (reduces costs when not in use)

---

## Hosting Platform

### Replit

**What it is:** A cloud development and hosting platform.

**In simple terms:** Replit is where the application code lives and runs. It provides the servers, the development environment, and the tools to deploy updates.

**What Replit provides:**
- Server infrastructure (where the app runs)
- Continuous deployment (changes go live automatically)
- Secret management (secure storage for API keys)
- Development environment (where code is written)
- SSL/TLS certificates (for HTTPS)

**Infrastructure:**
- Hosted on Google Cloud Platform (GCP)
- Automatic scaling
- Built-in DDoS protection
- 99.9% uptime target

---

## Development & Build Tools

### Vite

**What it is:** A modern build tool for web applications.

**In simple terms:** Vite takes all our code (TypeScript, CSS, React components) and bundles it into optimised files that browsers can understand and load quickly.

**Benefits:**
- Extremely fast development server (changes appear instantly)
- Efficient production builds (small file sizes)
- Hot Module Replacement (see changes without refreshing)

---

### Git

**What it is:** A version control system that tracks changes to code.

**In simple terms:** Git remembers every change ever made to the code. If something breaks, we can see exactly what changed and when. We can also undo changes and restore previous versions.

**Key features:**
- Complete history of all changes
- Who changed what and when
- Ability to revert to any previous version
- Multiple developers can work simultaneously

---

## Technology Summary

### Summary Table

| Layer | Technology | Purpose | Maintained By |
|-------|------------|---------|---------------|
| **Frontend** | React 18 | User interface | Meta (Facebook) |
| | TypeScript | Type-safe code | Microsoft |
| | Tailwind CSS | Styling | Tailwind Labs |
| | shadcn/ui | UI components | Community |
| | Wouter | Navigation | Community |
| | React Query | Data fetching | TanStack |
| **Backend** | Node.js | Server runtime | OpenJS Foundation |
| | Express | Web framework | OpenJS Foundation |
| | Drizzle ORM | Database queries | Drizzle Team |
| | Zod | Data validation | Community |
| | Socket.io | Real-time updates | Socket.io Team |
| **Database** | PostgreSQL | Data storage | PostgreSQL Global Dev Group |
| | Neon | Database hosting | Neon (Databricks) |
| **Hosting** | Replit | Application hosting | Replit, Inc. |
| **Build** | Vite | Build tooling | Evan You (Vue.js creator) |
| | Git | Version control | Linux Foundation |

---

### Why This Stack?

**Reliability:** Every technology chosen is battle-tested and used by major companies worldwide.

**Security:** The stack includes multiple layers of protection - TypeScript catches errors, Zod validates input, Drizzle prevents SQL injection, and the infrastructure providers handle encryption.

**Maintainability:** Using TypeScript throughout (frontend and backend) means one language for the entire application, making it easier to maintain and extend.

**Community:** All technologies have large, active communities. This means regular updates, security patches, and extensive documentation.

**Future-proof:** These technologies are industry standards with long-term support commitments. They're not experimental or niche - they're what professional developers use daily.

---

## Technology Terms Glossary

| Term | Definition |
|------|------------|
| **React** | A JavaScript library for building user interfaces, created by Meta (Facebook) |
| **TypeScript** | A programming language that adds type checking to JavaScript, created by Microsoft |
| **Node.js** | A runtime that allows JavaScript to run on servers, not just browsers |
| **API** | Application Programming Interface - how different software components communicate |
| **PostgreSQL** | An open-source database system for storing and retrieving data |
| **ORM** | Object-Relational Mapping - translates code into database queries |
| **WebSocket** | Technology for real-time, two-way communication between browser and server |
| **Frontend** | The part of an application users see and interact with (the website) |
| **Backend** | The part of an application running on servers (behind the scenes) |
| **Database** | Software that stores and organizes data for quick retrieval |
| **Open source** | Software whose code is freely available for anyone to view and use |
| **Framework** | Pre-written code that provides a foundation for building applications |
| **Runtime** | The environment where code executes (runs) |
| **JSON** | JavaScript Object Notation - a format for exchanging data between systems |
| **CSS** | Cascading Style Sheets - the language used to style web pages |
| **HTML** | HyperText Markup Language - the standard language for creating web pages |
| **HTTPS** | Secure version of HTTP, encrypts all data between browser and server |

---

*Document prepared for Real Food Festival client presentation*
*Last updated: February 2026*
