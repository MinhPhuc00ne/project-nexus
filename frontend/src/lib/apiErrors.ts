import axios from 'axios';
import i18n from '../i18n';
import { normalizeLanguage } from '../i18n/config';

function messages(value: unknown): string[] {
  const values = Array.isArray(value) ? value : [value];
  return values
    .filter((item): item is string => typeof item === 'string' && !!item.trim())
    .map((item) => item.trim());
}

/**
 * Extracts deduplicated localized error messages from a backend API error payload.
 *
 * @param payload - Unknown response body from Axios error
 * @returns Array of normalized error strings
 */
export function getApiErrorMessages(payload: unknown): string[] {
  if (!payload || typeof payload !== 'object') return [];
  const record = payload as { errors?: unknown; message?: unknown; errorCode?: unknown };
  const errors = messages(record.errors);
  if (errors.length > 0) {
    return [...new Set(errors)];
  }

  if (typeof record.errorCode === 'string' && record.errorCode.trim()) {
    const lang = normalizeLanguage(i18n.resolvedLanguage || i18n.language);
    const code = record.errorCode.trim();
    const translated = i18n.getResource(lang, 'errors', `codes.${code}`) as unknown;
    if (typeof translated === 'string' && translated.trim()) {
      return [translated];
    }
  }

  return [];
}

/**
 * Formats a localized user-facing error message from a backend API payload.
 *
 * @param payload - Unknown response body from Axios error
 * @param fallback - Optional fallback text
 * @returns Localized error string
 */
export function getApiErrorMessage(payload: unknown, fallback?: string): string {
  const resolvedFallback = fallback ?? i18n.t('errors:default');
  return getApiErrorMessages(payload).join(' · ') || resolvedFallback;
}

/**
 * Represents an intentionally localized, user-safe validation or domain error
 * created inside frontend services or form validators.
 */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserFacingError';
  }
}

/**
 * Converts any caught error value into a safe, localized user-facing message,
 * suppressing raw backend, Axios, Prisma, or system Error messages.
 *
 * @param error - Unknown caught error value
 * @param fallback - Optional fallback text
 * @returns Localized user-facing error string
 */
export function toUserErrorMessage(error: unknown, fallback?: string): string {
  const resolvedFallback = fallback ?? i18n.t('errors:default');
  if (
    error instanceof Error &&
    (error.name === 'ApiRequestError' ||
      error.name === 'RegistrationError' ||
      error.name === 'UserFacingError' ||
      error.name === 'GhnDispatchUnverifiedError')
  ) {
    return error.message || resolvedFallback;
  }
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return i18n.t('errors:network');
    }
    return getApiErrorMessage(error.response.data, resolvedFallback);
  }
  if (error && typeof error === 'object' && 'response' in error) {
    const responseData = (error as { response?: { data?: unknown } }).response?.data;
    return getApiErrorMessage(responseData, resolvedFallback);
  }
  return resolvedFallback;
}
