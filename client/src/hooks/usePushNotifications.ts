import { useEffect, useRef } from 'react';

const SESSION_KEY = 'push_notifications_checked';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function usePushNotifications() {
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (attemptedRef.current) return;
    attemptedRef.current = true;

    if (sessionStorage.getItem(SESSION_KEY)) return;

    const setup = async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        sessionStorage.setItem(SESSION_KEY, '1');
        return;
      }

      if (Notification.permission === 'denied') {
        sessionStorage.setItem(SESSION_KEY, '1');
        return;
      }

      try {
        const response = await fetch('/api/push/vapid-key');
        if (!response.ok) {
          sessionStorage.setItem(SESSION_KEY, '1');
          return;
        }
        const data = await response.json();
        if (!data.configured || !data.publicKey) {
          sessionStorage.setItem(SESSION_KEY, '1');
          return;
        }

        const registration = await navigator.serviceWorker.ready;

        const existingSub = await registration.pushManager.getSubscription();
        if (existingSub) {
          await fetch('/api/push/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: existingSub.toJSON() }),
          });
          sessionStorage.setItem(SESSION_KEY, '1');
          return;
        }

        if (Notification.permission === 'default') {
          const permission = await Notification.requestPermission();
          if (permission !== 'granted') {
            sessionStorage.setItem(SESSION_KEY, '1');
            return;
          }
        }

        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(data.publicKey),
        });

        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: subscription.toJSON() }),
        });
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        sessionStorage.setItem(SESSION_KEY, '1');
      }
    };

    const timer = setTimeout(setup, 3000);
    return () => clearTimeout(timer);
  }, []);
}
