/** The user agents of phones and tablets. */
const MOBILE_USER_AGENT = /Android|iPhone|iPad|iPod/i;

/** The user agents of iPhones and iPads that say what they are. */
const IOS_USER_AGENT = /iPhone|iPad|iPod/i;

type NavigatorInfo = Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & {
  userAgentData?: { mobile?: boolean };
  /** Defined only by Brave. */
  brave?: unknown;
};

/** A Mac with a touch screen is an iPad, or an iPhone asked for the desktop site. */
const isTouchMac = (nav: NavigatorInfo) =>
  /Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1;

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
  return isTouchMac(nav);
}

/**
 * Whether the page runs in Brave on an iPhone or iPad. Brave leaves its name out of the user agent
 * for some sites, so this reads the `navigator.brave` it defines.
 */
export function isBraveOnIos(
  nav: NavigatorInfo | undefined = typeof navigator === 'undefined' ? undefined : navigator,
): boolean {
  if (!nav?.brave) return false;
  return IOS_USER_AGENT.test(nav.userAgent) || isTouchMac(nav);
}

/**
 * The URL of the current page to put in a wallet link. The query and hash are dropped because a
 * universal link can go through the wallet's own servers; `keepQuery` names the parameters that are
 * safe to carry over, such as a referral code.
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
