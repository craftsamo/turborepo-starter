/* eslint no-undef: off */

import '@testing-library/jest-dom';
import { vi } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // Deprecated
    removeListener: vi.fn(), // Deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

window.IntersectionObserver = vi.fn(function IntersectionObserver() {
  this.observe = vi.fn();
  this.unobserve = vi.fn();
  this.disconnect = vi.fn();
});

window.ResizeObserver = vi.fn(function ResizeObserver() {
  this.observe = vi.fn();
  this.unobserve = vi.fn();
  this.disconnect = vi.fn();
});

Element.prototype.scrollBy = vi.fn();

// Next gives an imported image with its size; here it would be only a URL.
vi.mock('../../public/image/logo.svg', () => ({
  default: { src: '/image/logo.svg', width: 100, height: 100 },
}));

vi.mock('next/router', () => ({
  useRouter: () => ({
    route: '/',
    pathname: '',
    query: '',
    asPath: '',
    push: vi.fn(),
    events: {
      on: vi.fn(),
      off: vi.fn(),
    },
    beforePopState: vi.fn(() => null),
    prefetch: vi.fn(() => null),
  }),
}));

// The real module throws outside a server build.
vi.mock('server-only', () => ({}));

// There is no request to take cookies from, so each test file has a jar of its own.
vi.mock('next/headers', () => {
  const jar = new Map();
  return {
    cookies: async () => ({
      get: (name) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
      set: (name, value) => jar.set(name, value),
      delete: (name) => jar.delete(name),
    }),
  };
});
