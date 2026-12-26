import { resolve } from 'path';
import { defineConfig } from 'vitest/config';
import { environment, plugins, setupFiles, testExclude, testInclude } from '@workspace/vitest';

const r = (p: string) => resolve(__dirname, p);

/** Mirrors the `*.glsl` Turbopack rule in `next.config.ts`: shader files import as strings. */
const glsl = {
  name: 'glsl',
  transform: (code: string, id: string) =>
    id.endsWith('.glsl')
      ? { code: `export default ${JSON.stringify(code)}`, map: null }
      : undefined,
};

export default defineConfig({
  plugins: [...plugins, glsl],
  resolve: {
    alias: {
      '@workspace/ui': r('../../packages/ui/src'),
      '@workspace/constants': r('../../packages/constants/src'),
    },
  },
  test: {
    setupFiles: setupFiles.app,
    environment,
    globals: true,
    include: testInclude,
    exclude: testExclude.app,
    // R3F 9 itself still creates a `THREE.Clock`, which three reports as deprecated.
    onConsoleLog: (log) => !log.startsWith('THREE.Clock:'),
  },
});
