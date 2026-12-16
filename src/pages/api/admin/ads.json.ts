import type { APIRoute } from 'astro';
import { prisma } from '../../../lib/prisma';
import {
  jsonResponse,
  readJson,
  requireAdmin,
  requireSameOrigin,
  validateAdInput,
} from '../../../lib/admin-api';

export const GET: APIRoute = async ({ request }) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  try {
    const ads = await prisma.sidebarAd.findMany({
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    });
    return jsonResponse({
      ads: ads.map((ad) => ({
        id: String(ad.id),
        uuid: ad.uuid,
        title: ad.title,
        description: ad.description,
        image: ad.image,
        url: ad.url,
        isActive: ad.isActive,
        position: ad.position,
        updatedAt: ad.updatedAt,
      })),
    });
  } catch {
    return jsonResponse({ error: 'Gagal mengambil data iklan.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Body JSON tidak valid atau terlalu besar.' }, 400);
  const input = validateAdInput(body);
  if (typeof input === 'string') return jsonResponse({ error: input }, 400);

  try {
    const ad = await prisma.sidebarAd.create({ data: input });
    return jsonResponse({ ad }, 201);
  } catch {
    return jsonResponse({ error: 'Gagal menyimpan iklan.' }, 500);
  }
};
