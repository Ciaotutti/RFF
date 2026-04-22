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

```bash
# Production build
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

> If the generator errors out with `DOMParser.parseFromString ... mimeType
> "undefined"`, upgrade `@xmldom/xmldom` locally or run on macOS — the
> output assets will still be written correctly to `ios/App/App/Assets.xcassets`
> and `android/app/src/main/res/mipmap-*` once the parse step succeeds.

---

## 3. Push notifications (APNs / FCM)

The app registers with the OS on startup (see `useNativePush`) and POSTs the
device token to `POST /api/push/native-register`. Tokens are stored in the
`device_push_tokens` table alongside the existing web push subscriptions.

Server-side fan-out lives in `server/services/pushNotifications.ts` and
delivers to **both** web and native subscribers. Native delivery uses FCM's
HTTP send endpoint and is gated on the `FCM_SERVER_KEY` environment variable
(no-op when unset, with a single warning at startup).

To enable native push end-to-end:

1. **Android** — add `android/app/google-services.json` from the Firebase
   console. The Gradle build auto-applies the Google Services plugin when
   the file is present.
2. **iOS** — in Xcode, enable Push Notifications + Background Modes
   (Remote notifications) under *Signing & Capabilities*, then upload your
   APNs auth key to Firebase. Capacitor's push plugin bridges APNs through
   FCM, so the same `FCM_SERVER_KEY` is used for both platforms.
3. Set the `FCM_SERVER_KEY` secret on the server.

---

## 4. Native plugins in use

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
`client/src/hooks/` and short-circuit via `isNativePlatform()` when running
in a normal browser.

---

## 5. Permissions strings

- **iOS** — `ios/App/App/Info.plist`
  - `NSCameraUsageDescription`: "RFF Traders uses the camera so you can
    photograph compliance documents and site diary entries."
  - `NSPhotoLibraryUsageDescription` / `NSPhotoLibraryAddUsageDescription`:
    similar wording.
  - `UIBackgroundModes`: `remote-notification`
- **Android** — `android/app/src/main/AndroidManifest.xml`
  - `CAMERA`, `READ_MEDIA_IMAGES`, `POST_NOTIFICATIONS`, `INTERNET`,
    `ACCESS_NETWORK_STATE`
  - `android:windowSoftInputMode="adjustResize"`
  - HTTPS deep-link intent filter for `app.realfoodfestival.co.uk`

---

## 6. Versioning

Bump in two places before each store submission:

- `android/app/build.gradle` → `versionCode` (integer, +1 every release)
  and `versionName` (semver string)
- `ios/App/App.xcodeproj/project.pbxproj` →
  `CURRENT_PROJECT_VERSION` and `MARKETING_VERSION` (both Debug/Release
  configs)

---

## 7. Build & submit

```bash
# 1. Compile web assets and copy them into the native projects
npm run cap:build

# 2. iOS — opens Xcode
npm run cap:open:ios
#   - Select "Any iOS Device" → Product → Archive → Distribute App

# 3. Android — opens Android Studio
npm run cap:open:android
#   - Build → Generate Signed Bundle / APK → Android App Bundle
```

### App Store / Play Store metadata

- **Category**: Business
- **Short description**: "Manage your Real Food Festival market trading
  from your phone — applications, documents, schedules, and on-site
  updates."
- **Privacy policy**: https://app.realfoodfestival.co.uk/privacy
- **Support URL**: https://app.realfoodfestival.co.uk/support

---

## 8. On-device smoke test

Run through this checklist on a real device before each release:

- [ ] App opens, splash screen shows brand colours, then loads the web app
- [ ] Login works and persists across app restarts (token stored via
      Preferences, not just cookies)
- [ ] Push notification permission prompt appears on first launch and the
      device token is POSTed to `/api/push/native-register`
- [ ] "Take Photo" + "Choose from Gallery" upload a document successfully
- [ ] Site Diary photo capture works on both create and edit
- [ ] Pull-to-refresh works on Markets / Documents / Site Diary
- [ ] Hardware back button (Android) navigates back, exits at root
- [ ] Keyboard does not cover input fields on long forms
- [ ] Offline banner appears when airplane mode is toggled
- [ ] Deep link `https://app.realfoodfestival.co.uk/trader/dashboard`
      opens inside the app
