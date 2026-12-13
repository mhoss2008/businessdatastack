import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    product: z.string().optional(), // related product slug, shown as a callout
    author: z.string().default('Business Data Stack'),
    featured: z.boolean().default(false),
    // Optional lead photo, shown at the top of the post and on its card.
    image: z.object({
      src: z.string(),          // full image URL (e.g. images.unsplash.com) or a /public path
      alt: z.string(),
      credit: z.string().optional(),     // photographer name
      creditUrl: z.string().optional(),  // link to the photo's page
      source: z.string().optional(),     // e.g. "Unsplash"
    }).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
