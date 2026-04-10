import { useState, useEffect, useRef } from 'react';
import { isNativePlatform } from '@/lib/capacitor';

const DISMISSED_KEY = 'pwa-install-dismissed';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface NavigatorStandalone extends Navigator {
  standalone?: boolean;
}

declare global {
  interface Window {
    __pwaInstallPrompt: Event | null;
  }
}

export function usePwaInstall() {
  const [showBanner, setShowBanner] = useState(false);
  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (isNativePlatform()) return;

    const nav = window.navigator as NavigatorStandalone;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      nav.standalone === true;

    if (isStandalone) return;

    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!isMobile) return;

    const dismissed = localStorage.getItem(DISMISSED_KEY);
    if (dismissed) return;

    if (window.__pwaInstallPrompt) {
      deferredPrompt.current = window.__pwaInstallPrompt as BeforeInstallPromptEvent;
      window.__pwaInstallPrompt = null;
      setShowBanner(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      deferredPrompt.current = e as BeforeInstallPromptEvent;
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt.current) return;
    await deferredPrompt.current.prompt();
    const { outcome } = await deferredPrompt.current.userChoice;
    deferredPrompt.current = null;
    setShowBanner(false);
    if (outcome === 'accepted') {
      localStorage.setItem(DISMISSED_KEY, 'true');
    }
  };

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, 'true');
    setShowBanner(false);
  };

  return { showBanner, install, dismiss };
}
