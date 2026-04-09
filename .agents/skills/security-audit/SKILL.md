---
name: security-audit
description: Performs a comprehensive security audit of the Real Food Festival Trader Portal. Use when asked to audit security, check for vulnerabilities, verify security controls, or review the security posture of the application.
---

# Security Audit

Run a structured security audit covering automated scans, manual verification of project-specific controls, and a final report. This skill encodes all security patterns, key files, and verification procedures specific to this project.

## 1. Automated Scans

Run all three scans and record results before proceeding to manual review.

### 1.1 Dependency Audit (osv-scanner)

```bash
osv-scanner --lockfile=package-lock.json
```

- Flag any HIGH or CRITICAL findings for immediate remediation.
- Check `package.json` overrides for known mitigated transitive issues (lodash, picomatch).

### 1.2 SAST Scan (semgrep)

```bash
semgrep --config=auto --severity=ERROR --severity=WARNING server/ shared/
```

- Triage all findings against the known false-positive patterns (see §7).
- Any net-new finding requires manual investigation.

### 1.3 Secret / Sensitive Data Detection (HoundDog)

```bash
npx @hounddog/cli scan
```

- Expected: LOW findings for email addresses passed to Resend API (transactional emails). These are acceptable.
- Any new HIGH/CRITICAL finding or hardcoded secret requires remediation.

---

## 2. Authentication & Session Management

Verify each control by inspecting the listed files.

| Control | What to verify | Key files |
|---------|---------------|-----------|
| Session config | `httpOnly: true`, `secure: true` (prod), `sameSite: "lax"`, PostgreSQL store (`connect-pg-simple`) | `server/auth.ts` (session setup ~L87-99) |
| Session regeneration | `req.session.regenerate()` called on login and logout | `server/auth.ts` (login handler ~L280) |
| Password hashing | scrypt with 16-byte random salt | `server/auth.ts` |
| Auth rate limiting | `authLimiter`: 5 attempts / 15 min on login, register, password reset | `server/rateLimit.ts` |
| x-auth-token | Token is SHA-256 hashed before DB lookup; consumed (deleted) on single successful use; bound to user-agent | `server/auth.ts` (~L101-140), `server/utils/tokenHash.ts` |
| Password reset tokens | 32-byte random hex; SHA-256 hashed before storage; 1-hour expiry; consumed on use; format validated with `/^[a-f0-9]{64}$/i` | `server/auth.ts` (~L346) |

---

## 3. Authorization & Data Isolation

| Control | What to verify | Key files |
|---------|---------------|-----------|
| Role middleware | `requiresAuth`, `requireStaff`, `requireOrganiser`, `requireTrader` applied to every protected route | `server/auth.ts` (~L461-497), `server/routes/*.ts` |
| Trader scope enforcement | `enforceTraderScope` middleware prevents traders from accessing other traders' data via `entityId` | `server/auth.ts` (~L499) |
| Row-Level Security (RLS) | RLS policies active on all tables; `rlsMiddleware` sets `app.current_user_role` and `app.current_user_id` per request | `server/rls.ts` (~L23-77) |
| Inline ownership checks | Sensitive operations (e.g., document deletion) include explicit ownership verification | `server/routes/*.ts` |
| Object access control | `/objects/*` download endpoint checks ownership + accepted market status before streaming | `server/index.ts` (~L267-304) |

---

## 4. Input Validation & Injection Prevention

| Control | What to verify | Key files |
|---------|---------------|-----------|
| Zod schemas | Every API endpoint validates request body/params/query with Zod | `server/validation.ts` (~L53-100) |
| XSS sanitization | User-generated content passed through `xss` / DOMPurify | `server/validation.ts` (~L1-13, 45-51) |
| SQL injection | All queries use Drizzle ORM parameterized queries (no raw SQL with user input) | All route files, `server/storage.ts` |
| CSRF protection | Double-submit cookie pattern via `csrf-csrf`; required for POST/PUT/DELETE on authenticated routes; exempt routes are minimal | `server/csrf.ts` |
| Log sanitization | `sanitizeLogValue` strips line breaks and control characters | `server/utils/sanitizeLog.ts` |

---

## 5. File Upload Security

Verify the multi-layer validation chain in order:

| Layer | What to verify | Key files |
|-------|---------------|-----------|
| Multer | Extension allowlist (`.pdf`, `.jpg`, `.jpeg`, `.png`, `.doc`, `.docx`); MIME type check; 10 MB size limit | `server/routes/shared.ts` (~L141-177) |
| Magic byte verification | `file-type` library detects actual content type from buffer | `server/objectStorage.ts` (~L44) |
| MIME↔extension cross-validation | Detected MIME matches claimed MIME and file extension | `server/objectStorage.ts` (~L57, 76) |
| Upload concurrency | Semaphore limits concurrent uploads to prevent DoS | `server/routes/shared.ts` (~L118) |
| Storage | UUID-generated filenames; no user-controlled paths | `server/objectStorage.ts` (~L80) |
| Download | Content-Disposition filename sanitized to alphanumeric + dots/hyphens/underscores | `server/objectStorage.ts` |

---

## 6. Security Headers & Infrastructure

Inspect `server/index.ts` (~L222-235) and verify:

| Header | Expected value |
|--------|---------------|
| Content-Security-Policy | Nonce-based `script-src`; strict source allowlists |
| Strict-Transport-Security | `max-age=31536000; includeSubDomains` |
| X-Frame-Options | `DENY` (or `SAMEORIGIN` in Replit) |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| CORS | Restricted to application origin only |
| Permissions-Policy | Restrictive; disables unused browser features |
| HTTPS redirect | Enforced in production | `server/index.ts` (~L186) |

### Socket.IO Security

| Control | What to verify | Key files |
|---------|---------------|-----------|
| Auth middleware | Only valid-session users can connect | `server/index.ts` (~L71) |
| Connection limit | Max 3 concurrent connections per user | `server/index.ts` (~L36) |
| Event rate limiting | Disconnects at >20 events / 10 seconds | `server/index.ts` (~L101-113) |

---

## 7. Sensitive Data Handling

| Data | Protection | Key files |
|------|-----------|-----------|
| WiFi passwords | AES-256-GCM encrypted at rest | `server/utils/wifiEncryption.ts` |
| Invite tokens | SHA-256 hashed before storage | `server/utils/tokenHash.ts` |
| Password reset tokens | SHA-256 hashed before storage | `server/auth.ts`, `server/utils/tokenHash.ts` |
| Security audit logging | Critical events logged: `login_failed`, `permission_denied`, `password_reset`, `rate_limit_exceeded` with IP + user metadata | `server/security-audit.ts` |

---

## 8. Known False-Positive Patterns (SAST)

When triaging semgrep results, the following are expected false positives in this codebase:

| Pattern | Why it's safe |
|---------|--------------|
| Path traversal in `documentParser.ts` | Protected by `sanitizeToBasename()` + `resolveAndValidatePath()` |
| Non-literal fs in `migrateUploads.ts` | Internal migration script, not user-facing |
| Non-literal fs in `objectStorage.ts` | Uses server-generated UUID paths only, never user-supplied paths |
| Generic fs operation warnings | All fs operations use internally-generated paths |

Any finding NOT matching these patterns is a true positive until proven otherwise.

---

## 9. Rate Limiting Tiers

Verify all tiers are applied to appropriate routes:

| Tier | Limit | Applied to |
|------|-------|------------|
| `authLimiter` | 5 req / 15 min | Login, register, password reset |
| `uploadLimiter` | 5 req / min | File upload endpoints |
| `generalLimiter` | 100 req / min | General API routes |
| `fileServingLimiter` | 30 req / min | File download / serving |

**File:** `server/rateLimit.ts`

---

## 10. Report Template

After completing all sections, produce a report using this structure:

```markdown
# Security Audit Report — Real Food Festival Trader Portal
**Date:** YYYY-MM-DD
**Scope:** Full application stack (frontend, backend, database, infrastructure)

---

## 1. Automated Scan Results

### 1.1 Dependency Vulnerability Scan (osv-scanner)
| Package | Severity | CVE/GHSA | Status |
|---------|----------|----------|--------|
| ... | ... | ... | FIXED / MITIGATED / OPEN |

### 1.2 SAST Scan (semgrep)
- **N findings** (severities)
- Triage: [true positives vs false positives]

### 1.3 Sensitive Data Detection (HoundDog)
- Summary of findings

### 1.4 Secret Scanning
- Summary

---

## 2. Manual Review Results

### 2.1 Authentication & Session Management — PASS / FAIL
- Findings

### 2.2 Authorization & Data Isolation — PASS / FAIL
- Findings

### 2.3 Input Validation & Injection Prevention — PASS / FAIL
- Findings

### 2.4 File Upload Security — PASS / FAIL
- Findings

### 2.5 Security Headers & Infrastructure — PASS / FAIL
- Findings

### 2.6 Sensitive Data Handling — PASS / FAIL
- Findings

---

## 3. Fixes Applied in This Audit
- List all changes made

---

## 4. Residual Risks
- Remaining low-priority items

---

## 5. Summary
| Category | Finding Count | Critical/High Fixed | Status |
|----------|--------------|--------------------|----|
| Dependencies | ... | ... | ... |
| SAST | ... | ... | ... |
| Secrets | ... | ... | ... |
| Manual review | ... | ... | ... |

**Overall assessment:** [summary]
```
