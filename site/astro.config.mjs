import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://businessdatastack.com',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
