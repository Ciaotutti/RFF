import webpush from 'web-push';
import { GoogleAuth } from 'google-auth-library';
import { storage } from '../storage';

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:info@realfoodfestival.co.uk';

// Firebase Cloud Messaging (FCM) HTTP v1 API.
//
// We accept service-account credentials in either of two shapes so the
// secret can be stored as a single JSON blob (preferred) or as discrete
// fields. All variants are loaded from environment variables — no
// credentials live in code.
//
//  1. FIREBASE_SERVICE_ACCOUNT_JSON  – the entire service-account JSON
//     downloaded from the Firebase console (recommended).
//  2. FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
//     – the three fields pulled out individually. \n escapes inside the
//     private key are normalised back to real newlines.
//
// If none of the above are set, native push is silently disabled with a
// single startup warning so the rest of the app keeps working.
type FcmCreds = { projectId: string; clientEmail: string; privateKey: string };

function loadFcmCreds(): FcmCreds | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
        };
      }
    } catch (err) {
      console.error('Native push: FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON');
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (projectId && clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, '\n'),
    };
  }
  return null;
}

let fcmCreds: FcmCreds | null | undefined;
let fcmAuth: GoogleAuth | null = null;
let fcmWarned = false;

function getFcm(): { creds: FcmCreds; auth: GoogleAuth } | null {
  if (fcmCreds === undefined) {
    fcmCreds = loadFcmCreds();
    if (fcmCreds) {
      fcmAuth = new GoogleAuth({
        credentials: {
          client_email: fcmCreds.clientEmail,
          private_key: fcmCreds.privateKey,
        },
        scopes: ['https://www.googleapis.com/auth/firebase.messaging'],
      });
    }
  }
  if (!fcmCreds || !fcmAuth) {
    if (!fcmWarned) {
      console.warn('Native push: Firebase credentials not configured, native push disabled');
      fcmWarned = true;
    }
    return null;
  }
  return { creds: fcmCreds, auth: fcmAuth };
}

async function sendToNativeTokens(
  tokens: { token: string; platform: string }[],
  title: string,
  body: string,
  url: string,
): Promise<void> {
  if (tokens.length === 0) return;
  const fcm = getFcm();
  if (!fcm) return;

  let accessToken: string | null | undefined;
  try {
    const client = await fcm.auth.getClient();
    const tokenResp = await client.getAccessToken();
    accessToken = tokenResp.token;
  } catch (err) {
    console.error('Native push: failed to mint FCM access token:', err);
    return;
  }
  if (!accessToken) return;

  const endpoint = `https://fcm.googleapis.com/v1/projects/${fcm.creds.projectId}/messages:send`;

  await Promise.allSettled(tokens.map(async (t) => {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: {
            token: t.token,
            notification: { title, body },
            data: { url },
            apns: {
              payload: {
                aps: {
                  alert: { title, body },
                  sound: 'default',
                  'mutable-content': 1,
                },
              },
            },
            android: {
              priority: 'HIGH',
              notification: { click_action: url, sound: 'default' },
            },
          },
        }),
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        // FCM v1 returns 404 / 400 with errors[].errorCode for stale tokens.
        if (
          resp.status === 404 ||
          /UNREGISTERED|INVALID_ARGUMENT|registration-token-not-registered/i.test(text)
        ) {
          await storage.deleteDeviceToken(t.token);
        } else {
          console.error(`Native push failed (${resp.status}):`, text.substring(0, 300));
        }
      }
    } catch (err) {
      console.error('Native push send error:', err);
    }
  }));
}

let configured = false;
function ensureConfigured() {
  if (configured) return true;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.warn('Web Push: VAPID keys not configured, push notifications disabled');
    return false;
  }
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  configured = true;
  return true;
}

async function sendToSubscription(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: string
): Promise<boolean> {
  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.p256dh,
          auth: subscription.auth,
        },
      },
      payload
    );
    return true;
  } catch (error: any) {
    if (error.statusCode === 410 || error.statusCode === 404) {
      await storage.deletePushSubscription(subscription.endpoint);
    } else {
      console.error(`Push notification failed for endpoint ${subscription.endpoint.substring(0, 50)}:`, error.message);
    }
    return false;
  }
}

export async function sendPushToTrader(
  traderId: string,
  title: string,
  body: string,
  url?: string
): Promise<void> {
  const targetUrl = url || '/trader/notifications';
  const webConfigured = ensureConfigured();
  try {
    const [subscriptions, nativeTokens] = await Promise.all([
      webConfigured ? storage.getPushSubscriptionsByTraderId(traderId) : Promise.resolve([]),
      storage.getDeviceTokensByTraderId(traderId),
    ]);

    if (webConfigured && subscriptions.length > 0) {
      const payload = JSON.stringify({ title, body, url: targetUrl });
      await Promise.allSettled(subscriptions.map((sub) => sendToSubscription(sub, payload)));
    }
    await sendToNativeTokens(nativeTokens, title, body, targetUrl);
  } catch (error) {
    console.error('sendPushToTrader error:', error);
  }
}

export async function sendPushToAllStaff(
  title: string,
  body: string,
  url?: string
): Promise<void> {
  const targetUrl = url || '/organiser/notifications';
  const webConfigured = ensureConfigured();
  try {
    const [subscriptions, nativeTokens] = await Promise.all([
      webConfigured ? storage.getAllStaffPushSubscriptions() : Promise.resolve([]),
      storage.getAllStaffDeviceTokens(),
    ]);

    if (webConfigured && subscriptions.length > 0) {
      const payload = JSON.stringify({ title, body, url: targetUrl });
      await Promise.allSettled(subscriptions.map((sub) => sendToSubscription(sub, payload)));
    }
    await sendToNativeTokens(nativeTokens, title, body, targetUrl);
  } catch (error) {
    console.error('sendPushToAllStaff error:', error);
  }
}
