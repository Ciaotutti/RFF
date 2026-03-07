import webpush from 'web-push';
import { storage } from '../storage';

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:info@realfoodfestival.co.uk';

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
  if (!ensureConfigured()) return;

  try {
    const subscriptions = await storage.getPushSubscriptionsByTraderId(traderId);
    if (subscriptions.length === 0) return;

    const payload = JSON.stringify({ title, body, url: url || '/trader/notifications' });

    await Promise.allSettled(
      subscriptions.map((sub) => sendToSubscription(sub, payload))
    );
  } catch (error) {
    console.error('sendPushToTrader error:', error);
  }
}

export async function sendPushToAllStaff(
  title: string,
  body: string,
  url?: string
): Promise<void> {
  if (!ensureConfigured()) return;

  try {
    const subscriptions = await storage.getAllStaffPushSubscriptions();
    if (subscriptions.length === 0) return;

    const payload = JSON.stringify({ title, body, url: url || '/organiser/notifications' });

    await Promise.allSettled(
      subscriptions.map((sub) => sendToSubscription(sub, payload))
    );
  } catch (error) {
    console.error('sendPushToAllStaff error:', error);
  }
}
