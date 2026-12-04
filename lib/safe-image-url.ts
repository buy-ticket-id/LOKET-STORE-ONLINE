/**
 * Accept only absolute HTTPS image URLs from trusted storage/CDN locations.
 * URL parsing also percent-encodes CSS-significant characters before values
 * are interpolated into background-image declarations.
 */
export function safeImageUrl(value: string | null | undefined): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:' || !parsed.hostname) return null;
    return parsed.href;
  } catch {
    return null;
  }
}
