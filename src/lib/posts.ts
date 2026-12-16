import type { Article, Category, User } from '@prisma/client';
import { prisma } from './prisma';
import { countWords } from './content';
import type { BlogPost } from '../data/posts';

type ArticleWithRelations = Article & { category: Category; user: User };

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const accents = ['sage', 'sand', 'rose', 'clay'] as const;

function accentFor(categorySlug: string): string {
  let hash = 0;
  for (const char of categorySlug) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return accents[hash % accents.length];
}

function readTimeFor(content: string): string {
  const words = countWords(content);
  return `${Math.max(1, Math.ceil(words / 200))} menit baca`;
}

export function toBlogPost(article: ArticleWithRelations): BlogPost {
  return {
    id: String(article.id),
    slug: article.slug,
    title: article.title,
    titleSeo: article.titleSeo,
    descSeo: article.descSeo,
    tags: article.tags,
    excerpt: article.descSeo,
    category: article.category.name,
    categorySlug: article.category.slug,
    author: article.user.fullName,
    date: dateFormatter.format(article.createdAt),
    readTime: readTimeFor(article.content),
    cover: article.imageSeo || 'photo-1470252649378-9c29740c9fa8',
    accent: accentFor(article.category.slug),
    content: article.content,
    viewCount: article.viewCount ?? 0,
  };
}

export async function getArticles(): Promise<BlogPost[]> {
  const records = await prisma.article.findMany({
    include: { category: true, user: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  return records.map(toBlogPost);
}

export async function getArticle(slug: string): Promise<BlogPost | undefined> {
  const record = await prisma.article.findUnique({
    where: { slug },
    include: { category: true, user: true },
  });
  return record ? toBlogPost(record) : undefined;
}

export async function incrementArticleView(slug: string): Promise<number | null> {
  try {
    const record = await prisma.article.update({
      where: { slug },
      data: { viewCount: { increment: 1 } },
      select: { viewCount: true },
    });
    return record.viewCount;
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && (error as { code: string }).code === 'P2025') {
      return null;
    }
    throw error;
  }
}

export type PublicCategory = {
  uuid: string;
  name: string;
  slug: string;
  desc: string | null;
  titleSeo: string;
  descSeo: string;
  showOnHome: boolean;
  homeOrder: number;
  articleCount: number;
};

export async function getCategories(): Promise<PublicCategory[]> {
  const records = await prisma.category.findMany({
    include: { _count: { select: { articles: true } } },
    orderBy: [{ homeOrder: 'asc' }, { name: 'asc' }],
  });
  return records.map((category) => ({
    uuid: category.uuid,
    name: category.name,
    slug: category.slug,
    desc: category.desc,
    titleSeo: category.titleSeo,
    descSeo: category.descSeo,
    showOnHome: category.showOnHome,
    homeOrder: category.homeOrder,
    articleCount: category._count.articles,
  }));
}

export async function getCategory(slug: string): Promise<PublicCategory | undefined> {
  const record = await prisma.category.findUnique({
    where: { slug },
    include: { _count: { select: { articles: true } } },
  });
  if (!record) return undefined;
  return {
    uuid: record.uuid,
    name: record.name,
    slug: record.slug,
    desc: record.desc,
    titleSeo: record.titleSeo,
    descSeo: record.descSeo,
    showOnHome: record.showOnHome,
    homeOrder: record.homeOrder,
    articleCount: record._count.articles,
  };
}

export async function getArticlesByCategory(slug: string): Promise<BlogPost[]> {
  const records = await prisma.article.findMany({
    where: { category: { slug } },
    include: { category: true, user: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  return records.map(toBlogPost);
}

export type CategorySection = {
  category: PublicCategory;
  posts: BlogPost[];
};

/** Kategori yang diaktifkan di beranda beserta artikel terbarunya. */
export async function getHomeCategories(limitPerCategory = 4): Promise<CategorySection[]> {
  const records = await prisma.category.findMany({
    where: { showOnHome: true },
    include: {
      _count: { select: { articles: true } },
      articles: {
        include: { category: true, user: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limitPerCategory,
      },
    },
    orderBy: [{ homeOrder: 'asc' }, { name: 'asc' }],
  });

  return records.map((category) => ({
    category: {
      uuid: category.uuid,
      name: category.name,
      slug: category.slug,
      desc: category.desc,
      titleSeo: category.titleSeo,
      descSeo: category.descSeo,
      showOnHome: category.showOnHome,
      homeOrder: category.homeOrder,
      articleCount: category._count.articles,
    },
    posts: category.articles.map(toBlogPost),
  }));
}

/** Artikel lain di kategori yang sama. */
export async function getRelatedArticles(
  slug: string,
  categorySlug: string,
  limit = 3,
): Promise<BlogPost[]> {
  const records = await prisma.article.findMany({
    where: { slug: { not: slug }, category: { slug: categorySlug } },
    include: { category: true, user: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
  });
  return records.map(toBlogPost);
}

/** Rekomendasi artikel terbaru di luar artikel yang sedang dibaca. */
export async function getRecommendedArticles(excludeSlugs: string[] = [], limit = 5): Promise<BlogPost[]> {
  const records = await prisma.article.findMany({
    where: excludeSlugs.length > 0 ? { slug: { notIn: excludeSlugs } } : undefined,
    include: { category: true, user: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
  });
  return records.map(toBlogPost);
}
