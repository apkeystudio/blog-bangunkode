import type { APIRoute } from 'astro';
import { prisma } from '../../../lib/prisma';
import {
  jsonResponse,
  requireAdmin,
  requireSameOrigin,
  readJson,
  validateCategoryInput,
} from '../../../lib/admin-api';

export const GET: APIRoute = async ({ request }) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { articles: true } } },
      orderBy: { name: 'asc' },
    });
    return jsonResponse({
      categories: categories.map((category) => ({
        id: String(category.id),
        uuid: category.uuid,
        name: category.name,
        slug: category.slug,
        desc: category.desc,
        titleSeo: category.titleSeo,
        descSeo: category.descSeo,
        showOnHome: category.showOnHome,
        homeOrder: category.homeOrder,
        articleCount: category._count.articles,
        updatedAt: category.updatedAt,
      })),
    });
  } catch {
    return jsonResponse({ error: 'Gagal mengambil kategori.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Body JSON tidak valid atau terlalu besar.' }, 400);
  const input = validateCategoryInput(body);
  if (typeof input === 'string') return jsonResponse({ error: input }, 400);

  try {
    const category = await prisma.category.create({ data: input });
    return jsonResponse({ category }, 201);
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') {
      return jsonResponse({ error: 'Slug kategori sudah digunakan.' }, 409);
    }
    return jsonResponse({ error: 'Gagal menyimpan kategori.' }, 500);
  }
};
