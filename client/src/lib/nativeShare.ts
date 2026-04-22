import { isNativePlatform } from './capacitor';

interface ShareData {
  title?: string;
  text?: string;
  url?: string;
}

function getWebShare(): ((data: ShareData) => Promise<void>) | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as Navigator & { share?: (data?: ShareData) => Promise<void> };
  if (typeof nav.share !== 'function') return undefined;
  const share = nav.share.bind(nav);
  return (data: ShareData) => share(data);
}

export async function nativeShare(opts: ShareData): Promise<boolean> {
  if (!isNativePlatform()) {
    const webShare = getWebShare();
    if (!webShare) return false;
    try {
      await webShare(opts);
      return true;
    } catch {
      return false;
    }
  }
  try {
    const { Share } = await import('@capacitor/share');
    await Share.share(opts);
    return true;
  } catch {
    return false;
  }
}

export async function hapticTap(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    /* no-op */
  }
}
