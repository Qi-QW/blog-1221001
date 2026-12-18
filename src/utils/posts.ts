import { getCollection, type CollectionEntry } from 'astro:content';
import site from '../data/site.json';

export interface EnrichedPost {
  entry: CollectionEntry<'blog'>;
  slug: string;
  originNumber: string; // e.g. "01", "02" in chronological creation order
  readingMinutes: number;
  wordCount: number;
  year: number;
  coverUrl: string;
}

/**
 * Resolve local image paths (/images/...) OR future external object storage URLs
 * (e.g. Cloudflare R2 https://img.example.com/...).
 */
export function resolveImageUrl(src?: string): string {
  if (!src) return '';
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed;
  }
  const base = (site.imageHostBase || '').replace(/\/+$/, '');
  if (base && trimmed.startsWith('/images/')) {
    return `${base}${trimmed}`;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

/**
 * Estimate reading time tailored for mixed Chinese + English text.
 */
export function estimateReadingStats(rawBody: string): { wordCount: number; readingMinutes: number } {
  const cleaned = (rawBody || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*_~\-|]/g, ' ');

  const cjkChars = (cleaned.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const latinWords = (cleaned.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  const wordCount = cjkChars + latinWords;
  const readingMinutes = Math.max(1, Math.round(cjkChars / 360 + latinWords / 200));
  return { wordCount, readingMinutes };
}

export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function formatShortDate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}.${d}`;
}

export async function getPublishedPosts(): Promise<EnrichedPost[]> {
  const raw = await getCollection('blog', ({ data }) => !data.draft);

  // Assign origin numbers chronologically (oldest = #01, the very beginning)
  const ascending = [...raw].sort((a, b) => {
    const diff = a.data.pubDate.getTime() - b.data.pubDate.getTime();
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });

  const numberMap = new Map<string, string>();
  ascending.forEach((post, idx) => {
    numberMap.set(post.id, String(idx + 1).padStart(2, '0'));
  });

  // Return newest first, with pinned posts optionally surfaced by callers
  const descending = [...raw].sort((a, b) => {
    const diff = b.data.pubDate.getTime() - a.data.pubDate.getTime();
    return diff !== 0 ? diff : b.id.localeCompare(a.id);
  });

  return descending.map((entry) => {
    const { wordCount, readingMinutes } = estimateReadingStats(entry.body ?? '');
    return {
      entry,
      slug: entry.id.replace(/\.mdx?$/i, ''),
      originNumber: numberMap.get(entry.id) ?? '01',
      readingMinutes,
      wordCount,
      year: entry.data.pubDate.getFullYear(),
      coverUrl: resolveImageUrl(entry.data.cover),
    };
  });
}

export function groupPostsByYear(posts: EnrichedPost[]): Array<{ year: number; posts: EnrichedPost[] }> {
  const map = new Map<number, EnrichedPost[]>();
  for (const p of posts) {
    const list = map.get(p.year) ?? [];
    list.push(p);
    map.set(p.year, list);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, list]) => ({ year, posts: list }));
}

export function getAllTags(posts: EnrichedPost[]): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>();
  for (const p of posts) {
    for (const tag of p.entry.data.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}
