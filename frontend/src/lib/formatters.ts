const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Checks whether a string matches standard UUID format.
 *
 * @param value - Candidate identifier string.
 * @returns True when the string is a valid 36-character UUID.
 */
export function isUuid(value: string | null | undefined): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Formats an internal UUID or raw identifier into a short human-readable display code.
 *
 * @param id - Raw identifier or UUID string.
 * @param prefix - Short domain prefix without leading hash (defaults to `'NX'`).
 * @returns Deterministic display code like `#NX-A1B2C3`, or empty string when missing.
 */
export function formatShortCode(id: string | null | undefined, prefix = 'NX'): string {
  if (!id) return '';
  const cleanHex = id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (!cleanHex) return '';
  const code = cleanHex.slice(0, 6).padStart(6, '0');
  const normalizedPrefix = prefix.trim().replace(/^#+/, '').trim().toUpperCase() || 'NX';
  return `#${normalizedPrefix}-${code}`;
}
