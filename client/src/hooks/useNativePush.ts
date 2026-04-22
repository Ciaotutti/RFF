import { useEffect, useRef } from 'react';
import { isNativePlatform, getPlatform } from '@/lib/capacitor';
import { useAuth } from '@/hooks/useAuth';

const SESSION_KEY = 'native_push_registered';

/**
 * Registers the device with APNs / FCM on native and posts the resulting
 * token to the server so the existing notification fan-out can deliver
 * pushes to the device. No-op on web.
 *
 * Server endpoint: `POST /api/push/native-register` — see
 * `server/routes/notifications.ts`.
 */
export function useNativePush() {
  const { isAuthenticated, user } = useAuth();
  const startedRef = useRef(false);

  useEffect(() => {
    if (!isNativePlatform() || !isAuthenticated || !user?.entityId) return;
    if (startedRef.current) return;
    if (sessionStorage.getItem(SESSION_KEY)) return;
    startedRef.current = true;

    let removeRegister: (() => void) | null = null;
    let removeError: (() => void) | null = null;
    let removeReceived: (() => void) | null = null;
    let removeAction: (() => void) | null = null;

    (async () => {
      try {
        const { PushNotifications } = await import('@capacitor/push-notifications');

        const perm = await PushNotifications.checkPermissions();
        let granted = perm.receive === 'granted';
        if (!granted) {
          const req = await PushNotifications.requestPermissions();
          granted = req.receive === 'granted';
        }
        if (!granted) {
          sessionStorage.setItem(SESSION_KEY, '1');
          return;
        }

        const regHandle = await PushNotifications.addListener('registration', async (token) => {
          try {
            await fetch('/api/push/native-register', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ token: token.value, platform: getPlatform() }),
            });
            sessionStorage.setItem(SESSION_KEY, '1');
          } catch {
            /* swallow — we'll retry next launch */
          }
        });
        removeRegister = () => { regHandle.remove().catch(() => {}); };

        const errHandle = await PushNotifications.addListener('registrationError', () => {
          sessionStorage.setItem(SESSION_KEY, '1');
        });
        removeError = () => { errHandle.remove().catch(() => {}); };

        const recvHandle = await PushNotifications.addListener('pushNotificationReceived', () => {
          /* foreground handling: existing in-app socket events refresh the bell */
        });
        removeReceived = () => { recvHandle.remove().catch(() => {}); };

        const actHandle = await PushNotifications.addListener('pushNotificationActionPerformed', (event) => {
          const url = event.notification.data?.url;
          if (typeof url === 'string' && url.startsWith('/')) {
            window.location.href = url;
          }
        });
        removeAction = () => { actHandle.remove().catch(() => {}); };

        await PushNotifications.register();
      } catch {
        /* native push unavailable — silently ignore */
      }
    })();

    return () => {
      removeRegister?.();
      removeError?.();
      removeReceived?.();
      removeAction?.();
    };
  }, [isAuthenticated, user?.entityId]);
}
