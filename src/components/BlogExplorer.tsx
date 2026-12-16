import { useMemo, useState } from 'react';
import type { BlogPost } from '../data/posts';
import { coverImageUrl } from '../lib/image';

type Props = {
  posts: BlogPost[];
  categories: string[];
  eyebrow?: string;
  title?: string;
};

export default function BlogExplorer({
  posts,
  categories,
  eyebrow = 'JELAJAHI JURNAL',
  title = 'Cerita untuk dibaca pelan-pelan.',
}: Props) {
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [query, setQuery] = useState('');

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id');
    return posts.filter((post) => {
      const matchesCategory = activeCategory === 'Semua' || post.category === activeCategory;
      const searchableText = `${post.title} ${post.excerpt} ${post.author} ${post.category}`.toLocaleLowerCase('id');
      return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery));
    });
  }, [activeCategory, posts, query]);

  return (
    <section className="explorer" aria-label="Jelajahi artikel">
      <div className="explorer-top">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        <label className="search-box">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder="Cari cerita..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Cari artikel"
          />
          <kbd>⌘ K</kbd>
        </label>
      </div>

      <div className="category-list" aria-label="Filter kategori">
        {categories.map((category) => (
          <button
            className={`category-button${activeCategory === category ? ' active' : ''}`}
            key={category}
            type="button"
            onClick={() => setActiveCategory(category)}
            aria-pressed={activeCategory === category}
          >
            {category}
          </button>
        ))}
      </div>

      {filteredPosts.length > 0 ? (
        <div className="post-grid">
          {filteredPosts.map((post, index) => (
            <article className={`post-card${index === 0 ? ' featured-card' : ''}`} key={post.slug}>
              <a className={`post-image ${post.accent}`} href={`/artikel/${post.slug}`} aria-label={`Baca ${post.title}`}>
                <img
                  src={coverImageUrl(post.cover, 1100)}
                  alt=""
                  loading="lazy"
                />
                <span className="image-category">{post.category}</span>
                <span className="image-arrow" aria-hidden="true">↗</span>
              </a>
              <div className="post-meta"><span>{post.date}</span><i />{post.readTime}</div>
              <h3><a href={`/artikel/${post.slug}`}>{post.title}</a></h3>
              <p>{post.excerpt}</p>
              <div className="post-author"><span className="avatar">{post.author.charAt(0)}</span>{post.author}</div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span>✳</span>
          <h3>Belum ada cerita yang cocok.</h3>
          <p>Coba kata kunci atau kategori lain, ya.</p>
          <button type="button" onClick={() => { setQuery(''); setActiveCategory('Semua'); }}>Lihat semua cerita</button>
        </div>
      )}
    </section>
  );
}
