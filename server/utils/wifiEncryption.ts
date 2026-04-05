import { encryptToken, decryptToken } from "./tokenHash";

const ENCRYPTION_PREFIX = "enc:v1:";

export function encryptWifiPassword(plaintext: string): string {
  return ENCRYPTION_PREFIX + encryptToken(plaintext);
}

export function decryptWifiPassword(ciphertext: string): string | null {
  if (!ciphertext.startsWith(ENCRYPTION_PREFIX)) {
    return ciphertext;
  }
  return decryptToken(ciphertext.slice(ENCRYPTION_PREFIX.length));
}
