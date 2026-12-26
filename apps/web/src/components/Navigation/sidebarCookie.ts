/**
 * The cookie in which the `SidebarProvider` of `@workspace/ui` remembers whether the
 * sidebar is wide. The server reads it, so the first paint already has the form the
 * reader left.
 */
export const SIDEBAR_COOKIE = 'sidebar_state';

/** Reads the value of the cookie. Without one, the sidebar is wide. */
export const isSidebarOpen = (value: string | undefined): boolean => value !== 'false';

/** What the browser remembers now, or undefined when nothing was chosen yet. */
export function recallSidebar(): boolean | undefined {
  const prefix = `${SIDEBAR_COOKIE}=`;
  const cookie = document.cookie.split('; ').find((entry) => entry.startsWith(prefix));
  return cookie === undefined ? undefined : isSidebarOpen(cookie.slice(prefix.length));
}
