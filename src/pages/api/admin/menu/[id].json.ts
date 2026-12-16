import type { APIRoute } from 'astro';
import { prisma } from '../../../../lib/prisma';
import {
  jsonResponse,
  readJson,
  requireAdmin,
  requireSameOrigin,
  validateMenuInput,
} from '../../../../lib/admin-api';

export const PATCH: APIRoute = async ({ params, request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: 'ID menu tidak valid.' }, 400);

  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Body JSON tidak valid atau terlalu besar.' }, 400);
  const input = validateMenuInput(body);
  if (typeof input === 'string') return jsonResponse({ error: input }, 400);

  const current = await prisma.menuData.findUnique({
    where: { id },
    include: { _count: { select: { children: true } } },
  });
  if (!current) return jsonResponse({ error: 'Menu tidak ditemukan.' }, 404);

  if (input.parentUuid === current.uuid) {
    return jsonResponse({ error: 'Menu tidak bisa menjadi induk dirinya sendiri.' }, 400);
  }
  if (input.parentUuid && current._count.children > 0) {
    return jsonResponse({ error: 'Menu yang punya submenu tidak bisa dipindah menjadi submenu.' }, 409);
  }
  if (input.type !== 'Group' && current._count.children > 0) {
    return jsonResponse({ error: 'Menu yang masih punya submenu harus tetap bertipe grup.' }, 409);
  }

  if (input.categoryUuid) {
    const category = await prisma.category.findUnique({ where: { uuid: input.categoryUuid } });
    if (!category) return jsonResponse({ error: 'Kategori tidak ditemukan.' }, 400);
  }

  if (input.parentUuid) {
    if (input.type === 'Group') return jsonResponse({ error: 'Grup menu hanya bisa berada di level utama.' }, 400);
    const parent = await prisma.menuData.findUnique({ where: { uuid: input.parentUuid } });
    if (!parent) return jsonResponse({ error: 'Menu induk tidak ditemukan.' }, 400);
    if (parent.type !== 'Group' || parent.parentUuid) {
      return jsonResponse({ error: 'Submenu hanya bisa ditempatkan di dalam grup menu.' }, 400);
    }
  }

  try {
    const item = await prisma.menuData.update({ where: { id }, data: input });
    return jsonResponse({ item });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2025') {
      return jsonResponse({ error: 'Menu tidak ditemukan.' }, 404);
    }
    return jsonResponse({ error: 'Gagal memperbarui menu.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ params, request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return jsonResponse({ error: 'ID menu tidak valid.' }, 400);

  try {
    await prisma.menuData.delete({ where: { id } });
    return jsonResponse({ ok: true });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2025') {
      return jsonResponse({ error: 'Menu tidak ditemukan.' }, 404);
    }
    return jsonResponse({ error: 'Gagal menghapus menu.' }, 500);
  }
};
