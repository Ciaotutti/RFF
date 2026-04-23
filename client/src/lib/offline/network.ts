import { isNativePlatform } from '@/lib/capacitor';

type Listener = (online: boolean) => void;

const listeners = new Set<Listener>();
let currentOnline: boolean = typeof navigator === 'undefined' ? true : navigator.onLine;
let initialized = false;

export function isOnline(): boolean {
  return currentOnline;
}

function setOnline(next: boolean) {
  if (next === currentOnline) return;
  currentOnline = next;
  Array.from(listeners).forEach((l) => l(next));
}

async function initNative() {
  try {
    const { Network } = await import('@capacitor/network');
    const status = await Network.getStatus();
    setOnline(status.connected);
    Network.addListener('networkStatusChange', (s) => setOnline(s.connected));
  } catch {
    /* ignore */
  }
}

function init() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  window.addEventListener('online', () => setOnline(true));
  window.addEventListener('offline', () => setOnline(false));
  if (isNativePlatform()) {
    initNative();
  }
}

export function subscribeOnline(listener: Listener): () => void {
  init();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// kick off detection on import
init();
