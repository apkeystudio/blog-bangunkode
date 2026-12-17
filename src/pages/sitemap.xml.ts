import type { APIContext } from 'astro';
import { prisma } from '../lib/prisma';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function urlTag(origin: string, path: string, lastmod?: Date | null): string {
  const loc = `${origin}${path}`;
  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    ...(lastmod ? [`    <lastmod>${lastmod.toISOString()}</lastmod>`] : []),
    '  </url>',
  ].join('\n');
}

export async function GET({ request, site }: APIContext) {
  const origin = (site?.origin ?? new URL(request.url).origin).replace(/\/$/, '');
  const [articles, categories] = await Promise.all([
    prisma.article.findMany({
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.category.findMany({
      select: { slug: true, updatedAt: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const urls = [
    urlTag(origin, '/', new Date()),
    urlTag(origin, '/cari'),
    ...categories.map((category) => urlTag(origin, `/kategori/${category.slug}`, category.updatedAt)),
    ...articles.map((article) => urlTag(origin, `/artikel/${article.slug}`, article.updatedAt)),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600',
    },
  });
}
