import path from 'path';
import type { NextConfig } from 'next';
import initializeBundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = initializeBundleAnalyzer({
  enabled: process.env.BUNDLE_ANALYZER_ENABLED === 'true',
});

// The Docker build sets this to emit `.next/standalone`: a minimal server plus
// only the node_modules files it traces, so the image need not ship the whole
// workspace install. Other builds keep the default output for `next start`.
const standaloneOutput = process.env.STANDALONE_OUTPUT_ENABLED === 'true';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@workspace/ui'],

  // `next dev` would otherwise write a managed block into the tracked,
  // hand-written AGENTS.md whenever it detects an AI coding agent, and rewrite
  // it after each Next.js update that changes the block. With this off, the
  // next `next dev` also removes a block an earlier run added. AGENTS.md points
  // agents to the installed Next.js docs itself.
  agentRules: false,

  // Shader files import as strings; typed in `src/types/glsl.d.ts`, and
  // `vitest.config.ts` does the same for tests.
  turbopack: {
    rules: {
      '*.glsl': { type: 'text' },
    },
  },

  ...(standaloneOutput && {
    output: 'standalone',
    // Trace from the monorepo root so workspace packages are included.
    outputFileTracingRoot: path.join(__dirname, '../../'),
  }),

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'ui.shadcn.com',
      },
    ],
  },
  experimental: {
    serverActions: {
      allowedOrigins: ['host.docker.internal:3000', 'localhost'],
    },
  },
};

export default withBundleAnalyzer(nextConfig);
