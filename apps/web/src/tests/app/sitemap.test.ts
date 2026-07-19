import sitemap from '../../app/sitemap';

describe('sitemap', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('falls back to the default base URL when WEB_BASE_URL is blank', () => {
    vi.stubEnv('WEB_BASE_URL', '');

    expect(sitemap()[0]?.url).toBe('http://localhost/en');
  });

  it('uses WEB_BASE_URL when set', () => {
    vi.stubEnv('WEB_BASE_URL', 'https://example.com');

    expect(sitemap()[0]?.url).toBe('https://example.com/en');
  });
});
