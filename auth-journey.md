# Authentication Journey — Real Food Festival

A plain-English walkthrough of how we built login, sign-out, and user security into the platform, what went wrong along the way, and how each problem was solved.

---

## What is Auth0 and Why We Use It

Auth0 is a service that handles the hard parts of user accounts — storing passwords securely, verifying identities, and managing user records. Instead of building all of that from scratch (which is risky and complex), we hand that responsibility to Auth0.

When someone signs up or logs in, our app talks to Auth0 behind the scenes. Auth0 checks the password, confirms the person is who they say they are, and tells our app "yes, this person is legit." Our app then creates a **session** — think of it like a wristband at a festival that proves you've already shown your ticket at the gate.

### How the Login Flow Works

1. You type your email and password on the login page.
2. Our server sends those details to Auth0.
3. Auth0 checks them and says "yes" or "no."
4. If yes, our server looks up who you are in our database — are you an organiser, a market manager, or a trader?
5. A session is created (your "wristband") and stored in the database.
6. You're redirected to the correct portal based on your role.

### How Sessions Work

A session is just a small piece of data stored on the server that says "this browser belongs to this person." Your browser holds a tiny token called a **cookie** that acts as the key to that session. Every time you click a link or load a page, your browser sends that cookie along, and the server checks it to know who you are.

Sessions expire after 7 days, so you'll need to log in again after a week of inactivity.

---

## The Three Portals

The platform has three separate areas, each restricted by role:

- **Organiser Portal** — Full control: manage markets, approve traders, invite staff, view reports.
- **Market Manager Portal** — On-the-day operations: check-ins, photos, incident reports, daily summaries.
- **Trader Portal** — Your own business: documents, schedule, messages, profile.

When you log in, the server figures out your role and sends you to the right place. You can't access a portal you don't belong to — the server blocks the request before it even reaches the page.

---

## How People Get Accounts

### Organisers
The very first organiser is created during the one-time setup process. They type their name, email, and password. An Auth0 account is created, and they're logged in immediately.

### Market Managers (and additional Organisers)
An existing organiser invites them from the Staffing page. The system:
1. Creates a staff record with a unique invite link.
2. Sends a branded email via Resend with a button to accept.
3. The person clicks the link, fills in their details, and sets a password.
4. An Auth0 account is created for them at that moment.

### Traders
1. A trader fills out the public "Register Interest" form (no login needed).
2. An organiser reviews the application and approves it.
3. The system sends a branded invite email to the trader.
4. The trader clicks the link, reviews their details, and sets a password.
5. An Auth0 account is created for them.

---

## Problems We Encountered and How They Were Fixed

### Problem 1: Login Page Refreshed Without Going Anywhere

**What happened:** You'd type your email and password, click Sign In, and the page would just refresh — staying on the login screen instead of taking you to the dashboard.

**Why it happened:** There were actually two issues tangled together.

The first was that the login form was making its own direct call to the server, bypassing the app's built-in login function. After the server confirmed the login was successful, the form tried to navigate to the dashboard. But the rest of the app still thought you weren't logged in because it was looking at old, cached data. So when the dashboard page loaded, it checked "is this person logged in?", saw the stale answer of "no," and immediately kicked you back to the login page.

The second issue was timing. Even after we switched to using the proper login function (which does update the cached data), the navigation was happening before the cache had finished refreshing. It's like trying to walk through a door before it's fully opened.

**How we fixed it:**
- Changed the login form to use the app's built-in `login()` function, which properly tells the rest of the app "hey, the login status has changed, go check again."
- Added `await` to the cache refresh — this is a way of saying "wait until the refresh is completely finished before doing anything else." Only after the app confirms you're logged in does it navigate you to your portal.

### Problem 2: Wrong Password Error Was Silent

**What happened:** When you entered the wrong password, nothing visible happened — the page just seemed to refresh. No error message appeared.

**Why it happened:** Auth0 was correctly rejecting the login with "Wrong email or password," and our server was sending that error back. But because of the first bug (the form bypassing the login function), the error toast notification wasn't being triggered properly.

**How we fixed it:** By switching to the proper login function (the fix for Problem 1), error messages now flow correctly. When Auth0 says the password is wrong, you see a red notification saying "Invalid email or password."

### Problem 3: Login Worked in a New Tab But Not Inside Replit

**What happened:** Opening the app URL in a separate browser tab worked perfectly — login, navigation, everything. But inside Replit's built-in preview (which shows your app in a small window within the editor), login appeared to fail.

**Why it happened:** Replit's preview window uses something called an **iframe** — it's like a window within a window. Modern browsers have strict security rules about cookies in iframes. Our session cookie was set to `sameSite: "lax"`, which is a security setting that tells the browser "only send this cookie if the request comes from the same website." But inside an iframe, the browser considers it a cross-site request and blocks the cookie entirely. No cookie means no session, which means the server thinks you're not logged in.

**How we fixed it:**
- Changed the cookie setting to `sameSite: "none"` when running on Replit. This tells the browser "it's okay to send this cookie even in cross-site situations like iframes."
- Set `secure: true` (required when using `sameSite: none`) — this means the cookie only travels over encrypted connections.
- Added `trust proxy` to the server so it correctly recognises that the connection is secure even though Replit's infrastructure sits between the browser and our server.

**Note:** This particular fix works specifically for the Replit preview. In a real production environment, `sameSite: "lax"` is the safer default and would work fine because there's no iframe involved.

### Problem 4: Sign Out Button Didn't Actually Sign You Out

**What happened:** Clicking "Sign Out" in the sidebar took you to the login page, but you weren't actually logged out. If you navigated back to the dashboard URL, you'd still be logged in.

**Why it happened:** The Sign Out button was just a link that navigated to `/login` — like walking out of a building but leaving your badge active. It didn't tell the server to destroy your session. So the session was still alive in the database, the cookie was still in your browser, and the server still recognised you as logged in.

**How we fixed it:** Changed the Sign Out button to call the proper `logout()` function, which:
1. Sends a request to the server saying "destroy my session."
2. The server deletes the session from the database and tells the browser to delete the cookie.
3. The app's cached login status is cleared.
4. Only then does it redirect to the login page.

This was fixed in both the Organiser and Market Manager layouts.

### Problem 5: Duplicate Email Addresses

**What happened:** Nothing had actually gone wrong yet, but there was no protection stopping the same email from being used by multiple accounts. You could theoretically have two organisers with the same email, or a trader and a staff member sharing an email, which would cause confusion and login conflicts.

**Why it mattered:** Since login is based on email, having two accounts with the same email would mean the system wouldn't know which person is trying to log in. It could log you into the wrong account or fail entirely.

**How we fixed it — three layers of protection:**

1. **Database constraints:** We added a "unique" rule directly on the email column in each of the three user tables (traders, staff members, and trader applications). This is like putting a lock at the deepest level — the database itself will refuse to store a duplicate email, no matter what.

2. **Server-side checks:** Before creating any new user, the server now checks across all three tables: "Is this email already used by any staff member, trader, or trader application?" If yes, it sends back a clear error message instead of trying to create the record and hitting the database constraint.

3. **Email normalisation:** All emails are converted to lowercase before being stored. This prevents sneaky duplicates like `John@Example.com` and `john@example.com` being treated as different addresses — they're the same person.

4. **User-friendly error messages:** When someone tries to register or invite with a taken email, the forms now show a clear message like "This email is already in use" instead of a vague "Something went wrong."

---

## Key Security Concepts Used

| Concept | What It Means |
|---|---|
| **Session-based auth** | The server remembers who you are by storing a session. Your browser holds a cookie that acts as the key. |
| **Role-based access** | Each user has a role (organiser, market manager, trader) that determines what they can see and do. |
| **Protected routes** | Pages that check "are you logged in?" before showing content. If not, you're sent to the login page. |
| **Middleware** | Code that runs before a request reaches its destination. Used to check permissions — like a bouncer at the door. |
| **Cookie security** | Settings like `httpOnly` (JavaScript can't read the cookie), `secure` (only sent over encrypted connections), and `sameSite` (controls when cookies are sent). |
| **Invite tokens** | Long random strings used in invite links. Each one is unique and single-use, preventing someone from reusing or guessing a link. |
| **Email uniqueness** | Enforced at the database level and checked before every user creation to prevent duplicate accounts. |

---

## Architecture Summary

```
Browser (your device)
    │
    ├── Login page → sends email + password
    │
    ▼
Express Server (our app)
    │
    ├── Talks to Auth0 → "Is this password correct?"
    ├── Talks to PostgreSQL → "What role does this person have?"
    ├── Creates a session → stored in PostgreSQL
    ├── Sets a cookie → sent back to the browser
    │
    ▼
Protected Pages
    │
    ├── Every request includes the cookie
    ├── Server checks the session → "Who is this person?"
    ├── Middleware checks the role → "Are they allowed here?"
    └── If yes → show the page. If no → block access.
```
