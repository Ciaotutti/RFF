import type { CapacitorConfig } from '@capacitor/cli';

// Build-time switch: the installed app loads the production web URL by
// default. Set CAP_ENV=staging or pass a custom CAP_SERVER_URL at build
// time to override (e.g. for staging or a local dev tunnel). Set
// CAP_ENV=bundled to ship a fully self-contained app from `dist/public`.
//
// Examples:
//   npm run cap:build                                                # production (default)
//   CAP_ENV=staging npm run cap:build                                # staging
//   CAP_SERVER_URL=https://my-tunnel.example.com npm run cap:build   # custom
//   CAP_ENV=bundled npm run cap:build                                # offline / bundled
const SERVER_URLS: Record<string, string> = {
  production: 'https://app.realfoodfestival.co.uk',
  staging: 'https://staging-app.realfoodfestival.co.uk',
};

const explicitUrl = process.env.CAP_SERVER_URL;
const capEnv = process.env.CAP_ENV ?? 'production';
const envUrl = capEnv === 'bundled' ? undefined : SERVER_URLS[capEnv] ?? SERVER_URLS.production;
const serverUrl = explicitUrl || envUrl;

const config: CapacitorConfig = {
  appId: 'uk.co.realfoodfestival.traders',
  appName: 'RFF Traders',
  webDir: 'dist/public',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
    ...(serverUrl
      ? {
          url: serverUrl,
          // Allow navigation back to the production host after deep links etc.
          allowNavigation: [new URL(serverUrl).host],
        }
      : {}),
  },
  ios: {
    contentInset: 'always',
    limitsNavigationsToAppBoundDomains: false,
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#1a3a2a',
      showSpinner: true,
      spinnerColor: '#ffffff',
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#1a3a2a',
    },
    Keyboard: {
      resize: 'native',
      resizeOnFullScreen: true,
    },
    Preferences: {
      group: 'RFFTraders',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
