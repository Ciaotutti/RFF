import webpush from 'web-push';
import { storage } from '../storage';

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:info@realfoodfestival.co.uk';
const FCM_SERVER_KEY = process.env.FCM_SERVER_KEY;

let configured = false;
let fcmWarned = false;

async function sendToNativeTokens(
  tokens: { token: string; platform: string }[],
  title: string,
  body: string,
  url: string,
): Promise<void> {
  if (tokens.length === 0) return;
  if (!FCM_SERVER_KEY) {
    if (!fcmWarned) {
      console.warn('Native push: FCM_SERVER_KEY not configured, native push disabled');
      fcmWarned = true;
    }
    return;
  }
  await Promise.allSettled(tokens.map(async (t) => {
    try {
      const resp = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Authorization': `key=${FCM_SERVER_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: t.token,
          notification: { title, body, click_action: url },
          data: { url },
        }),
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        if (resp.status === 404 || /NotRegistered|InvalidRegistration/.test(text)) {
          await storage.deleteDeviceToken(t.token);
        } else {
          console.error(`Native push failed (${resp.status}):`, text.substring(0, 200));
        }
      }
    } catch (err) {
      console.error('Native push send error:', err);
    }
  }));
}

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
