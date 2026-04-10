import "./lib/csrfFetch";
import "./lib/authToken";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { isNativePlatform } from "./lib/capacitor";
import { getTokenFromStorage } from "./lib/capacitorStorage";
import { restoreTokenInMemory } from "./lib/authToken";

if ('serviceWorker' in navigator && import.meta.env.DEV) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((r) => r.unregister());
  });
}

window.__pwaInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__pwaInstallPrompt = e;
});

async function bootstrap() {
  if (isNativePlatform()) {
    try {
      const storedToken = await getTokenFromStorage();
      if (storedToken) {
        restoreTokenInMemory(storedToken);
      }
    } catch {
    }
  }

  createRoot(document.getElementById("root")!).render(<App />);
}

bootstrap();

if ('serviceWorker' in navigator && import.meta.env.PROD && !isNativePlatform()) {
  let refreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((registration) => {
      registration.update();
      setInterval(() => registration.update(), 60 * 1000);

      const awaitStateChange = (sw: ServiceWorker) => {
        sw.addEventListener('statechange', () => {
          if (sw.state === 'activated') {
            if (!refreshing) {
              refreshing = true;
              window.location.reload();
            }
          }
        });
      };

      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }

      registration.addEventListener('updatefound', () => {
        const newSW = registration.installing;
        if (newSW) {
          awaitStateChange(newSW);
          newSW.addEventListener('statechange', () => {
            if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
              newSW.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        }
      });
    }).catch(() => {});
  });
}
