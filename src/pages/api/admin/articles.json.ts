import type { APIRoute } from 'astro';
import { prisma } from '../../../lib/prisma';
import {
  jsonResponse,
  requireAdmin,
  requireSameOrigin,
  readJson,
  validateArticleInput,
} from '../../../lib/admin-api';

export const GET: APIRoute = async ({ request }) => {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  try {
    const articles = await prisma.article.findMany({
      include: { category: true, user: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return jsonResponse({
      articles: articles.map((article) => ({
        id: String(article.id),
        title: article.title,
        slug: article.slug,
        categoryUuid: article.categoryUuid,
        categoryName: article.category.name,
        author: article.user.fullName,
        content: article.content,
        imageSeo: article.imageSeo,
        tags: article.tags,
        titleSeo: article.titleSeo,
        descSeo: article.descSeo,
        createdAt: article.createdAt,
        updatedAt: article.updatedAt,
      })),
    });
  } catch {
    return jsonResponse({ error: 'Gagal mengambil artikel dari database.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  const body = await readJson(request);
  if (!body) return jsonResponse({ error: 'Body JSON tidak valid atau terlalu besar.' }, 400);
  const input = validateArticleInput(body);
  if (typeof input === 'string') return jsonResponse({ error: input }, 400);

  const category = await prisma.category.findUnique({ where: { uuid: input.categoryUuid } });
  if (!category) return jsonResponse({ error: 'Kategori tidak ditemukan.' }, 400);

  try {
    const article = await prisma.article.create({
      data: { ...input, userUuid: auth.uuid },
    });
    return jsonResponse({ article }, 201);
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') {
      return jsonResponse({ error: 'Slug ini sudah digunakan artikel lain.' }, 409);
    }
    return jsonResponse({ error: 'Gagal menyimpan artikel ke database.' }, 500);
  }
};
