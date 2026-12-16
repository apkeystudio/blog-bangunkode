import { useEffect, useMemo, useState } from 'react';
import RichTextEditor from '../admin/RichTextEditor';

type CommentItem = {
  id: number;
  authorName: string;
  content: string;
  createdAt: string;
  parentId: number | null;
  replies: CommentItem[];
};

type Props = {
  slug: string;
};

type FormState = {
  authorName: string;
  authorEmail: string;
  content: string;
};

const emptyForm: FormState = { authorName: '', authorEmail: '', content: '' };

function countAll(comments: CommentItem[]): number {
  return comments.reduce((total, item) => total + 1 + countAll(item.replies || []), 0);
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '?';
  const second = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '';
  return (first + second).toUpperCase();
}

export default function CommentSection({ slug }: Props) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState<FormState>(emptyForm);
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitOk, setSubmitOk] = useState('');

  const total = useMemo(() => countAll(comments), [comments]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');

    fetch(`/api/articles/${encodeURIComponent(slug)}/comments.json`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((data as { error?: string }).error || 'Gagal memuat komentar.');
        return data as { comments?: CommentItem[] };
      })
      .then((data) => {
        if (cancelled) return;
        setComments(Array.isArray(data.comments) ? data.comments : []);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Gagal memuat komentar.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitOk('');

    const authorName = form.authorName.trim();
    const authorEmail = form.authorEmail.trim();
    const content = form.content.trim();
    if (!authorName) {
      setSubmitError('Nama wajib diisi.');
      return;
    }
    if (!content || content === '<p><br></p>') {
      setSubmitError('Tulis komentar terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/articles/${encodeURIComponent(slug)}/comments.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName,
          authorEmail: authorEmail || null,
          content,
          parentId: replyTo?.id ?? null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; comment?: CommentItem };
      if (!res.ok || !data.comment) {
        throw new Error(data.error || 'Gagal mengirim komentar.');
      }

      const created = data.comment;
      setComments((prev) => {
        if (!created.parentId) return [...prev, created];
        return prev.map((item) => {
          if (item.id !== created.parentId) return item;
          return { ...item, replies: [...(item.replies || []), created] };
        });
      });

      setForm((prev) => ({ authorName: prev.authorName, authorEmail: prev.authorEmail, content: '' }));
      setReplyTo(null);
      setSubmitOk('Komentar berhasil dikirim.');
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal mengirim komentar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="comments" aria-labelledby="comments-title">
      <div className="comments-head">
        <span className="section-kicker">Diskusi</span>
        <h2 id="comments-title" className="comments-title">Komentar <span className="comments-count">({total})</span></h2>
        <p className="comments-sub">Bagikan pendapatmu dengan sopan. Kamu bisa membalas komentar orang lain.</p>
      </div>

      <div className="comment-form-wrap">
        <div className="comment-form-head">
          <h3>{replyTo ? `Balas ${replyTo.authorName}` : 'Tulis komentar'}</h3>
          {replyTo && (
            <button
              type="button"
              className="comment-cancel-reply"
              onClick={() => setReplyTo(null)}
            >
              Batal membalas
            </button>
          )}
        </div>

        {replyTo && (
          <div className="comment-replying-to">
            Membalas <strong>{replyTo.authorName}</strong>
          </div>
        )}

        <form className="comment-form" onSubmit={onSubmit}>
          <div className="comment-form-row">
            <label className="comment-field">
              <span>Nama *</span>
              <input
                type="text"
                name="authorName"
                placeholder="Nama kamu"
                maxLength={80}
                required
                value={form.authorName}
                onChange={(e) => setForm((prev) => ({ ...prev, authorName: e.target.value }))}
              />
            </label>
            <label className="comment-field">
              <span>Email (opsional)</span>
              <input
                type="email"
                name="authorEmail"
                placeholder="email@contoh.com"
                maxLength={160}
                value={form.authorEmail}
                onChange={(e) => setForm((prev) => ({ ...prev, authorEmail: e.target.value }))}
              />
            </label>
          </div>

          <div className="comment-field">
            <span>Komentar *</span>
            <div className="comment-editor">
              <RichTextEditor
                value={form.content}
                onChange={(html) => setForm((prev) => ({ ...prev, content: html }))}
                placeholder={replyTo ? `Tulis balasan untuk ${replyTo.authorName}...` : 'Tulis komentar kamu...'}
              />
            </div>
          </div>

          {submitError && <p className="comment-feedback is-error" role="alert">{submitError}</p>}
          {submitOk && <p className="comment-feedback is-ok" role="status">{submitOk}</p>}

          <div className="comment-form-actions">
            <button type="submit" className="comment-submit" disabled={submitting}>
              {submitting ? 'Mengirim...' : replyTo ? 'Kirim balasan' : 'Kirim komentar'}
            </button>
          </div>
        </form>
      </div>

      <div className="comment-list-wrap">
        {loading && <p className="comment-state">Memuat komentar...</p>}
        {!loading && loadError && <p className="comment-state is-error">{loadError}</p>}
        {!loading && !loadError && comments.length === 0 && (
          <p className="comment-state">Belum ada komentar. Jadilah yang pertama.</p>
        )}

        {!loading && !loadError && comments.length > 0 && (
          <ul className="comment-list">
            {comments.map((comment) => (
              <li key={comment.id} className="comment-item">
                <article className="comment-card">
                  <div className="comment-avatar" aria-hidden="true">{initials(comment.authorName)}</div>
                  <div className="comment-body">
                    <div className="comment-meta">
                      <strong className="comment-author">{comment.authorName}</strong>
                      <span className="comment-date">{comment.createdAt}</span>
                    </div>
                    <div
                      className="comment-content"
                      dangerouslySetInnerHTML={{ __html: comment.content }}
                    />
                    <div className="comment-actions">
                      <button
                        type="button"
                        className="comment-reply-btn"
                        onClick={() => {
                          setReplyTo(comment);
                          setSubmitError('');
                          setSubmitOk('');
                          document.querySelector('.comment-form-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                      >
                        Balas
                      </button>
                    </div>
                  </div>
                </article>

                {comment.replies && comment.replies.length > 0 && (
                  <ul className="comment-replies">
                    {comment.replies.map((reply) => (
                      <li key={reply.id} className="comment-item is-reply">
                        <article className="comment-card">
                          <div className="comment-avatar is-reply" aria-hidden="true">{initials(reply.authorName)}</div>
                          <div className="comment-body">
                            <div className="comment-meta">
                              <strong className="comment-author">{reply.authorName}</strong>
                              <span className="comment-date">{reply.createdAt}</span>
                            </div>
                            <div
                              className="comment-content"
                              dangerouslySetInnerHTML={{ __html: reply.content }}
                            />
                            <div className="comment-actions">
                              <button
                                type="button"
                                className="comment-reply-btn"
                                onClick={() => {
                                  setReplyTo(comment);
                                  setSubmitError('');
                                  setSubmitOk('');
                                  document.querySelector('.comment-form-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }}
                              >
                                Balas
                              </button>
                            </div>
                          </div>
                        </article>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
