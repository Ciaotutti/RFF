# Real Food Festival - Security & Compliance Reference Document

This document provides detailed explanations of all security features and compliance standards used in the Real Food Festival Trader Portal. Use this as a reference during client discussions.

---

## Table of Contents

1. [Data Encryption](#data-encryption)
2. [Database Security (Neon)](#database-security-neon)
3. [Authentication Security](#authentication-security)
4. [Compliance Certifications](#compliance-certifications)
5. [Data Privacy & GDPR](#data-privacy--gdpr)
6. [Backup & Recovery](#backup--recovery)
7. [Infrastructure Security](#infrastructure-security)
8. [Security Terms Glossary](#security-terms-glossary)
9. [Summary](#summary)
10. [Client FAQ](#client-faq)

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

## Security Terms Glossary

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

---

## Summary

### Security Features at a Glance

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

## Client FAQ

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

**Q: Is this as secure as Microsoft/OneDrive?**
A: Yes. We use the same encryption standards (AES-256, TLS 1.2+) as Microsoft. Our database provider (Neon) has the same certifications (SOC 2, ISO 27001) as major enterprise software companies.

**Q: What about passwords?**
A: Passwords are hashed using one-way encryption. Even we cannot see them. If someone forgets their password, they must reset it - we cannot retrieve the original.

---

*Document prepared for Real Food Festival client presentation*
*Last updated: February 2026*
