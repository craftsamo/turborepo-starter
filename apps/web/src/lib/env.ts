/**
 * The base URL used when `WEB_BASE_URL` is unset or blank.
 */
export const DEFAULT_BASE_URL = 'http://localhost';

/**
 * Resolves the site base URL from `WEB_BASE_URL`, read at call time.
 *
 * A missing, empty or whitespace-only value is treated as unset. The value is
 * otherwise returned trimmed and unvalidated.
 * @returns The trimmed `WEB_BASE_URL`, or {@link DEFAULT_BASE_URL} when blank.
 */
export function getBaseUrl(): string {
  return process.env.WEB_BASE_URL?.trim() || DEFAULT_BASE_URL;
}
