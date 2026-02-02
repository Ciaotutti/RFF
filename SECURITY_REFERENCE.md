# Real Food Festival - Security & Compliance Reference Document

This document provides detailed explanations of all security features and compliance standards used in the Real Food Festival Trader Portal. Use this as a reference during client discussions.

---

## Table of Contents

1. [Technology Stack](#technology-stack)
2. [Data Encryption](#data-encryption)
3. [Database Security (Neon)](#database-security-neon)
4. [Authentication Security](#authentication-security)
5. [Compliance Certifications](#compliance-certifications)
6. [Data Privacy & GDPR](#data-privacy--gdpr)
7. [Backup & Recovery](#backup--recovery)
8. [Infrastructure Security](#infrastructure-security)
9. [Key Security Terms Glossary](#key-security-terms-glossary)

---

## Technology Stack

This section explains every technology used to build and run the Real Food Festival Trader Portal.

### Overview Diagram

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

---

### Frontend Technologies (What Users See)

#### React 18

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

#### TypeScript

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

#### Tailwind CSS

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

#### shadcn/ui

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

#### Wouter

**What it is:** A lightweight routing library for React applications.

**In simple terms:** Wouter handles navigation - when a user clicks on "Documents" it shows the documents page, when they click "Schedule" it shows the schedule, all without reloading the browser.

**Why we chose it:**
- Lightweight (under 2KB) - faster page loads
- Simple and reliable
- All we need for navigation without unnecessary complexity

---

#### TanStack React Query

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

### Backend Technologies (Server-Side)

#### Node.js

**What it is:** A JavaScript runtime that allows JavaScript to run on servers, not just in browsers. Created in 2009, now maintained by the OpenJS Foundation.

**In simple terms:** Traditionally, JavaScript only worked in web browsers. Node.js changed that, allowing the same language to run on servers. This means our entire application uses one language (JavaScript/TypeScript), making it easier to develop and maintain.

**Why it's used:**
- Handles many simultaneous users efficiently
- Same language as frontend (TypeScript)
- Massive ecosystem of ready-to-use packages
- Used by PayPal, LinkedIn, Netflix, NASA

**Performance:** Node.js can handle thousands of concurrent connections with minimal overhead, making it excellent for real-time applications.

---

#### Express

**What it is:** A minimal web framework for Node.js that handles HTTP requests and responses.

**In simple terms:** When a user's browser requests data (like "show me my documents"), Express receives that request, figures out what to do, and sends back the right response.

**What it handles:**
- API endpoints (the URLs the app talks to)
- Request validation (checking data is correct)
- Error handling (responding gracefully when things go wrong)
- Session management (keeping users logged in)

**Industry usage:** The most popular Node.js framework, used by IBM, Accenture, and Uber.

---

#### Drizzle ORM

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

#### Zod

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

#### Socket.io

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

### Database Technology

#### PostgreSQL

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

#### Neon (Database Hosting)

**What it is:** A serverless PostgreSQL platform that hosts our database.

**In simple terms:** While PostgreSQL is the database software, Neon is the service that runs it, manages it, backs it up, and keeps it secure.

**Key features:**
- Automatic scaling (handles traffic spikes)
- Point-in-time recovery (restore to any second)
- Branching (create database copies for testing)
- Auto-suspend (reduces costs when not in use)

**See the [Database Security (Neon)](#database-security-neon) section for full security details.**

---

### Hosting Platform

#### Replit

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

### Development & Build Tools

#### Vite

**What it is:** A modern build tool for web applications.

**In simple terms:** Vite takes all our code (TypeScript, CSS, React components) and bundles it into optimised files that browsers can understand and load quickly.

**Benefits:**
- Extremely fast development server (changes appear instantly)
- Efficient production builds (small file sizes)
- Hot Module Replacement (see changes without refreshing)

---

#### Git

**What it is:** A version control system that tracks changes to code.

**In simple terms:** Git remembers every change ever made to the code. If something breaks, we can see exactly what changed and when. We can also undo changes and restore previous versions.

**Key features:**
- Complete history of all changes
- Who changed what and when
- Ability to revert to any previous version
- Multiple developers can work simultaneously

---

### Technology Summary Table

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

## Data Encryption

### TLS 1.2/1.3 Encryption (Data in Transit)

**What it means:** Every time data travels between a user's browser and our servers, or between our servers and the database, it's encrypted using Transport Layer Security (TLS).

**In simple terms:** Think of it like sending a letter in a locked box. Even if someone intercepts the letter, they can't read it without the key. TLS 1.2 and 1.3 are the latest, most secure versions of this "locked box" technology.

**What it protects:**
- Login credentials when traders sign in
- Personal information when updating profiles
- Documents when uploading compliance files
- All communication between the app and database

**Industry recognition:** TLS 1.2+ is required by financial institutions, healthcare providers, and government agencies worldwide.

---

### AES-256 Encryption (Data at Rest)

**What it means:** All data stored in our database and on servers is encrypted using the Advanced Encryption Standard with 256-bit keys.

**In simple terms:** Even if someone physically stole the hard drive containing your data, they would only see scrambled, unreadable information. The "256-bit" refers to the complexity of the encryption key - there are more possible combinations than atoms in the observable universe.

**Technical details:**
- **Key size:** 256 bits (2^256 possible combinations)
- **Time to crack:** Would take billions of years with current technology
- **Quantum resistant:** AES-256 is considered safe even against future quantum computers

**Who uses AES-256:**
- US National Security Agency (NSA) for top-secret data
- All major banks and financial institutions
- Healthcare providers for patient records
- 70% of Fortune 500 companies

**Compliance:** Required or recommended by HIPAA, GDPR, PCI-DSS, and ISO 27001.

---

## Database Security (Neon)

### About Neon Database

**What is Neon?** Neon is a serverless PostgreSQL database platform that powers our application's data storage. It's trusted by major technology companies worldwide.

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

### Neon Security Features

**Encryption:**
- AES-256 encryption for all data at rest
- TLS 1.2/1.3 for all data in transit
- Keys managed through AWS Key Management Service with automatic rotation

**Access Controls:**
- Role-based access control (RBAC)
- Single sign-on (SSO) required for staff access
- 60-bit entropy password requirements (extremely strong passwords)
- 24/7 incident response team

**Monitoring:**
- Continuous vulnerability scanning
- Automated alerts for misconfigurations
- Traffic monitoring and anomaly detection
- Threat intelligence integration

---

## Authentication Security

### Password Hashing

**What it means:** When a user creates a password, we never store the actual password. Instead, we use a mathematical process called "hashing" to convert it into a random-looking string of characters.

**How it differs from encryption:**

| Encryption | Hashing |
|------------|---------|
| Two-way: can be encrypted and decrypted | One-way: cannot be reversed |
| Used for data you need to read later | Used for passwords you only need to verify |
| Requires a secret key | No key needed - same input always gives same output |

**In simple terms:** 
- **Encryption** is like a lockbox - you can lock it and unlock it with a key
- **Hashing** is like putting something through a meat grinder - you can't put the mince back together to get the original steak

**Why this matters:** Even if someone accessed our database, they would only see hashed passwords (random characters), not the actual passwords traders use. They cannot reverse the hash to discover the original password.

**Additional protections:**
- Brute-force protection (locks account after multiple failed attempts)
- Breached password detection (checks if password has appeared in known data breaches)
- Multi-factor authentication capability

---

## Compliance Certifications

### SOC 2 Type II Certified

**What SOC 2 means:** SOC stands for "Service Organization Control." It's an auditing standard created by the American Institute of Certified Public Accountants (AICPA) that evaluates how well a company protects customer data.

**Type I vs Type II:**
- **Type I:** Evaluates security controls at a single point in time (like a snapshot)
- **Type II:** Evaluates security controls over a period of time, typically 6-12 months (like a video)

**In simple terms:** An independent accounting firm tests our database provider's security practices not just once, but continuously over many months. They verify that:
- Security policies are documented and followed
- Data is protected properly
- Systems are available when needed
- Confidentiality is maintained
- Privacy requirements are met

**Why it matters:** SOC 2 Type II is considered the gold standard for cloud service providers. Banks, healthcare companies, and government agencies often require their vendors to have this certification.

---

### ISO/IEC 27001:2022

**What it means:** This is an international standard for information security management systems (ISMS). The "2022" indicates it's the latest version of the standard.

**In simple terms:** An internationally recognised organisation has verified that our database provider has a comprehensive system for managing information security risks. This includes:
- Regular risk assessments
- Security policies and procedures
- Employee training
- Incident response plans
- Continuous improvement processes

**Why it matters:** ISO 27001 is recognised in over 160 countries and demonstrates a commitment to security best practices.

---

### ISO/IEC 27701:2019

**What it means:** This extends ISO 27001 to specifically cover privacy information management. Think of it as the "privacy version" of ISO 27001.

**What it covers:**
- How personal data is collected
- How personal data is processed
- How personal data is stored
- Rights of individuals over their data
- Data breach notification procedures

**Why it matters:** This certification demonstrates compliance with privacy regulations like GDPR.

---

## Data Privacy & GDPR

### What is GDPR?

**Full name:** General Data Protection Regulation

**What it is:** A European Union regulation that came into effect in May 2018. It's one of the world's strictest data protection laws and applies to any organisation handling EU residents' data.

### Key GDPR Rights for Traders

**1. Right to Access (Subject Access Request)**

*What it means:* Traders can request to see all the data you hold about them.

*Your obligation:* You must provide this within 30 days, free of charge.

*How to handle:* 
- Log into the admin portal
- Export all data related to that trader
- Provide in a readable format (PDF or spreadsheet)

**2. Right to Rectification**

*What it means:* Traders can request corrections to inaccurate data.

*Your obligation:* Correct errors without undue delay.

*How to handle:* Update the trader's profile information in the system.

**3. Right to Erasure ("Right to be Forgotten")**

*What it means:* Traders can request deletion of their personal data.

*Your obligation:* Delete data unless you have a legal reason to keep it (e.g., tax records, legal disputes).

*How to handle:* 
- Remove personal data from the system
- Keep anonymised business records if needed for accounting
- Document the deletion request and action taken

**4. Right to Data Portability**

*What it means:* Traders can request their data in a machine-readable format to transfer elsewhere.

*Your obligation:* Provide data in a common format (CSV, JSON).

**5. Right to Object**

*What it means:* Traders can object to certain processing of their data, particularly for marketing.

*Your obligation:* Stop processing for that purpose unless you have overriding legitimate grounds.

### Informing Traders About Data Deletion

**Question:** Do I need to inform traders before deleting their data?

**Answer:** It depends on the situation:

| Scenario | Notification Required? |
|----------|----------------------|
| Trader requests deletion | No additional notification needed |
| You delete inactive accounts | Yes - notify before deletion |
| Data retention period expires | Best practice to notify |
| Account closed for terms violation | Notify of account closure |

**Best practice:** Always notify traders before deleting their data and give them an opportunity to download their information first.

---

## Backup & Recovery

### Automatic Backups

**How often:** Continuous (every transaction is logged)

**Retention period:** 30 days of point-in-time recovery

**What this means:** We can restore the database to any point within the last 30 days, down to the specific second.

### Point-in-Time Recovery

**What it means:** If something goes wrong (accidental deletion, data corruption, etc.), we can "rewind" the database to exactly how it looked at any moment in the past 30 days.

**In simple terms:** It's like having an "undo" button that works for an entire month's worth of changes.

### Checkpoint System (Development)

**What it is:** Automatic snapshots of the entire project (code + database + conversation history).

**How it works:**
- Checkpoints created automatically during development
- One-click rollback to any previous state
- Includes both code and database data

**Use case:** If a change causes problems, we can instantly restore everything to how it was before.

---

## Infrastructure Security

### Platform Security (Replit)

**Data in Transit:**
- All communications secured with TLS 1.2+
- Includes API calls, web traffic, and real-time data

**Data at Rest:**
- Stored on Google Cloud Platform (GCP)
- AES-256 server-side encryption
- Applies to code, configurations, and user data

**Database Security:**
- Google Cloud SQL for database encryption
- Automatic encryption with secure key management
- Regular key rotation

### Secret Management

**How API keys and passwords are handled:**
- Never stored in code
- Encrypted in a secure secrets vault
- Access controlled and audited
- Automatic key rotation where supported

**What this means for you:** Sensitive credentials (like API keys) are never visible in the code and are protected by multiple layers of security.

---

## Key Security Terms Glossary

### Encryption Terms

| Term | Definition |
|------|------------|
| **AES** | Advanced Encryption Standard - the most widely used encryption algorithm |
| **256-bit** | Refers to the length of the encryption key; longer = more secure |
| **TLS** | Transport Layer Security - encrypts data while it's being transmitted |
| **At rest** | Data that's stored on disk (not moving) |
| **In transit** | Data that's being transmitted over a network |

### Compliance Terms

| Term | Definition |
|------|------------|
| **SOC 2** | Security audit standard for cloud service providers |
| **ISO 27001** | International standard for information security management |
| **GDPR** | EU regulation governing data protection and privacy |
| **HIPAA** | US healthcare data protection regulation |
| **PCI-DSS** | Payment card industry security standard |

### Security Terms

| Term | Definition |
|------|------------|
| **Hashing** | One-way conversion of passwords into random strings |
| **RBAC** | Role-Based Access Control - permissions based on user roles |
| **SSO** | Single Sign-On - one login for multiple systems |
| **MFA** | Multi-Factor Authentication - requires multiple verification methods |
| **Brute force** | Attack method trying many password combinations |

### Data Management Terms

| Term | Definition |
|------|------------|
| **Data residency** | Physical location where data is stored |
| **Point-in-time recovery** | Ability to restore data to a specific moment |
| **Key rotation** | Regular changing of encryption keys for security |
| **Anonymisation** | Removing identifying information from data |

### Technology Terms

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

---

## Summary: Security Features at a Glance

### What We Provide

| Feature | Status | Details |
|---------|--------|---------|
| TLS 1.2/1.3 Encryption | ✅ Active | All data encrypted in transit |
| AES-256 Encryption | ✅ Active | All data encrypted at rest |
| Password Hashing | ✅ Active | Passwords never stored in plain text |
| SOC 2 Type II | ✅ Certified | Database provider audited annually |
| ISO 27001:2022 | ✅ Certified | Information security management |
| ISO 27701:2019 | ✅ Certified | Privacy information management |
| GDPR Compliance | ✅ Supported | EU data protection compliance |
| Automatic Backups | ✅ Active | Continuous with 30-day retention |
| Point-in-Time Recovery | ✅ Available | Restore to any second in last 30 days |
| Secret Management | ✅ Active | Secure credential storage |
| Role-Based Access | ✅ Active | Permissions based on user roles |

### Data Location Options

| Option | Location | Best For |
|--------|----------|----------|
| Current Setup | US (Replit + Neon) | Standard operations |
| European Option | London/Frankfurt (Neon) | GDPR preference for EU storage |

---

## Questions Clients May Ask

**Q: Where is our data stored?**
A: Currently in the US on secure, encrypted servers. We can migrate to European servers (London or Frankfurt) if data residency is a requirement.

**Q: Who can access our data?**
A: Only authorised users with appropriate role-based permissions. All access is logged and audited.

**Q: What happens if there's a data breach?**
A: Our database provider has a 24/7 incident response team. We would be notified immediately and would inform affected parties as required by GDPR.

**Q: How long do you keep data?**
A: Active data is kept while the account is active. Backups are retained for 30 days. We can discuss specific retention policies based on your requirements.

**Q: Can we get our data if we leave?**
A: Yes, you have the right to data portability. We can export all your data in standard formats (CSV, JSON) at any time.

---

*Document prepared for Real Food Festival client presentation*
*Last updated: February 2026*
