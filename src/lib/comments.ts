import { prisma } from './prisma';
import { sanitizeCommentHtml, stripHtml } from './content';

export type PublicComment = {
  id: number;
  authorName: string;
  content: string;
  createdAt: string;
  parentId: number | null;
  replies: PublicComment[];
};

type CommentRow = {
  id: number;
  parentId: number | null;
  authorName: string;
  content: string;
  createdAt: Date;
  isVisible: boolean;
};

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

function toPublicComment(row: CommentRow): PublicComment {
  return {
    id: row.id,
    authorName: row.authorName,
    content: row.content,
    createdAt: dateFormatter.format(row.createdAt),
    parentId: row.parentId,
    replies: [],
  };
}

export async function getCommentsForArticleSlug(slug: string): Promise<PublicComment[]> {
  const article = await prisma.article.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!article) return [];

  const rows = await prisma.comment.findMany({
    where: { articleId: article.id, isVisible: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      parentId: true,
      authorName: true,
      content: true,
      createdAt: true,
      isVisible: true,
    },
  });

  const byId = new Map<number, PublicComment>();
  const roots: PublicComment[] = [];

  for (const row of rows) {
    byId.set(row.id, toPublicComment(row));
  }

  for (const row of rows) {
    const comment = byId.get(row.id)!;
    if (row.parentId && byId.has(row.parentId)) {
      const parent = byId.get(row.parentId)!;
      // hanya satu level nesting di UI: balasan ke balasan tetap ditaruh di root parent
      if (parent.parentId === null) {
        parent.replies.push(comment);
      } else {
        const root = byId.get(parent.parentId);
        (root ?? parent).replies.push(comment);
      }
    } else {
      roots.push(comment);
    }
  }

  return roots;
}

export type CreateCommentInput = {
  authorName: string;
  authorEmail?: string | null;
  content: string;
  parentId?: number | null;
};

export type CreateCommentResult =
  | { ok: true; comment: PublicComment }
  | { ok: false; status: number; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createCommentForArticleSlug(
  slug: string,
  input: CreateCommentInput,
): Promise<CreateCommentResult> {
  const authorName = (input.authorName || '').trim();
  const authorEmailRaw = (input.authorEmail || '').trim();
  const authorEmail = authorEmailRaw ? authorEmailRaw.toLowerCase() : null;
  const contentHtml = sanitizeCommentHtml(input.content || '');
  const contentText = stripHtml(contentHtml);

  if (!authorName) return { ok: false, status: 400, error: 'Nama wajib diisi.' };
  if (authorName.length > 80) return { ok: false, status: 400, error: 'Nama maksimal 80 karakter.' };
  if (authorEmail && (authorEmail.length > 160 || !EMAIL_RE.test(authorEmail))) {
    return { ok: false, status: 400, error: 'Email tidak valid.' };
  }
  if (!contentText) return { ok: false, status: 400, error: 'Komentar tidak boleh kosong.' };
  if (contentText.length > 3000) return { ok: false, status: 400, error: 'Komentar maksimal 3.000 karakter.' };
  if (contentHtml.length > 20_000) return { ok: false, status: 400, error: 'Komentar terlalu panjang.' };

  const article = await prisma.article.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!article) return { ok: false, status: 404, error: 'Artikel tidak ditemukan.' };

  let parentId: number | null = null;
  if (input.parentId !== undefined && input.parentId !== null) {
    const raw = Number(input.parentId);
    if (!Number.isInteger(raw) || raw <= 0) {
      return { ok: false, status: 400, error: 'Komentar yang dibalas tidak valid.' };
    }
    const parent = await prisma.comment.findUnique({
      where: { id: raw },
      select: { id: true, articleId: true, parentId: true, isVisible: true },
    });
    if (!parent || !parent.isVisible || parent.articleId !== article.id) {
      return { ok: false, status: 404, error: 'Komentar yang dibalas tidak ditemukan.' };
    }
    // jika membalas balasan, tautkan ke komentar root
    parentId = parent.parentId ?? parent.id;
  }

  const created = await prisma.comment.create({
    data: {
      articleId: article.id,
      parentId,
      authorName,
      authorEmail,
      content: contentHtml,
      isVisible: true,
    },
    select: {
      id: true,
      parentId: true,
      authorName: true,
      content: true,
      createdAt: true,
      isVisible: true,
    },
  });

  return { ok: true, comment: toPublicComment(created) };
}
