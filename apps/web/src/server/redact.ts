import { BaseError } from 'viem';

/** `value` with every address replaced, so a log line never ties a failure to a person. */
export function redactAddresses(value: string): string {
  return value.replace(/0x[0-9a-f]{40}/gi, '[redacted]');
}

/**
 * `value` with every URL cut back to its origin. An RPC endpoint can carry its key in the path, the
 * query or the credentials, and viem quotes the endpoint it called in its messages.
 */
export function redactUrls(value: string): string {
  return value.replace(/(?:https?|wss?):\/\/\S+/gi, (url) => {
    if (!URL.canParse(url)) return '[redacted]';
    const { origin } = new URL(url);
    return url === origin ? url : `${origin}/[redacted]`;
  });
}

/**
 * A log line for `error` that carries neither the address asked about nor the RPC key. viem's
 * `message` quotes the request URL and body, so only its `shortMessage` is safe to log.
 */
export function describeError(error: unknown): string {
  const message = error instanceof BaseError ? error.shortMessage : String(error);
  return redactUrls(redactAddresses(message));
}
