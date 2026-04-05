export function sanitizeLogValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  return str.replace(/[\r\n]/g, " ").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").slice(0, 500);
}
