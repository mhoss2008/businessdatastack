import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://businessdatastack.com',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  // Automated System Validation was renamed Continuous Controls Monitoring (Dec 2026).
  redirects: {
    '/products/system-validation': '/products/continuous-controls-monitoring',
    '/products/system-validation/app': '/products/continuous-controls-monitoring/app',
  },
});
