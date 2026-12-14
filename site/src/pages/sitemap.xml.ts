import { getCollection } from 'astro:content';
import { SITE } from '../config';
import { PRODUCTS } from '../data/products';
export async function GET() {
  const posts = await getCollection('blog', (p) => !p.data.draft);
  const tags = [...new Set(posts.flatMap((p) => p.data.tags))].map((t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  const paths = ['/', '/review/', '/products/', '/assurance/', ...PRODUCTS.map((p) => `/products/${p.slug}/`), '/consulting/', '/consulting/ai-enablement/', '/blog/', ...posts.map((p) => `/blog/${p.id}/`), ...tags.map((t) => `/blog/tag/${t}/`), '/security/', '/about/', '/contact/', '/privacy/'];
  const today = new Date().toISOString().slice(0, 10);
  const body = paths.map((p) => `<url><loc>${SITE.url}${p}</loc><lastmod>${today}</lastmod></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
}
