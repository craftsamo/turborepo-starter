import { nextJsConfig } from '@workspace/eslint/nextjs';

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...nextJsConfig,
  {
    // R3F elements take three.js properties such as `args`, which the rule reads as unknown DOM
    // attributes.
    files: ['src/**/components/Scene/**/*.tsx', 'src/**/_scene/**/*.tsx'],
    rules: { 'react/no-unknown-property': 'off' },
  },
];
