import robots from '../../app/robots';

describe('robots', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('falls back to the default base URL when WEB_BASE_URL is blank', () => {
    vi.stubEnv('WEB_BASE_URL', '');

    expect(robots().sitemap).toBe('http://localhost/sitemap.xml');
  });

  it('uses WEB_BASE_URL when set', () => {
    vi.stubEnv('WEB_BASE_URL', 'https://example.com');

    expect(robots().sitemap).toBe('https://example.com/sitemap.xml');
  });
});
