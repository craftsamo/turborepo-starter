import { currentPageUrl, isBraveOnIos, isMobileDevice } from '@/components/Wallet/device';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const MAC_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const ANDROID_PHONE =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const ANDROID_TABLET =
  'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const WINDOWS_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const LINUX_FIREFOX = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';

describe('isMobileDevice', () => {
  it('is true for phones and tablets', () => {
    expect(isMobileDevice({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(isMobileDevice({ userAgent: ANDROID_PHONE, maxTouchPoints: 5 })).toBe(true);
    expect(isMobileDevice({ userAgent: ANDROID_TABLET, maxTouchPoints: 5 })).toBe(true);
  });

  it('is true for an iPad posing as a Mac', () => {
    expect(isMobileDevice({ userAgent: MAC_SAFARI, maxTouchPoints: 5 })).toBe(true);
  });

  it('is true when the browser says it is mobile', () => {
    expect(
      isMobileDevice({
        userAgent: WINDOWS_CHROME,
        maxTouchPoints: 0,
        userAgentData: { mobile: true },
      }),
    ).toBe(true);
  });

  it('is false for desktop browsers', () => {
    expect(isMobileDevice({ userAgent: WINDOWS_CHROME, maxTouchPoints: 0 })).toBe(false);
    expect(isMobileDevice({ userAgent: MAC_SAFARI, maxTouchPoints: 0 })).toBe(false);
    expect(isMobileDevice({ userAgent: LINUX_FIREFOX, maxTouchPoints: 0 })).toBe(false);
    expect(
      isMobileDevice({
        userAgent: WINDOWS_CHROME,
        maxTouchPoints: 10,
        userAgentData: { mobile: false },
      }),
    ).toBe(false);
  });
});

describe('isBraveOnIos', () => {
  const brave = {};

  it('is true for Brave on an iPhone, whether or not its user agent names it', () => {
    expect(isBraveOnIos({ userAgent: IPHONE, maxTouchPoints: 5, brave })).toBe(true);
    expect(isBraveOnIos({ userAgent: `${IPHONE} Brave`, maxTouchPoints: 5, brave })).toBe(true);
  });

  it('is true for Brave on an iPad posing as a Mac', () => {
    expect(isBraveOnIos({ userAgent: MAC_SAFARI, maxTouchPoints: 5, brave })).toBe(true);
  });

  it('is false for another browser on an iPhone', () => {
    expect(isBraveOnIos({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(false);
  });

  it('is false for Brave elsewhere', () => {
    expect(isBraveOnIos({ userAgent: ANDROID_PHONE, maxTouchPoints: 5, brave })).toBe(false);
    expect(isBraveOnIos({ userAgent: WINDOWS_CHROME, maxTouchPoints: 0, brave })).toBe(false);
    expect(isBraveOnIos({ userAgent: MAC_SAFARI, maxTouchPoints: 0, brave })).toBe(false);
  });
});

describe('currentPageUrl', () => {
  const location = (search: string) => ({
    origin: 'https://app.example.com',
    pathname: '/showcase/wallet',
    search,
  });
  const PAGE_URL = 'https://app.example.com/showcase/wallet';

  it('drops the query and the hash by default', () => {
    expect(currentPageUrl([], { ...location('?code=1'), hash: '#top' } as Location)).toBe(PAGE_URL);
  });

  it('keeps only the named parameters, in the order they are named', () => {
    expect(currentPageUrl(['ref', 'lang'], location('?lang=ja&token=secret&ref=a%20b'))).toBe(
      `${PAGE_URL}?ref=a+b&lang=ja`,
    );
  });

  it('keeps every value of a repeated parameter', () => {
    expect(currentPageUrl(['tag'], location('?tag=a&tag=b'))).toBe(`${PAGE_URL}?tag=a&tag=b`);
  });

  it('adds no ? when the named parameter is absent', () => {
    expect(currentPageUrl(['ref'], location('?code=1'))).toBe(PAGE_URL);
  });
});
