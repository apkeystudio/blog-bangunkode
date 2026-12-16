import type { APIRoute } from 'astro';
import { prisma } from '../../../../lib/prisma';
import {
  jsonResponse,
  readJson,
  requireAdmin,
  requireSameOrigin,
  validateAdInput,
} from '../../../../lib/admin-api';

export const PATCH: APIRoute = async ({ params, request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: 'ID iklan tidak valid.' }, 400);

  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Body JSON tidak valid atau terlalu besar.' }, 400);
  const input = validateAdInput(body);
  if (typeof input === 'string') return jsonResponse({ error: input }, 400);

  try {
    const ad = await prisma.sidebarAd.update({ where: { id }, data: input });
    return jsonResponse({ ad });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2025') {
      return jsonResponse({ error: 'Iklan tidak ditemukan.' }, 404);
    }
    return jsonResponse({ error: 'Gagal memperbarui iklan.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ params, request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: 'ID iklan tidak valid.' }, 400);

  try {
    await prisma.sidebarAd.delete({ where: { id } });
    return jsonResponse({ ok: true });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2025') {
      return jsonResponse({ error: 'Iklan tidak ditemukan.' }, 404);
    }
    return jsonResponse({ error: 'Gagal menghapus iklan.' }, 500);
  }
};
