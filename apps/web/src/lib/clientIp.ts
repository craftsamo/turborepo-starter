/**
 * Reads the address of the caller from the headers of a request, to tell
 * callers apart.
 *
 * Takes the last entry of `x-forwarded-for`, which the proxy in front of the
 * app adds after whatever the caller sent. That is the caller's address only
 * when every request comes through exactly one proxy that adds or overwrites
 * the header:
 *
 * - A caller that reaches the app without the proxy chooses the whole header,
 *   and so its address.
 * - With a load balancer that also adds its own address, or a CDN in front of
 *   the proxy, the last entry is theirs and many callers share it. Read an
 *   entry further from the end there.
 *
 * Without an entry it falls back to `x-real-ip` and then `cf-connecting-ip`,
 * which a caller can send too unless the proxy sets them.
 * @param headers - The headers of the request.
 * @returns The address, or `unknown` when no header holds one.
 */
export function getClientIP(headers: Headers): string {
  return (
    headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ||
    headers.get('x-real-ip')?.trim() ||
    headers.get('cf-connecting-ip')?.trim() ||
    'unknown'
  );
}
