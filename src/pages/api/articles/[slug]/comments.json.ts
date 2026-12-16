import type { APIRoute } from 'astro';
import { createCommentForArticleSlug, getCommentsForArticleSlug } from '../../../../lib/comments';

export const prerender = false;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug?.trim();
  if (!slug) return json({ error: 'Slug artikel wajib diisi.' }, 400);

  try {
    const comments = await getCommentsForArticleSlug(slug);
    return json({ comments });
  } catch {
    return json({ error: 'Gagal memuat komentar.' }, 500);
  }
};

export const POST: APIRoute = async ({ params, request }) => {
  const slug = params.slug?.trim();
  if (!slug) return json({ error: 'Slug artikel wajib diisi.' }, 400);

  let body: unknown;
  try {
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return json({ error: 'Format permintaan tidak valid.' }, 400);
    }
    const raw = await request.text();
    if (raw.length > 40_000) return json({ error: 'Permintaan terlalu besar.' }, 400);
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Body JSON tidak valid.' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ error: 'Body JSON tidak valid.' }, 400);
  }

  const payload = body as Record<string, unknown>;

  try {
    const result = await createCommentForArticleSlug(slug, {
      authorName: typeof payload.authorName === 'string' ? payload.authorName : '',
      authorEmail: typeof payload.authorEmail === 'string' ? payload.authorEmail : null,
      content: typeof payload.content === 'string' ? payload.content : '',
      parentId:
        payload.parentId === null || payload.parentId === undefined
          ? null
          : typeof payload.parentId === 'number'
            ? payload.parentId
            : Number.NaN,
    });

    if (!result.ok) return json({ error: result.error }, result.status);
    return json({ comment: result.comment }, 201);
  } catch {
    return json({ error: 'Gagal menyimpan komentar.' }, 500);
  }
};
