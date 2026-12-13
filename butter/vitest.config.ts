import { defineConfig } from 'vitest/config';

// Tests run in Node against the WEB data layer: '.web.ts' resolves first, the
// same way Metro bundles the web build, so `../db/queries` is queries.web.ts.
export default defineConfig({
  resolve: {
    extensions: ['.web.ts', '.web.tsx', '.ts', '.tsx', '.mjs', '.js', '.json'],
  },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
    environment: 'node',
  },
});
