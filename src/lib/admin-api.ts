import type { User } from '@prisma/client';
import { prisma } from './prisma';
import { getSessionSubject, isSameOrigin, readSessionCookie } from './cms-auth';

export function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export function requireSameOrigin(request: Request): Response | null {
  return isSameOrigin(request) ? null : jsonResponse({ error: 'Permintaan lintas origin ditolak.' }, 403);
}

/** Mengembalikan user admin yang sedang login, atau Response error. */
export async function requireAdmin(request: Request): Promise<User | Response> {
  const subject = getSessionSubject(readSessionCookie(request));
  if (!subject) return jsonResponse({ error: 'Sesi admin tidak valid atau sudah berakhir.' }, 401);

  const user = await prisma.user.findUnique({
    where: { uuid: subject },
    include: { roles: true },
  });
  if (!user) return jsonResponse({ error: 'Akun tidak ditemukan.' }, 401);
  if (!user.roles.some((role) => role.role === 'Admin')) {
    return jsonResponse({ error: 'Akun ini tidak memiliki akses admin.' }, 403);
  }
  return user;
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) return null;
    const raw = await request.text();
    if (raw.length > 120_000) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
  } catch {
    return null;
  }
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSafeImage(value: string): boolean {
  if (value === '') return true;
  if (/^photo-[a-zA-Z0-9-]+$/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'images.unsplash.com';
  } catch {
    return false;
  }
}

export type ArticleInput = {
  title: string;
  slug: string;
  categoryUuid: string;
  content: string;
  imageSeo: string;
  tags: string[];
  titleSeo: string;
  descSeo: string;
};

function text(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() : null;
}

export function validateArticleInput(value: Record<string, unknown>): ArticleInput | string {
  const title = text(value.title);
  const slug = text(value.slug);
  const categoryUuid = text(value.categoryUuid);
  const content = typeof value.content === 'string' ? value.content.trim() : null;
  const imageSeo = text(value.imageSeo) ?? '';
  const titleSeo = text(value.titleSeo);
  const descSeo = text(value.descSeo);

  if (!title || title.length > 180) return 'Judul wajib diisi (maksimal 180 karakter).';
  if (!slug || slug.length > 190 || !slugPattern.test(slug)) {
    return 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.';
  }
  if (!categoryUuid) return 'Kategori wajib dipilih.';
  if (!content || content.length > 100_000) return 'Konten wajib diisi (maksimal 100.000 karakter).';
  if (imageSeo.length > 500 || !isSafeImage(imageSeo)) {
    return 'Gambar harus berupa ID foto Unsplash atau URL images.unsplash.com yang aman.';
  }
  if (!titleSeo || titleSeo.length > 180) return 'Judul SEO wajib diisi (maksimal 180 karakter).';
  if (!descSeo || descSeo.length > 300) return 'Deskripsi SEO wajib diisi (maksimal 300 karakter).';

  let tags: string[] = [];
  if (value.tags !== undefined) {
    if (!Array.isArray(value.tags)) return 'Tags harus berupa daftar teks.';
    tags = [...new Set(value.tags.map((tag) => (typeof tag === 'string' ? tag.trim().toLowerCase() : '')).filter(Boolean))];
    if (tags.length > 12) return 'Maksimal 12 tag.';
    if (tags.some((tag) => tag.length > 30)) return 'Setiap tag maksimal 30 karakter.';
  }

  return { title, slug, categoryUuid, content, imageSeo, tags, titleSeo, descSeo };
}

export type CategoryInput = {
  name: string;
  slug: string;
  desc: string | null;
  titleSeo: string;
  descSeo: string;
  showOnHome: boolean;
  homeOrder: number;
};

export function validateCategoryInput(value: Record<string, unknown>): CategoryInput | string {
  const name = text(value.name);
  const slug = text(value.slug);
  const desc = value.desc === undefined || value.desc === null ? null : text(value.desc);
  const titleSeo = text(value.titleSeo);
  const descSeo = text(value.descSeo);
  const showOnHome = value.showOnHome !== false;
  const rawOrder = value.homeOrder === undefined ? 0 : Number(value.homeOrder);

  if (!name || name.length > 80) return 'Nama kategori wajib diisi (maksimal 80 karakter).';
  if (!slug || slug.length > 100 || !slugPattern.test(slug)) {
    return 'Slug kategori hanya boleh berisi huruf kecil, angka, dan tanda hubung.';
  }
  if (desc !== null && desc.length > 1000) return 'Deskripsi kategori maksimal 1.000 karakter.';
  if (!titleSeo || titleSeo.length > 160) return 'Judul SEO wajib diisi (maksimal 160 karakter).';
  if (!descSeo || descSeo.length > 300) return 'Deskripsi SEO wajib diisi (maksimal 300 karakter).';
  if (!Number.isInteger(rawOrder) || rawOrder < 0 || rawOrder > 999) {
    return 'Urutan beranda harus angka 0–999.';
  }

  return { name, slug, desc, titleSeo, descSeo, showOnHome, homeOrder: rawOrder };
}

export type MenuInput = {
  label: string;
  type: 'Category' | 'Link' | 'Group';
  categoryUuid: string | null;
  url: string | null;
  parentUuid: string | null;
  position: number;
  isMega: boolean;
  isActive: boolean;
};

function isSafeMenuUrl(value: string): boolean {
  if (value.startsWith('/') || value.startsWith('#')) return true;
  if (/^https:\/\/[^\s]+$/i.test(value)) return true;
  return /^mailto:[^\s]+@[^\s]+$/i.test(value);
}

export function validateMenuInput(value: Record<string, unknown>): MenuInput | string {
  const label = text(value.label);
  const type = text(value.type);
  const categoryUuid = value.categoryUuid === undefined || value.categoryUuid === null || value.categoryUuid === ''
    ? null
    : text(value.categoryUuid);
  const url = value.url === undefined || value.url === null || value.url === '' ? null : text(value.url);
  const parentUuid = value.parentUuid === undefined || value.parentUuid === null || value.parentUuid === ''
    ? null
    : text(value.parentUuid);
  const rawPosition = value.position === undefined ? 0 : Number(value.position);
  const isMega = value.isMega === true;
  const isActive = value.isActive !== false;

  if (!label || label.length > 80) return 'Label menu wajib diisi (maksimal 80 karakter).';
  if (type !== 'Category' && type !== 'Link' && type !== 'Group') return 'Tipe menu tidak valid.';
  if (!Number.isInteger(rawPosition) || rawPosition < 0 || rawPosition > 999) {
    return 'Urutan menu harus angka 0–999.';
  }
  if (type === 'Category' && !categoryUuid) return 'Pilih kategori untuk menu bertipe kategori.';
  if (type === 'Link') {
    if (!url) return 'URL wajib diisi untuk menu bertipe tautan.';
    if (url.length > 500 || !isSafeMenuUrl(url)) {
      return 'URL harus diawali /, #, https://, atau mailto:.';
    }
  }
  if (type !== 'Link' && url) return 'URL hanya dipakai untuk menu bertipe tautan.';
  if (type !== 'Category' && categoryUuid) return 'Kategori hanya dipakai untuk menu bertipe kategori.';

  return {
    label,
    type,
    categoryUuid,
    url,
    parentUuid,
    position: rawPosition,
    isMega,
    isActive,
  };
}

export type AdInput = {
  title: string;
  description: string | null;
  image: string;
  url: string;
  isActive: boolean;
  position: number;
};

function isSafeAdImage(value: string): boolean {
  if (value === '') return true;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateAdInput(value: Record<string, unknown>): AdInput | string {
  const title = text(value.title);
  const description = value.description === undefined || value.description === null
    ? null
    : text(value.description);
  const image = text(value.image) ?? '';
  const url = text(value.url);
  const isActive = value.isActive !== false;
  const rawPosition = value.position === undefined ? 0 : Number(value.position);

  if (!title || title.length > 120) return 'Judul iklan wajib diisi (maksimal 120 karakter).';
  if (description !== null && description.length > 300) return 'Deskripsi iklan maksimal 300 karakter.';
  if (image.length > 500 || !isSafeAdImage(image)) return 'Gambar iklan harus URL https:// yang valid.';
  if (!url) return 'URL tujuan iklan wajib diisi.';
  if (url.length > 500 || !isSafeMenuUrl(url)) {
    return 'URL iklan harus diawali /, #, https://, atau mailto:.';
  }
  if (!Number.isInteger(rawPosition) || rawPosition < 0 || rawPosition > 999) {
    return 'Urutan iklan harus angka 0–999.';
  }

  return { title, description, image, url, isActive, position: rawPosition };
}
