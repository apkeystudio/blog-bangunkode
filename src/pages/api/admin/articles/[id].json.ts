import type { APIRoute } from 'astro';
import { prisma } from '../../../../lib/prisma';
import {
  jsonResponse,
  requireAdmin,
  requireSameOrigin,
  readJson,
  validateArticleInput,
} from '../../../../lib/admin-api';

export const PATCH: APIRoute = async ({ params, request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return jsonResponse({ error: 'ID artikel tidak valid.' }, 400);
  }

  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Body JSON tidak valid atau terlalu besar.' }, 400);
  const input = validateArticleInput(body);
  if (typeof input === 'string') return jsonResponse({ error: input }, 400);

  const category = await prisma.category.findUnique({ where: { uuid: input.categoryUuid } });
  if (!category) return jsonResponse({ error: 'Kategori tidak ditemukan.' }, 400);

  try {
    const article = await prisma.article.update({ where: { id }, data: input });
    return jsonResponse({ article });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error) {
      if (error.code === 'P2002') return jsonResponse({ error: 'Slug ini sudah digunakan artikel lain.' }, 409);
      if (error.code === 'P2025') return jsonResponse({ error: 'Artikel tidak ditemukan.' }, 404);
    }
    return jsonResponse({ error: 'Gagal memperbarui artikel.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ params, request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return jsonResponse({ error: 'ID artikel tidak valid.' }, 400);
  }

  try {
    await prisma.article.delete({ where: { id } });
    return jsonResponse({ ok: true });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2025') {
      return jsonResponse({ error: 'Artikel tidak ditemukan.' }, 404);
    }
    return jsonResponse({ error: 'Gagal menghapus artikel.' }, 500);
  }
};
