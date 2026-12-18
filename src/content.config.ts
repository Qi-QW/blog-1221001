import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional().default(''),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    cover: z.string().optional().default(''),
    coverAlt: z.string().optional().default(''),
    tags: z.array(z.string()).optional().default([]),
    pinned: z.boolean().optional().default(false),
    draft: z.boolean().optional().default(false),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional().default(''),
    updatedDate: z.coerce.date().optional(),
  }),
});

export const collections = { blog, pages };
