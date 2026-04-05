const SAFE_PROTOCOL_RE = /^https?:|^mailto:|^tel:/i;

export function safeUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (SAFE_PROTOCOL_RE.test(trimmed)) return trimmed;
  return undefined;
}
