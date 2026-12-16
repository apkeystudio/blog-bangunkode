import type { APIRoute } from 'astro';
import { getArticles } from '../../lib/posts';

export const GET: APIRoute = async () => {
  try {
    const posts = await getArticles();
    return new Response(JSON.stringify({ posts }), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Gagal mengambil artikel.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
};
