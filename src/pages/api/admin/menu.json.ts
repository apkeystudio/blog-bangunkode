import type { APIRoute } from 'astro';
import { prisma } from '../../../lib/prisma';
import {
  jsonResponse,
  readJson,
  requireAdmin,
  requireSameOrigin,
  validateMenuInput,
} from '../../../lib/admin-api';

export const GET: APIRoute = async ({ request }) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  try {
    const items = await prisma.menuData.findMany({
      include: { category: true, _count: { select: { children: true } } },
      orderBy: [{ parentUuid: 'asc' }, { position: 'asc' }, { id: 'asc' }],
    });
    return jsonResponse({
      items: items.map((item) => ({
        id: String(item.id),
        uuid: item.uuid,
        label: item.label,
        type: item.type,
        categoryUuid: item.categoryUuid,
        categoryName: item.category?.name ?? null,
        categorySlug: item.category?.slug ?? null,
        url: item.url,
        parentUuid: item.parentUuid,
        position: item.position,
        isMega: item.isMega,
        isActive: item.isActive,
        childCount: item._count.children,
        updatedAt: item.updatedAt,
      })),
    });
  } catch {
    return jsonResponse({ error: 'Gagal mengambil data menu.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Body JSON tidak valid atau terlalu besar.' }, 400);
  const input = validateMenuInput(body);
  if (typeof input === 'string') return jsonResponse({ error: input }, 400);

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
    const item = await prisma.menuData.create({ data: input });
    return jsonResponse({ item }, 201);
  } catch {
    return jsonResponse({ error: 'Gagal menyimpan menu.' }, 500);
  }
};
