/** The user agents of phones and tablets. */
const MOBILE_USER_AGENT = /Android|iPhone|iPad|iPod/i;

type NavigatorInfo = Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & {
  userAgentData?: { mobile?: boolean };
};

/**
 * Whether the page runs on a phone or tablet. The screen width is not used, so a narrowed desktop
 * window does not count. iPadOS reports itself as a Mac, told apart by its touch screen.
 */
export function isMobileDevice(
  nav: NavigatorInfo | undefined = typeof navigator === 'undefined' ? undefined : navigator,
): boolean {
  if (!nav) return false;
  if (nav.userAgentData?.mobile === true) return true;
  if (MOBILE_USER_AGENT.test(nav.userAgent)) return true;
  return /Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1;
}

/**
 * The URL of the current page to put in a wallet link. The query and hash are dropped because the
 * link goes through the wallet's own servers; `keepQuery` names the parameters that are safe to
 * carry over, such as a referral code.
 */
export function currentPageUrl(
  keepQuery: readonly string[] = [],
  location: Pick<Location, 'origin' | 'pathname' | 'search'> = window.location,
): string {
  const params = new URLSearchParams(location.search);
  const kept = new URLSearchParams(
    keepQuery.flatMap((name) => params.getAll(name).map((value) => [name, value])),
  ).toString();
  const url = location.origin + location.pathname;
  return kept ? `${url}?${kept}` : url;
}
