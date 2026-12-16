import type { APIRoute } from 'astro';
import { incrementArticleView } from '../../../../lib/posts';

export const prerender = false;

export const POST: APIRoute = async ({ params }) => {
  const slug = params.slug?.trim();
  if (!slug) {
    return new Response(JSON.stringify({ error: 'Slug artikel wajib diisi.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  try {
    const viewCount = await incrementArticleView(slug);
    if (viewCount === null) {
      return new Response(JSON.stringify({ error: 'Artikel tidak ditemukan.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    return new Response(JSON.stringify({ viewCount }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Gagal mencatat jumlah tayang.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
};
