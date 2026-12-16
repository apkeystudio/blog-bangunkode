/** Deteksi apakah konten adalah HTML (dari editor Quill). */
export function isHtmlContent(content: string): boolean {
  return /<(p|h[1-6]|ul|ol|blockquote|pre|div|figure|img|br)\b/i.test(content);
}

/** Hapus tag HTML menjadi teks polos. */
export function stripHtml(value: string): string {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ubah teks polos (paragraf dipisah baris kosong) menjadi HTML aman sederhana. */
export function plainTextToHtml(content: string): string {
  return content
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Normalisasi konten untuk ditampilkan: HTML apa adanya, teks polos dikonversi ke <p>. */
export function contentToHtml(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return '';
  return isHtmlContent(trimmed) ? trimmed : plainTextToHtml(trimmed);
}

/** Hitung kata dari HTML atau teks polos. */
export function countWords(content: string): number {
  const plain = isHtmlContent(content) ? stripHtml(content) : content.replace(/\s+/g, ' ').trim();
  return plain ? plain.split(/\s+/).length : 0;
}

/** Ambil kalimat pertama dari HTML/teks polos. */
export function firstSentencesPlain(content: string, max = 155): string {
  const flat = (isHtmlContent(content) ? stripHtml(content) : content.replace(/\s+/g, ' ')).trim();
  if (!flat) return '';
  const parts = flat.match(/[^.!?]+[.!?]?/g) ?? [flat];
  let out = '';
  for (const raw of parts) {
    const sentence = raw.trim();
    if (!sentence) continue;
    const next = out ? `${out} ${sentence}` : sentence;
    if (next.length > max) {
      if (!out) return `${sentence.slice(0, max - 1).trimEnd()}…`;
      break;
    }
    out = next;
    if (out.length >= Math.floor(max * 0.6)) break;
  }
  return out || flat.slice(0, max).trimEnd();
}

const ALLOWED_COMMENT_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'blockquote',
  'ul', 'ol', 'li', 'a', 'pre', 'code', 'span',
]);

/** Sanitasi HTML komentar publik (whitelist tag/atribut) untuk mencegah XSS. */
export function sanitizeCommentHtml(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';

  // Hapus blok berbahaya
  let html = trimmed
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\s*(script|style|iframe|object|embed|form|input|textarea|button|meta|link|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed|form|input|textarea|button|meta|link|base)\b[^>]*\/?\s*>/gi, '');

  // Filter tag: hanya izinkan whitelist
  html = html.replace(/<\/?([a-z0-9]+)(\s[^>]*)?>/gi, (match, tagName: string, attrs: string | undefined) => {
    const tag = tagName.toLowerCase();
    if (!ALLOWED_COMMENT_TAGS.has(tag)) return '';
    if (tag === 'br') return '<br>';

    const closing = match.startsWith('</');
    if (closing) return `</${tag}>`;

    if (tag === 'a') {
      const hrefMatch = (attrs || '').match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const rawHref = (hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? '').trim();
      const safeHref = sanitizeHref(rawHref);
      if (!safeHref) return '<a>';
      return `<a href="${escapeHtmlAttr(safeHref)}" target="_blank" rel="nofollow noopener noreferrer">`;
    }

    // buang semua atribut untuk tag lain (Quill span class dsb tidak perlu)
    return `<${tag}>`;
  });

  // Buang atribut event handler yang mungkin lolos (defense-in-depth)
  html = html.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/\s(href|src)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*'|\s*javascript:[^\s>]*)/gi, '');

  return normalizeHtml(html);
}

function sanitizeHref(href: string): string {
  if (!href) return '';
  const decoded = href.replace(/&#(\d+);?/g, (_, n) => String.fromCharCode(Number(n))).replace(/&#x([0-9a-f]+);?/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).trim();
  const lower = decoded.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) return '';
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('mailto:') || lower.startsWith('/') || lower.startsWith('#')) {
    return decoded;
  }
  // izinkan link relatif sederhana tanpa protokol
  if (/^[a-z0-9][a-z0-9._/-]*$/i.test(decoded)) return decoded;
  return '';
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Normalisasi HTML komentar: kosongkan jika hanya paragraph kosong. */
export function normalizeHtml(html: string): string {
  const trimmed = (html || '').trim();
  if (!trimmed) return '';
  const withoutEmpty = trimmed
    .replace(/<p>(\s|<br\s*\/?>|&nbsp;)*<\/p>/gi, '')
    .replace(/<span>(\s|&nbsp;)*<\/span>/gi, '')
    .trim();
  return withoutEmpty;
}
