/**
 * Retrieves the IP address of the client making the request.
 * Checks various headers including 'x-forwarded-for', 'x-real-ip', and 'cf-connecting-ip'
 * to account for proxies such as Vercel or Cloudflare.
 *
 * @param headers - The headers of the incoming request.
 * @returns The client's IP address or 'unknown' if not found.
 */
export function getClientIP(headers: Headers): string {
  // For cases involving proxies such as Vercel and Cloudflare
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0]?.trim() || 'unknown';
  }

  // Check other headers as well
  const realIP = headers.get('x-real-ip');
  if (realIP) {
    return realIP.trim();
  }

  // CF-Connecting-IP (Cloudflare)
  const cfIP = headers.get('cf-connecting-ip');
  if (cfIP) {
    return cfIP.trim();
  }

  return 'unknown';
}
