# Security Audit Report — Real Food Festival Trader Portal
**Date:** 2026-04-08
**Scope:** Full application stack (frontend, backend, database, infrastructure)

---

## 1. Automated Scan Results

### 1.1 Dependency Vulnerability Scan (osv-scanner)
| Package | Severity | CVE/GHSA | Status |
|---------|----------|----------|--------|
| vite 7.1.12 | HIGH | GHSA-p9ff-h696-f583 | **FIXED** → 7.3.2 |
| vite 7.1.12 | HIGH | GHSA-v2wj-q39q-566r | **FIXED** → 7.3.2 |
| vite 7.1.12 | HIGH | GHSA-4w7w-66w2-5vf9 | **FIXED** → 7.3.2 |
| vite 7.1.12 | MODERATE | CVE-2025-31486 | **FIXED** → 7.3.2 |
| drizzle-orm 0.39.3 | HIGH | GHSA-gpj5-g38j-94v9 (SQL injection) | **FIXED** → 0.45.2 |
| lodash (transitive) | HIGH | CVE-2021-23337 (prototype pollution) | **MITIGATED** via overrides |
| picomatch (transitive) | HIGH | CVE-2024-4067 (ReDoS) | **MITIGATED** via npm overrides (pinned to ^4.0.4) |

### 1.2 SAST Scan (semgrep)
- **38 findings** (all MEDIUM/LOW severity)
- **All triaged as false positives:**
  - Path traversal in `documentParser.ts`: Protected by `sanitizeToBasename()` + `resolveAndValidatePath()` 
  - Non-literal fs in `migrateUploads.ts`: Internal migration script, not user-facing
  - Non-literal fs in `objectStorage.ts`: Uses server-generated UUID paths only
  - Detected fs operations are all on internally-generated paths, never on user-supplied paths

### 1.3 Sensitive Data Detection (HoundDog)
- **5 LOW findings**: Email addresses passed to Resend API for transactional emails
- **Expected behavior** — no remediation needed

### 1.4 Secret Scanning
- No hardcoded secrets, API keys, or credentials found in source code
- All secrets managed via environment variables

---

## 2. Manual Review Results

### 2.1 Authentication & Session Management — PASS
- Session: express-session with PostgreSQL store, secure cookie flags (httpOnly, sameSite=lax, secure in production)
- Session regeneration on login/logout
- Password hashing: scrypt with 16-byte random salt
- Rate limiting: 7 tiers including dedicated auth limiter (5 req/15min for login/register)
- x-auth-token bootstrap: Token hash stored in DB, bound to user-agent, single-use consumption with session regeneration
- Password reset: Tokens are 32-byte random hex, hashed before storage, 1-hour expiry, consumed on use

### 2.2 Authorization & Data Isolation — PASS
- Role-based middleware: `requiresAuth`, `requireStaff`, `requireOrganiser` on all protected routes
- Trader scope enforcement: `enforceTraderScope` middleware prevents traders from accessing other traders' data
- Row-Level Security (RLS): Applied to all 23 tables with `app_user` role
- Inline ownership checks on sensitive operations (e.g., document deletion)

### 2.3 Input Validation & Injection Prevention — PASS
- Zod schemas on all API endpoints with strict type validation
- XSS sanitization via DOMPurify on user-generated content
- SQL injection: Parameterized queries via Drizzle ORM (now v0.45.2 with injection fix)
- CSRF: Double-submit cookie pattern with cryptographic token validation

### 2.4 File Upload Security — PASS
- Multer layer: Extension allowlist (.pdf, .jpg, .jpeg, .png, .doc, .docx) + MIME type check
- Object storage layer: Magic byte verification via `file-type` library
- MIME↔extension consistency: Validated that detected MIME matches claimed MIME and extension
- Extension allowlist enforcement in uploadBuffer with MIME↔extension cross-validation
- File size limit: 10MB
- Upload semaphore: Prevents concurrent upload abuse
- Stored filenames: UUID-generated, not user-controlled

### 2.5 Security Headers & Infrastructure — PASS
- Content-Security-Policy with nonce-based script loading
- HSTS with max-age=31536000, includeSubDomains
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- Referrer-Policy: strict-origin-when-cross-origin
- CORS: Restricted to application origin
- Content-Disposition: Filename sanitized to alphanumeric + dots/hyphens/underscores

### 2.6 Sensitive Data Handling — PASS
- WiFi passwords: AES-256-GCM encrypted at rest
- Invite tokens: SHA-256 hashed before storage
- Password reset tokens: SHA-256 hashed before storage
- Security audit logging for admin actions

---

## 3. Fixes Applied in This Audit

### 3.1 Dependency Updates
- `vite`: 7.1.12 → 7.3.2 (3 HIGH + 1 MODERATE CVEs)
- `drizzle-orm`: 0.39.3 → 0.45.2 (HIGH SQL injection CVE)
- Fixed drizzle-orm type compatibility in `server/db.ts`

### 3.2 Code Fixes
1. **Token format validation** (`server/auth.ts`): Added `/^[a-f0-9]{64}$/i` regex validation to GET and POST password reset endpoints, preventing malformed tokens from reaching the database
2. **MIME↔Extension cross-validation** (`server/objectStorage.ts`): Added extension allowlist with MIME-to-extension consistency checks preventing mismatched file type attacks (e.g., `.exe` with PDF MIME)
3. **Content-Disposition sanitization** (`server/objectStorage.ts`): Filename sanitization strips non-alphanumeric characters to prevent header injection
4. **x-auth-token single-use enforcement** (`server/auth.ts`): Auth tokens are now consumed (deleted) on successful use in `lookupAuthToken`, preventing replay attacks

---

## 4. Residual Risks (Low Priority)

1. **Transitive dependency warnings**: lodash and picomatch vulnerabilities mitigated via npm overrides; should be resolved when upstream packages update
2. **TypeScript strict mode**: Some pre-existing type warnings in non-security-critical code (e.g., Set iteration, missing type declarations for third-party modules)

---

## 5. Summary

| Category | Finding Count | Critical/High Fixed | Status |
|----------|--------------|--------------------|----|
| Dependencies | 7 HIGH, 1 MODERATE | 5 fixed, 2 mitigated | All addressed |
| SAST | 38 MEDIUM/LOW | 0 (all false positives) | No action needed |
| Secrets | 5 LOW | 0 (expected behavior) | No action needed |
| Manual review | 6 categories | 4 code fixes applied | All PASS |

**Overall assessment:** The application has a strong security posture with defense-in-depth across authentication, authorization, input validation, file upload security, and infrastructure headers. All critical and high severity findings have been remediated.
