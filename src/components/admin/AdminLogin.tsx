import { useState } from 'react';
import type { FormEvent } from 'react';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/admin/login.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? 'Gagal masuk. Coba lagi.');
        return;
      }
      window.location.reload();
    } catch {
      setError('Tidak dapat menghubungi server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="cms-auth">
      <section className="cms-auth-card">
        <a className="cms-brand" href="/">
          <span className="cms-brand-mark">r.</span>
          <span>ruang<span className="cms-brand-light">cerita</span></span>
        </a>
        <span className="cms-eyebrow">CMS · AREA TERBATAS</span>
        <h1>Masuk untuk mengelola cerita.</h1>
        <p className="cms-muted">Gunakan akun admin yang terdaftar di database.</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="cms-email">Email</label>
          <input
            id="cms-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@ruangcerita.id"
            autoComplete="username"
            required
          />

          <label htmlFor="cms-password">Password</label>
          <input
            id="cms-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••••••"
            autoComplete="current-password"
            required
          />

          {error && <p className="cms-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading || !email || !password}>
            {loading ? 'Memeriksa…' : 'Masuk ke dashboard'}
          </button>
        </form>

        <a className="cms-back" href="/">← Kembali ke situs</a>
      </section>
    </main>
  );
}
