# RFF Traders Mobile App — Build & Submission Guide

The mobile app is a Capacitor wrapper around the existing web app at
`https://app.realfoodfestival.co.uk`. The web app is the single source of
truth — every native code path feature-detects at runtime and falls back to
the web equivalent.

- **Bundle ID**: `uk.co.realfoodfestival.traders`
- **Display name**: RFF Traders
- **Min iOS**: 14.0 · **Min Android SDK**: 23 (Android 6.0)
- **Current version**: `1.1.0` (build `2`)

---

## 1. Environment switching

`capacitor.config.ts` reads `CAP_SERVER_URL` and `CAP_ENV` at build time:

| `CAP_ENV`        | Server                                       |
|------------------|----------------------------------------------|
| `production` (default) | `https://app.realfoodfestival.co.uk`     |
| `staging`        | `https://staging-app.realfoodfestival.co.uk` |
| _custom_         | Whatever you pass via `CAP_SERVER_URL`       |
| `bundled`        | No remote URL — ships `dist/public` directly |

```bash
# Production build (default)
npm run cap:build

# Staging build
CAP_ENV=staging npm run cap:build

# Custom server (e.g. dev tunnel)
CAP_SERVER_URL=https://my-tunnel.example.com npm run cap:build
```

---

## 2. Generate icons & splash screens

Source assets live in `resources/`:

- `resources/icon.png` — 1024×1024 app icon
- `resources/splash.png` — 2732×2732 splash artwork

Regenerate platform assets with:

```bash
npx capacitor-assets generate --assetPath resources
```

The generator writes every required slot under
`ios/App/App/Assets.xcassets/AppIcon.appiconset` (a single 1024×1024
universal icon — Xcode auto-derives the smaller sizes) and
`ios/App/App/Assets.xcassets/Splash.imageset` (1×, 2×, 3× plus dark mode).
Both are already populated and committed; only re-run if the source
artwork changes.

---

## 3. Privacy manifest

`ios/App/App/PrivacyInfo.xcprivacy` declares:

- The data categories the app collects (email, name, phone, photos,
  user-generated content, push device IDs, anonymous crash + perf data),
  all marked **not used for tracking** and **app functionality** only.
- The "required reason" APIs used by Capacitor + the WebView:
  `NSUserDefaults` (CA92.1), `FileTimestamp` (C617.1), `DiskSpace`
  (E174.1), `SystemBootTime` (35F9.1).

This file is registered in `App.xcodeproj` and copied into the bundle
automatically. Update it if you add SDKs that collect additional data
categories.

---

## 4. Push notifications (APNs / FCM via Firebase)

The app registers with the OS on startup (see `useNativePush`) and POSTs
the device token to `POST /api/push/native-register`. Tokens are stored
in `device_push_tokens` alongside the existing web push subscriptions.

Server-side fan-out lives in `server/services/pushNotifications.ts` and
delivers to **both** web and native subscribers. Native delivery uses the
**FCM HTTP v1 API** authenticated via a Firebase service account, so the
deprecated FCM Legacy `FCM_SERVER_KEY` is no longer used.

### One-time Firebase setup

1. Create a Firebase project at <https://console.firebase.google.com>.
2. Add an **iOS app** with bundle ID `uk.co.realfoodfestival.traders`.
   Download `GoogleService-Info.plist` and drop it into
   `ios/App/App/` (alongside `Info.plist`). In Xcode, drag it onto the
   `App` target and tick "Copy items if needed" so it joins the bundle.
3. (Android) add an **Android app** with package
   `uk.co.realfoodfestival.traders`, download `google-services.json`,
   and drop it into `android/app/`. The Gradle build auto-applies the
   Google Services plugin when the file is present.
4. In the iOS app's Apple Developer portal, generate an **APNs Auth Key
   (.p8)** and upload it to *Firebase Console → Project Settings → Cloud
   Messaging → Apple app configuration*. This is what lets FCM bridge
   pushes to APNs.
5. In Xcode, open the `App` target → *Signing & Capabilities* and add
   the **Push Notifications** capability and the **Background Modes →
   Remote notifications** capability.
6. In Firebase Console → Project Settings → **Service accounts**, click
   "Generate new private key". Save the JSON file securely.

### Server credentials

Set **one** of the following as a secret on the Replit server (the
service-account JSON variant is preferred):

| Secret                            | Notes                                            |
|-----------------------------------|--------------------------------------------------|
| `FIREBASE_SERVICE_ACCOUNT_JSON`   | Paste the entire downloaded service-account JSON |
| `FIREBASE_PROJECT_ID`             | OR set these three together                      |
| `FIREBASE_CLIENT_EMAIL`           |                                                  |
| `FIREBASE_PRIVATE_KEY`            | `\n` escapes are normalised back to newlines     |

If neither is set the server logs a single warning at startup and
silently skips native pushes (web push still works).

---

## 5. Native plugins in use

| Plugin | Used for |
|--------|----------|
| `@capacitor/camera` | Document upload + Site Diary photos (with web fallback) |
| `@capacitor/push-notifications` | APNs/FCM registration |
| `@capacitor/keyboard` | `adjustResize` + keyboard-aware viewport |
| `@capacitor/haptics` | Tactile feedback on share/native actions |
| `@capacitor/app` | Android hardware back button + deep links |
| `@capacitor/network` | Offline detection |
| `@capacitor/filesystem` | Local cache for downloaded documents |
| `@capacitor/share` | Native share sheet |
| `@capacitor/preferences` | Auth token storage (already in use) |
| `@capacitor/status-bar` + `@capacitor/splash-screen` | Brand chrome |

All native calls are wrapped in helpers under `client/src/lib/` and
`client/src/hooks/` and short-circuit via `isNativePlatform()` when
running in a normal browser.

---

## 6. Permissions strings

- **iOS** — `ios/App/App/Info.plist`
  - `NSCameraUsageDescription` — document and site-diary photo capture.
  - `NSPhotoLibraryUsageDescription` /
    `NSPhotoLibraryAddUsageDescription` — attaching and saving images.
  - `NSMicrophoneUsageDescription` — only for site-diary video capture.
  - `UIBackgroundModes`: `remote-notification` (APNs).
  - `NSAppTransportSecurity.NSAllowsArbitraryLoads = false` — HTTPS only.
- **Android** — `android/app/src/main/AndroidManifest.xml`
  - `CAMERA`, `READ_MEDIA_IMAGES`, `POST_NOTIFICATIONS`, `INTERNET`,
    `ACCESS_NETWORK_STATE`
  - `android:windowSoftInputMode="adjustResize"`
  - HTTPS deep-link intent filter for `app.realfoodfestival.co.uk`

---

## 7. Versioning

Bump in three places before each store submission:

- `package.json` → `version` (semver — currently `1.1.0`)
- `ios/App/App.xcodeproj/project.pbxproj` →
  `CURRENT_PROJECT_VERSION` and `MARKETING_VERSION` (both Debug/Release
  configs)
- `android/app/build.gradle` → `versionCode` (integer, +1 every release)
  and `versionName` (semver string)

---

## 8. Mac handoff — building & submitting to the App Store

Everything below runs on **your Mac** (Xcode + a paid Apple Developer
account are required — Replit can't sign or upload binaries).

### Prerequisites on the Mac
1. macOS with the latest **Xcode** + Command Line Tools.
2. **Node.js 20+** and **npm**.
3. **CocoaPods** (`sudo gem install cocoapods` or `brew install cocoapods`).
4. An **Apple Developer Program** membership ($99/yr) signed in to
   Xcode (Xcode → Settings → Accounts).

### Pulling the project
```bash
# 1. Clone or download the repo, then:
npm install

# 2. Compile the web bundle and copy it into ios/ (and android/):
npm run cap:build       # = npm run build && npx cap sync

# 3. (one-time, after cloning) install CocoaPods deps:
cd ios/App && pod install && cd ../..

# 4. Drop GoogleService-Info.plist into ios/App/App/
#    (download from Firebase Console — see section 4).

# 5. Open the iOS workspace in Xcode:
npm run cap:open:ios
```

> Always open `App.xcworkspace` (Capacitor opens the right one for you),
> not `App.xcodeproj` — CocoaPods needs the workspace.

### In Xcode
1. Select the **App** target → *Signing & Capabilities*.
   - Tick **Automatically manage signing**.
   - Pick your **Team** (the Apple Developer account).
   - Confirm bundle ID is `uk.co.realfoodfestival.traders`.
   - Confirm **Push Notifications** and **Background Modes → Remote
     notifications** are listed (add them with the `+ Capability`
     button if not).
2. Choose **Any iOS Device (arm64)** as the run destination.
3. **Product → Archive**. The Organizer opens once the build finishes.
4. **Distribute App → App Store Connect → Upload**, follow the prompts.
5. After processing in App Store Connect (usually 5–30 minutes), the
   build appears under TestFlight.

### Pre-submission checklist
- [ ] Apple Developer Program membership active.
- [ ] App Store Connect record created for bundle ID
      `uk.co.realfoodfestival.traders` with the right name, primary
      language, SKU.
- [ ] App icon, screenshots (6.7", 6.5", 5.5" iPhone, optionally 12.9"
      iPad), preview video (optional), promotional text, description,
      keywords, support URL, marketing URL filled in.
- [ ] **Privacy questionnaire** answered consistently with
      `PrivacyInfo.xcprivacy` (account info collected, linked to the
      user, not used for tracking).
- [ ] Privacy policy URL set to
      `https://app.realfoodfestival.co.uk/privacy`.
- [ ] Demo account credentials provided to the App Review team in the
      *App Review Information* section so they can sign in.
- [ ] Push notification capability + APNs key uploaded to Firebase.
- [ ] `GoogleService-Info.plist` is present in
      `ios/App/App/` and inside the build target.
- [ ] Smoke-tested via **TestFlight** on a physical iPhone:
      login persists, push prompt appears + token is registered,
      camera + photo library upload work, deep links open in-app,
      offline banner shows in airplane mode.
- [ ] Version + build numbers bumped (section 7).

---

## 9. App Store / Play Store metadata

- **Category**: Business
- **Short description**: "Manage your Real Food Festival market trading
  from your phone — applications, documents, schedules, and on-site
  updates."
- **Privacy policy**: <https://app.realfoodfestival.co.uk/privacy>
- **Support URL**: <https://app.realfoodfestival.co.uk/support>

---

## 10. On-device smoke test

Run through this checklist on a real device before each release:

- [ ] App opens, splash screen shows brand colours, then loads the web app
- [ ] Login works and persists across app restarts (token stored via
      Preferences, not just cookies)
- [ ] Push notification permission prompt appears on first launch and the
      device token is POSTed to `/api/push/native-register`
- [ ] Sending a test notification from the server reaches the device as
      a real banner / lock-screen alert
- [ ] "Take Photo" + "Choose from Gallery" upload a document successfully
- [ ] Site Diary photo capture works on both create and edit
- [ ] Pull-to-refresh works on Markets / Documents / Site Diary
- [ ] Hardware back button (Android) navigates back, exits at root
- [ ] Keyboard does not cover input fields on long forms
- [ ] Offline banner appears when airplane mode is toggled
- [ ] Deep link `https://app.realfoodfestival.co.uk/trader/dashboard`
      opens inside the app
