import { useEffect, useMemo, useState } from 'react';
import type { BlogPost } from '../../data/posts';

type Props = {
  initialQuery?: string;
};

function coverUrl(cover: string, width = 800): string {
  if (cover.startsWith('https://images.unsplash.com/')) return cover;
  return `https://images.unsplash.com/${encodeURIComponent(cover)}?auto=format&fit=crop&w=${width}&q=90`;
}

const PAGE_SIZE = 10;

export default function NewsSearch({ initialQuery = '' }: Props) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    fetch('/api/posts.json')
      .then((response) => {
        if (!response.ok) throw new Error('failed');
        return response.json() as Promise<{ posts: BlogPost[] }>;
      })
      .then((data) => {
        if (!active) return;
        setPosts(data.posts ?? []);
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set('q', query.trim());
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
    setPage(1);
  }, [query]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return posts;
    return posts.filter((post) => {
      const haystack = [post.title, post.excerpt, post.category, post.author, ...(post.tags ?? [])]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [posts, query]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedResults = results.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  return (
    <div className="search">
      <form className="search-form" role="search" onSubmit={(event) => event.preventDefault()}>
        <label className="search-label" htmlFor="cari-q">
          Kata kunci
        </label>
        <div className="search-field">
          <input
            id="cari-q"
            type="search"
            value={query}
            placeholder="Cari judul, kategori, tag, atau penulis…"
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
          <span className="search-mark" aria-hidden="true">⌕</span>
        </div>
      </form>

      {status === 'loading' && <p className="search-note">Memuat artikel…</p>}

      {status === 'error' && (
        <p className="search-note">
          Gagal memuat artikel. Coba muat ulang halaman ini.
        </p>
      )}

      {status === 'ready' && (
        <>
          <h2 className="search-note" aria-live="polite">
            {results.length > 0
              ? `${results.length} artikel ditemukan${query.trim() ? ` untuk “${query.trim()}”` : ''}.`
              : 'Tidak ada artikel yang cocok.'}
          </h2>

          {results.length > 0 ? (
            <>
            <div className="card-grid is-three">
              {pagedResults.map((post) => (
                <article className="news-card" key={post.slug}>
                  <a
                    className="card-media"
                    href={`/artikel/${post.slug}`}
                    aria-label={`${post.category}: ${post.title}`}
                  >
                    <img src={coverUrl(post.cover, 800)} alt="" loading="lazy" />
                    <span className="card-cat">{post.category}</span>
                  </a>
                  <div className="card-body">
                    <div className="card-meta">
                      <span>{post.date}</span>
                      <i aria-hidden="true"></i>
                      <span>{post.readTime}</span>
                    </div>
                    <h3>
                      <a href={`/artikel/${post.slug}`}>{post.title}</a>
                    </h3>
                    <p>{post.excerpt}</p>
                    <span className="card-author">{post.author}</span>
                  </div>
                </article>
              ))}
            </div>
            {totalPages > 1 && (
              <nav className="news-pagination" aria-label="Paginasi hasil pencarian">
                <button type="button" className="news-page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1}>
                  Sebelumnya
                </button>
                <span className="news-page-indicator">Halaman {safePage} dari {totalPages}</span>
                <button type="button" className="news-page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}>
                  Berikutnya
                </button>
              </nav>
            )}
            </>
          ) : (
            <div className="archive-empty">
              <span aria-hidden="true">✳</span>
              <h2>Belum ada yang cocok.</h2>
              <p>Coba kata kunci lain, atau mulai dari artikel terbaru.</p>
              <a href="/#terbaru">Lihat artikel terbaru ↗</a>
            </div>
          )}
        </>
      )}
    </div>
  );
}
