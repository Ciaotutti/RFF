import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { isNativePlatform, isAndroid, isIos } from '@/lib/capacitor';

/**
 * Wires up the small Capacitor lifecycle plumbing that makes the wrapped web
 * app feel native:
 *
 * - status bar styling on every navigation
 * - Android hardware back button navigates inside the SPA instead of exiting
 * - keyboard show/hide events publish CSS variables so layouts can react
 * - splash screen is hidden once React mounts (in case `launchAutoHide` misses)
 *
 * Safe no-op on the web. All plugin imports are dynamic so the web bundle
 * doesn't pay the cost.
 */
export function useCapacitorBridge() {
  const [location, setLocation] = useLocation();

  // Hide splash screen + status bar setup, once on mount.
  useEffect(() => {
    if (!isNativePlatform()) return;
    let cancelled = false;
    (async () => {
      try {
        const { SplashScreen } = await import('@capacitor/splash-screen');
        await SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {});
        if (cancelled) return;

        const { StatusBar, Style } = await import('@capacitor/status-bar');
        // RFF brand bar is dark green, so use light text/icons everywhere.
        await StatusBar.setStyle({ style: Style.Light }).catch(() => {});
        if (isAndroid()) {
          await StatusBar.setBackgroundColor({ color: '#1a3a2a' }).catch(() => {});
          await StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
        }
      } catch {
        /* ignore */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Android hardware back button: go back in the SPA history instead of exiting.
  useEffect(() => {
    if (!isNativePlatform() || !isAndroid()) return;
    let removeFn: (() => void) | null = null;
    (async () => {
      try {
        const { App } = await import('@capacitor/app');
        const handle = await App.addListener('backButton', ({ canGoBack }) => {
          // Don't accidentally exit the app from a deep page mid-form.
          if (window.history.length > 1 && canGoBack !== false) {
            window.history.back();
          } else if (location !== '/dashboard' && location !== '/organiser/dashboard' && location !== '/market-manager') {
            // From a top-level page that isn't a dashboard, send the user home.
            setLocation('/');
          } else {
            App.exitApp().catch(() => {});
          }
        });
        removeFn = () => { handle.remove().catch(() => {}); };
      } catch {
        /* ignore */
      }
    })();
    return () => { removeFn?.(); };
  }, [location, setLocation]);

  // Keyboard show/hide → publish CSS var so callers can adjust padding.
  useEffect(() => {
    if (!isNativePlatform()) return;
    let removeShow: (() => void) | null = null;
    let removeHide: (() => void) | null = null;
    (async () => {
      try {
        const { Keyboard } = await import('@capacitor/keyboard');
        const showHandle = await Keyboard.addListener('keyboardWillShow', (info) => {
          document.documentElement.style.setProperty('--keyboard-height', `${info.keyboardHeight}px`);
          document.documentElement.classList.add('keyboard-open');
        });
        const hideHandle = await Keyboard.addListener('keyboardWillHide', () => {
          document.documentElement.style.setProperty('--keyboard-height', `0px`);
          document.documentElement.classList.remove('keyboard-open');
        });
        removeShow = () => { showHandle.remove().catch(() => {}); };
        removeHide = () => { hideHandle.remove().catch(() => {}); };
      } catch {
        /* ignore */
      }
    })();
    return () => {
      removeShow?.();
      removeHide?.();
    };
  }, []);

  // iOS edge-swipe back is the WebView default; nothing extra needed beyond
  // making sure we don't trap touch events globally. (We don't.) This effect
  // is here so the contract is documented in one place.
  useEffect(() => {
    if (!isNativePlatform() || !isIos()) return;
  }, []);
}
