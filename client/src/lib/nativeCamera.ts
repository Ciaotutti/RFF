import { isNativePlatform } from './capacitor';

/**
 * Capture or pick a photo using the native camera/gallery on iOS / Android,
 * returning a browser-friendly `File` object that the existing upload code
 * can hand to `FormData`.
 *
 * Returns `null` if the user cancels, if Capacitor isn't available, or if
 * the platform/web fallback should handle it.
 */
export async function takeNativePhoto(opts?: {
  source?: 'camera' | 'gallery' | 'prompt';
  fileName?: string;
}): Promise<File | null> {
  if (!isNativePlatform()) return null;

  const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
  const sourceMap = {
    camera: CameraSource.Camera,
    gallery: CameraSource.Photos,
    prompt: CameraSource.Prompt,
  } as const;

  try {
    const photo = await Camera.getPhoto({
      quality: 80,
      allowEditing: false,
      resultType: CameraResultType.Base64,
      source: sourceMap[opts?.source ?? 'prompt'],
      saveToGallery: false,
      correctOrientation: true,
    });
    if (!photo.base64String) return null;

    const ext = (photo.format || 'jpeg').toLowerCase();
    const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const bytes = base64ToUint8Array(photo.base64String);
    const fileName = opts?.fileName || `photo_${Date.now()}.${ext === 'jpeg' ? 'jpg' : ext}`;
    return new File([bytes], fileName, { type: mime });
  } catch (err) {
    // User cancelled or denied permission — let the caller fall through
    // to the web file input. Throw on real errors so the caller can show a toast.
    const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
    if (message.includes('cancel') || message.includes('user denied')) return null;
    throw err;
  }
}

function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
