import type { APIRoute } from 'astro';
import { prisma } from '../../../../lib/prisma';
import {
  jsonResponse,
  requireAdmin,
  requireSameOrigin,
  readJson,
  validateCategoryInput,
} from '../../../../lib/admin-api';

export const PATCH: APIRoute = async ({ params, request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: 'ID kategori tidak valid.' }, 400);

  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Body JSON tidak valid atau terlalu besar.' }, 400);
  const input = validateCategoryInput(body);
  if (typeof input === 'string') return jsonResponse({ error: input }, 400);

  try {
    const category = await prisma.category.update({ where: { id }, data: input });
    return jsonResponse({ category });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error) {
      if (error.code === 'P2002') return jsonResponse({ error: 'Slug kategori sudah digunakan.' }, 409);
      if (error.code === 'P2025') return jsonResponse({ error: 'Kategori tidak ditemukan.' }, 404);
    }
    return jsonResponse({ error: 'Gagal memperbarui kategori.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ params, request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: 'ID kategori tidak valid.' }, 400);

  try {
    const used = await prisma.article.count({ where: { category: { id } } });
    if (used > 0) {
      return jsonResponse({ error: `Kategori masih dipakai oleh ${used} artikel.` }, 409);
    }
    const usedByMenu = await prisma.menuData.count({ where: { category: { id } } });
    if (usedByMenu > 0) {
      return jsonResponse({ error: `Kategori masih dipakai oleh ${usedByMenu} menu.` }, 409);
    }
    await prisma.category.delete({ where: { id } });
    return jsonResponse({ ok: true });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2025') {
      return jsonResponse({ error: 'Kategori tidak ditemukan.' }, 404);
    }
    return jsonResponse({ error: 'Gagal menghapus kategori.' }, 500);
  }
};
