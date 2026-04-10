import { Preferences } from '@capacitor/preferences';
import { isNativePlatform } from './capacitor';

const AUTH_TOKEN_KEY = 'auth_token';

export async function saveTokenToStorage(token: string): Promise<void> {
  if (!isNativePlatform()) return;
  await Preferences.set({ key: AUTH_TOKEN_KEY, value: token });
}

export async function getTokenFromStorage(): Promise<string | null> {
  if (!isNativePlatform()) return null;
  const { value } = await Preferences.get({ key: AUTH_TOKEN_KEY });
  return value;
}

export async function removeTokenFromStorage(): Promise<void> {
  if (!isNativePlatform()) return;
  await Preferences.remove({ key: AUTH_TOKEN_KEY });
}
