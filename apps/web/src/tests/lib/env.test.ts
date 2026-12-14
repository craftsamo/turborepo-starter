import { DEFAULT_BASE_URL, getBaseUrl } from '../../lib/env';

describe('getBaseUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['unset', undefined],
    ['empty', ''],
    ['whitespace only', '   '],
  ])('returns the default when WEB_BASE_URL is %s', (_label, value) => {
    vi.stubEnv('WEB_BASE_URL', value);

    expect(getBaseUrl()).toBe(DEFAULT_BASE_URL);
  });

  it('trims surrounding whitespace', () => {
    vi.stubEnv('WEB_BASE_URL', '  https://example.com  ');

    expect(getBaseUrl()).toBe('https://example.com');
  });

  it('returns a valid value unchanged', () => {
    vi.stubEnv('WEB_BASE_URL', 'https://example.com');

    expect(getBaseUrl()).toBe('https://example.com');
  });
});
