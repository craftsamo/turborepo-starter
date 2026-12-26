/**
 * The workspace layers the 3D view stacks, top to bottom: the app, then the packages under it.
 * `LayerIllustration` draws the same number of slabs.
 */
export const layers = [
  {
    path: 'apps/web',
    title: 'Next.js 16 application',
    description: 'Routes, app shell, and state. It builds on every package below it.',
  },
  {
    path: 'packages/ui',
    title: 'Shared interface primitives',
    description:
      'shadcn/ui components, hooks, and the theme tokens this scene takes its colors from.',
  },
  {
    path: 'packages/types',
    title: 'Cross-package contracts',
    description: 'Type-only helpers, such as the props of pages and layouts.',
  },
  {
    path: 'packages/constants',
    title: 'Runtime configuration',
    description: 'Error codes with their messages, and rate limit settings.',
  },
] as const;

export type LayerPath = (typeof layers)[number]['path'];
