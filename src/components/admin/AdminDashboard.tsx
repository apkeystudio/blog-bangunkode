import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import RichTextEditor from './RichTextEditor';
import { countWords, firstSentencesPlain } from '../../lib/content';
import { coverImageUrl } from '../../lib/image';

type AdminCategory = {
  id: string;
  uuid: string;
  name: string;
  slug: string;
  desc: string | null;
  titleSeo: string;
  descSeo: string;
  showOnHome: boolean;
  homeOrder: number;
  articleCount: number;
  updatedAt: string;
};

type AdminArticle = {
  id: string;
  title: string;
  slug: string;
  categoryUuid: string;
  categoryName: string;
  author: string;
  content: string;
  imageSeo: string;
  tags: string[];
  titleSeo: string;
  descSeo: string;
  createdAt: string;
  updatedAt: string;
};

type ArticleForm = {
  title: string;
  slug: string;
  categoryUuid: string;
  content: string;
  imageSeo: string;
  tagsText: string;
  titleSeo: string;
  descSeo: string;
};

type CategoryForm = {
  name: string;
  slug: string;
  desc: string;
  titleSeo: string;
  descSeo: string;
  showOnHome: boolean;
  homeOrder: string;
};

type AdminAd = {
  id: string;
  uuid: string;
  title: string;
  description: string | null;
  image: string;
  url: string;
  isActive: boolean;
  position: number;
  updatedAt: string;
};

type AdForm = {
  title: string;
  description: string;
  image: string;
  url: string;
  isActive: boolean;
  position: string;
};

type AdminMenu = {
  id: string;
  uuid: string;
  label: string;
  type: 'Category' | 'Link' | 'Group';
  categoryUuid: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  url: string | null;
  parentUuid: string | null;
  position: number;
  isMega: boolean;
  isActive: boolean;
  childCount: number;
  updatedAt: string;
};

type MenuForm = {
  label: string;
  type: 'Category' | 'Link' | 'Group';
  categoryUuid: string;
  url: string;
  parentUuid: string;
  position: string;
  isMega: boolean;
  isActive: boolean;
};

const DEFAULT_IMAGE = 'photo-1470252649378-9c29740c9fa8';

const emptyArticle: ArticleForm = {
  title: '',
  slug: '',
  categoryUuid: '',
  content: '',
  imageSeo: DEFAULT_IMAGE,
  tagsText: '',
  titleSeo: '',
  descSeo: '',
};

const emptyCategory: CategoryForm = {
  name: '',
  slug: '',
  desc: '',
  titleSeo: '',
  descSeo: '',
  showOnHome: true,
  homeOrder: '0',
};

const emptyAd: AdForm = {
  title: '',
  description: '',
  image: '',
  url: '',
  isActive: true,
  position: '0',
};

const emptyMenu: MenuForm = {
  label: '',
  type: 'Link',
  categoryUuid: '',
  url: '',
  parentUuid: '',
  position: '0',
  isMega: false,
  isActive: true,
};

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}

function firstSentences(content: string, max = 155): string {
  return firstSentencesPlain(content, max);
}

async function api(path: string, options?: RequestInit): Promise<{ [key: string]: unknown }> {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });
  if (response.status === 401) {
    window.location.reload();
    throw new Error('Sesi berakhir.');
  }
  const data = (await response.json().catch(() => ({}))) as { [key: string]: unknown };
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Terjadi kesalahan.');
  return data;
}

export default function AdminDashboard() {
  const [tab, setTab] = useState<'articles' | 'categories' | 'menu' | 'ads'>('articles');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [articles, setArticles] = useState<AdminArticle[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [menuItems, setMenuItems] = useState<AdminMenu[]>([]);
  const [ads, setAds] = useState<AdminAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [articleMode, setArticleMode] = useState<'list' | 'editor'>('list');
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [articleForm, setArticleForm] = useState<ArticleForm>(emptyArticle);
  const [articleSlugTouched, setArticleSlugTouched] = useState(false);
  const [savingArticle, setSavingArticle] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [categoryMode, setCategoryMode] = useState<'list' | 'editor'>('list');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryForm>(emptyCategory);
  const [categorySlugTouched, setCategorySlugTouched] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);

  const [menuMode, setMenuMode] = useState<'list' | 'editor'>('list');
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [menuForm, setMenuForm] = useState<MenuForm>(emptyMenu);
  const [savingMenu, setSavingMenu] = useState(false);

  const [adMode, setAdMode] = useState<'list' | 'editor'>('list');
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [adForm, setAdForm] = useState<AdForm>(emptyAd);
  const [savingAd, setSavingAd] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [articleData, categoryData, menuData, adData] = await Promise.all([
        api('/api/admin/articles.json'),
        api('/api/admin/categories.json'),
        api('/api/admin/menu.json'),
        api('/api/admin/ads.json'),
      ]);
      setArticles((articleData.articles as AdminArticle[]) ?? []);
      setCategories((categoryData.categories as AdminCategory[]) ?? []);
      setMenuItems((menuData.items as AdminMenu[]) ?? []);
      setAds((adData.ads as AdminAd[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const filteredArticles = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return articles;
    return articles.filter((article) =>
      `${article.title} ${article.categoryName} ${article.author} ${article.slug} ${article.tags.join(' ')}`
        .toLowerCase()
        .includes(term),
    );
  }, [articles, query]);

  const menuTree = useMemo(() => {
    const byPosition = (a: AdminMenu, b: AdminMenu) =>
      a.position - b.position || a.label.localeCompare(b.label, 'id');
    return menuItems
      .filter((item) => !item.parentUuid)
      .sort(byPosition)
      .map((root) => ({
        ...root,
        children: menuItems
          .filter((item) => item.parentUuid === root.uuid)
          .sort(byPosition),
      }));
  }, [menuItems]);

  useEffect(() => {
    setPage(1);
  }, [tab, query]);

  const currentItemsCount =
    tab === 'articles' ? filteredArticles.length :
    tab === 'categories' ? categories.length :
    tab === 'menu' ? menuTree.length :
    ads.length;
  const totalPages = Math.max(1, Math.ceil(currentItemsCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedArticles = filteredArticles.slice(pageStart, pageStart + PAGE_SIZE);
  const pagedCategories = categories.slice(pageStart, pageStart + PAGE_SIZE);
  const pagedMenuTree = menuTree.slice(pageStart, pageStart + PAGE_SIZE);
  const pagedAds = ads.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const groupOptions = useMemo(
    () => menuItems.filter((item) => !item.parentUuid && item.type === 'Group' && item.id !== editingMenuId),
    [menuItems, editingMenuId],
  );

  /* ---------- Artikel ---------- */

  function startCreateArticle() {
    setArticleForm({ ...emptyArticle, categoryUuid: categories[0]?.uuid ?? '' });
    setEditingArticleId(null);
    setArticleSlugTouched(false);
    setError('');
    setNotice('');
    setArticleMode('editor');
  }

  function startEditArticle(article: AdminArticle) {
    setArticleForm({
      title: article.title,
      slug: article.slug,
      categoryUuid: article.categoryUuid,
      content: article.content,
      imageSeo: article.imageSeo,
      tagsText: article.tags.join(', '),
      titleSeo: article.titleSeo,
      descSeo: article.descSeo,
    });
    setEditingArticleId(article.id);
    setArticleSlugTouched(true);
    setError('');
    setNotice('');
    setArticleMode('editor');
  }

  function updateArticle<K extends keyof ArticleForm>(key: K, value: ArticleForm[K]) {
    setArticleForm((current) => {
      const next = { ...current, [key]: value };
      if (key === 'title' && !articleSlugTouched) next.slug = slugify(String(value));
      return next;
    });
  }

  async function saveArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingArticle(true);
    setError('');
    try {
      const payload = {
        title: articleForm.title,
        slug: articleForm.slug,
        categoryUuid: articleForm.categoryUuid,
        content: articleForm.content,
        imageSeo: articleForm.imageSeo,
        tags: articleForm.tagsText.split(',').map((tag) => tag.trim()).filter(Boolean),
        titleSeo: articleForm.titleSeo.trim() || articleForm.title,
        descSeo: articleForm.descSeo.trim() || firstSentences(articleForm.content),
      };
      const path = editingArticleId
        ? `/api/admin/articles/${editingArticleId}.json`
        : '/api/admin/articles.json';
      await api(path, { method: editingArticleId ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      setArticleMode('list');
      setNotice(editingArticleId ? 'Perubahan artikel tersimpan.' : 'Artikel baru berhasil dibuat.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan artikel.');
    } finally {
      setSavingArticle(false);
    }
  }

  async function deleteArticle(article: AdminArticle) {
    if (!window.confirm(`Hapus "${article.title}"? Tindakan ini permanen.`)) return;
    setBusyId(article.id);
    setError('');
    try {
      await api(`/api/admin/articles/${article.id}.json`, { method: 'DELETE' });
      await loadAll();
      setNotice('Artikel dihapus.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus artikel.');
    } finally {
      setBusyId(null);
    }
  }

  /* ---------- Kategori ---------- */

  function startCreateCategory() {
    setCategoryForm(emptyCategory);
    setEditingCategoryId(null);
    setCategorySlugTouched(false);
    setError('');
    setNotice('');
    setCategoryMode('editor');
  }

  function startEditCategory(category: AdminCategory) {
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      desc: category.desc ?? '',
      titleSeo: category.titleSeo,
      descSeo: category.descSeo,
      showOnHome: category.showOnHome,
      homeOrder: String(category.homeOrder),
    });
    setEditingCategoryId(category.id);
    setCategorySlugTouched(true);
    setError('');
    setNotice('');
    setCategoryMode('editor');
  }

  function updateCategory<K extends keyof CategoryForm>(key: K, value: CategoryForm[K]) {
    setCategoryForm((current) => {
      const next = { ...current, [key]: value };
      if (key === 'name' && !categorySlugTouched) next.slug = slugify(String(value));
      if (key === 'name' && !editingCategoryId && !next.titleSeo) {
        next.titleSeo = `${String(value)} — Ruang Cerita`;
      }
      return next;
    });
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingCategory(true);
    setError('');
    try {
      const payload = {
        name: categoryForm.name,
        slug: categoryForm.slug,
        desc: categoryForm.desc.trim() || null,
        titleSeo: categoryForm.titleSeo.trim() || `${categoryForm.name} — Ruang Cerita`,
        descSeo: categoryForm.descSeo.trim() || categoryForm.desc.trim() || `Kumpulan artikel ${categoryForm.name}.`,
        showOnHome: categoryForm.showOnHome,
        homeOrder: Number(categoryForm.homeOrder) || 0,
      };
      const path = editingCategoryId
        ? `/api/admin/categories/${editingCategoryId}.json`
        : '/api/admin/categories.json';
      await api(path, { method: editingCategoryId ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      setCategoryMode('list');
      setNotice(editingCategoryId ? 'Kategori diperbarui.' : 'Kategori baru dibuat.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kategori.');
    } finally {
      setSavingCategory(false);
    }
  }

  async function toggleCategoryHome(category: AdminCategory) {
    setBusyId(category.id);
    setError('');
    try {
      await api(`/api/admin/categories/${category.id}.json`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: category.name,
          slug: category.slug,
          desc: category.desc,
          titleSeo: category.titleSeo,
          descSeo: category.descSeo,
          showOnHome: !category.showOnHome,
          homeOrder: category.homeOrder,
        }),
      });
      await loadAll();
      setNotice(
        category.showOnHome
          ? `Kategori "${category.name}" disembunyikan dari beranda.`
          : `Kategori "${category.name}" tampil di beranda.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah tampilan beranda.');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteCategory(category: AdminCategory) {
    if (!window.confirm(`Hapus kategori "${category.name}"?`)) return;
    setBusyId(category.id);
    setError('');
    try {
      await api(`/api/admin/categories/${category.id}.json`, { method: 'DELETE' });
      await loadAll();
      setNotice('Kategori dihapus.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus kategori.');
    } finally {
      setBusyId(null);
    }
  }

  /* ---------- Menu ---------- */

  function startCreateMenu(parentUuid = '') {
    setMenuForm({
      ...emptyMenu,
      type: 'Category',
      categoryUuid: categories[0]?.uuid ?? '',
      parentUuid,
      position: String(
        (menuItems.filter((item) => (item.parentUuid ?? '') === parentUuid).length + 1) * 10,
      ),
    });
    setEditingMenuId(null);
    setError('');
    setNotice('');
    setMenuMode('editor');
  }

  function startEditMenu(item: AdminMenu) {
    setMenuForm({
      label: item.label,
      type: item.type,
      categoryUuid: item.categoryUuid ?? '',
      url: item.url ?? '',
      parentUuid: item.parentUuid ?? '',
      position: String(item.position),
      isMega: item.isMega,
      isActive: item.isActive,
    });
    setEditingMenuId(item.id);
    setError('');
    setNotice('');
    setMenuMode('editor');
  }

  function updateMenu<K extends keyof MenuForm>(key: K, value: MenuForm[K]) {
    setMenuForm((current) => {
      const next = { ...current, [key]: value };
      if (key === 'type') {
        if (value !== 'Category') next.categoryUuid = '';
        if (value !== 'Link') next.url = '';
        if (value !== 'Group') next.isMega = false;
      }
      return next;
    });
  }

  async function saveMenu(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingMenu(true);
    setError('');
    try {
      const payload = {
        label: menuForm.label,
        type: menuForm.type,
        categoryUuid: menuForm.type === 'Category' ? menuForm.categoryUuid : null,
        url: menuForm.type === 'Link' ? menuForm.url.trim() : null,
        parentUuid: menuForm.parentUuid || null,
        position: Number(menuForm.position) || 0,
        isMega: menuForm.type === 'Group' && !menuForm.parentUuid ? menuForm.isMega : false,
        isActive: menuForm.isActive,
      };
      const path = editingMenuId ? `/api/admin/menu/${editingMenuId}.json` : '/api/admin/menu.json';
      await api(path, { method: editingMenuId ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      setMenuMode('list');
      setNotice(editingMenuId ? 'Menu diperbarui.' : 'Menu baru dibuat.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan menu.');
    } finally {
      setSavingMenu(false);
    }
  }

  async function deleteMenu(item: AdminMenu) {
    const warning = item.childCount > 0
      ? `Hapus menu "${item.label}" beserta ${item.childCount} submenu?`
      : `Hapus menu "${item.label}"?`;
    if (!window.confirm(warning)) return;
    setBusyId(item.id);
    setError('');
    try {
      await api(`/api/admin/menu/${item.id}.json`, { method: 'DELETE' });
      await loadAll();
      setNotice('Menu dihapus.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus menu.');
    } finally {
      setBusyId(null);
    }
  }

  function menuTypeLabel(item: AdminMenu): string {
    if (item.type === 'Category') return `Kategori · ${item.categoryName ?? '—'}`;
    if (item.type === 'Link') return `Tautan · ${item.url ?? '—'}`;
    return item.isMega ? 'Grup · mega menu' : 'Grup · dropdown';
  }

  /* ---------- Iklan sidebar ---------- */

  function startCreateAd() {
    setAdForm({ ...emptyAd, position: String((ads.length + 1) * 10) });
    setEditingAdId(null);
    setError('');
    setNotice('');
    setAdMode('editor');
  }

  function startEditAd(ad: AdminAd) {
    setAdForm({
      title: ad.title,
      description: ad.description ?? '',
      image: ad.image,
      url: ad.url,
      isActive: ad.isActive,
      position: String(ad.position),
    });
    setEditingAdId(ad.id);
    setError('');
    setNotice('');
    setAdMode('editor');
  }

  function updateAd<K extends keyof AdForm>(key: K, value: AdForm[K]) {
    setAdForm((current) => ({ ...current, [key]: value }));
  }

  async function saveAd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingAd(true);
    setError('');
    try {
      const payload = {
        title: adForm.title,
        description: adForm.description.trim() || null,
        image: adForm.image.trim(),
        url: adForm.url.trim(),
        isActive: adForm.isActive,
        position: Number(adForm.position) || 0,
      };
      const path = editingAdId ? `/api/admin/ads/${editingAdId}.json` : '/api/admin/ads.json';
      await api(path, { method: editingAdId ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      setAdMode('list');
      setNotice(editingAdId ? 'Iklan diperbarui.' : 'Iklan baru dibuat.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan iklan.');
    } finally {
      setSavingAd(false);
    }
  }

  async function toggleAdActive(ad: AdminAd) {
    setBusyId(ad.id);
    setError('');
    try {
      await api(`/api/admin/ads/${ad.id}.json`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: ad.title,
          description: ad.description,
          image: ad.image,
          url: ad.url,
          isActive: !ad.isActive,
          position: ad.position,
        }),
      });
      await loadAll();
      setNotice(ad.isActive ? 'Iklan dinonaktifkan.' : 'Iklan diaktifkan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status iklan.');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteAd(ad: AdminAd) {
    if (!window.confirm(`Hapus iklan "${ad.title}"?`)) return;
    setBusyId(ad.id);
    setError('');
    try {
      await api(`/api/admin/ads/${ad.id}.json`, { method: 'DELETE' });
      await loadAll();
      setNotice('Iklan dihapus.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus iklan.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    try {
      await api('/api/admin/logout.json', { method: 'POST' });
    } finally {
      window.location.reload();
    }
  }

  const wordCount = countWords(articleForm.content);

  const Pagination = () => {
    if (currentItemsCount <= PAGE_SIZE) return null;
    const from = pageStart + 1;
    const to = Math.min(pageStart + PAGE_SIZE, currentItemsCount);
    return (
      <div className="cms-pagination">
        <span className="cms-pagination-info">Menampilkan {from}–{to} dari {currentItemsCount}</span>
        <div className="cms-pagination-actions">
          <button type="button" className="cms-page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1}>Sebelumnya</button>
          <span className="cms-page-indicator">Halaman {safePage} / {totalPages}</span>
          <button type="button" className="cms-page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}>Berikutnya</button>
        </div>
      </div>
    );
  };

  const pageTitle =
    tab === 'articles' ? 'Artikel'
    : tab === 'categories' ? 'Kategori'
    : tab === 'menu' ? 'Menu'
    : 'Iklan';

  const goTab = (next: 'articles' | 'categories' | 'menu' | 'ads') => {
    setTab(next);
    setArticleMode('list');
    setCategoryMode('list');
    setMenuMode('list');
    setAdMode('list');
    setError('');
    setNotice('');
    setSidebarOpen(false);
  };

  return (
    <div className="cms-shell">
      <aside className={sidebarOpen ? 'cms-sidebar is-open' : 'cms-sidebar'}>
        <div className="cms-sidebar-brand">
          <a className="cms-brand" href="/">
            <span className="cms-brand-mark">r.</span>
            <span>ruang<span className="cms-brand-light">cerita</span></span>
          </a>
          <span className="cms-brand-sub">Content Management</span>
        </div>

        <nav className="cms-nav" aria-label="Navigasi admin">
          <p className="cms-nav-label">Workspace</p>
          <button type="button" className={tab === 'articles' ? 'cms-nav-active' : ''} onClick={() => goTab('articles')}>
            <span className="cms-nav-icon" aria-hidden="true">▤</span>
            <span>Artikel</span>
          </button>
          <button type="button" className={tab === 'categories' ? 'cms-nav-active' : ''} onClick={() => goTab('categories')}>
            <span className="cms-nav-icon" aria-hidden="true">◫</span>
            <span>Kategori</span>
          </button>
          <button type="button" className={tab === 'menu' ? 'cms-nav-active' : ''} onClick={() => goTab('menu')}>
            <span className="cms-nav-icon" aria-hidden="true">≡</span>
            <span>Menu</span>
          </button>
          <button type="button" className={tab === 'ads' ? 'cms-nav-active' : ''} onClick={() => goTab('ads')}>
            <span className="cms-nav-icon" aria-hidden="true">◈</span>
            <span>Iklan</span>
          </button>

          </nav>

        <div className="cms-sidebar-foot">
          <div className="cms-admin-card">
            <span className="cms-admin-avatar">A</span>
            <div className="cms-admin-meta">
              <strong>Administrator</strong>
              <span>Panel pengelolaan</span>
            </div>
          </div>
          <button type="button" className="cms-logout" onClick={handleLogout}>Keluar</button>
        </div>
      </aside>

      {sidebarOpen && <button type="button" className="cms-scrim" aria-label="Tutup menu" onClick={() => setSidebarOpen(false)} />}

      <div className="cms-workspace">
        <header className="cms-topbar">
          <div className="cms-topbar-left">
            <button type="button" className="cms-menu-toggle" aria-label="Buka menu" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((v) => !v)}>
              <span />
              <span />
            </button>
            <div>
              <p className="cms-topbar-kicker">Ruang Cerita CMS</p>
              <h2 className="cms-topbar-title">{pageTitle}</h2>
            </div>
          </div>
          <div className="cms-topbar-right">
            <a href="/" target="_blank" rel="noreferrer" className="cms-topbar-link">Lihat situs ↗</a>
            <div className="cms-topbar-admin">
              <span className="cms-topbar-dot" aria-hidden="true" />
              <span>Admin</span>
            </div>
          </div>
        </header>

      <main className="cms-main">
        {error && <div className="cms-error-banner" role="alert">{error}</div>}
        {notice && (
          <div className="cms-notice" role="status">
            {notice}
            <button type="button" onClick={() => setNotice('')} aria-label="Tutup notifikasi">×</button>
          </div>
        )}

        {tab === 'articles' ? (
          articleMode === 'list' ? (
            <>
              <header className="cms-page-head">
                <div>
                  <span className="cms-eyebrow">DASHBOARD</span>
                  <h1>Artikel</h1>
                  <p className="cms-muted">{articles.length} artikel · {categories.length} kategori</p>
                </div>
                <button type="button" className="cms-primary" onClick={startCreateArticle}>+ Tulis artikel</button>
              </header>

              <div className="cms-toolbar">
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari judul, kategori, tag…"
                  aria-label="Cari artikel"
                />
              </div>

              {loading ? (
                <p className="cms-empty">Memuat artikel…</p>
              ) : filteredArticles.length === 0 ? (
                <div className="cms-empty-card">
                  <span>✳</span>
                  <h2>{articles.length === 0 ? 'Belum ada artikel.' : 'Tidak ada artikel yang cocok.'}</h2>
                  <p>{articles.length === 0 ? 'Mulai dengan menulis cerita pertamamu.' : 'Coba kata kunci lain.'}</p>
                  {articles.length === 0 && <button type="button" className="cms-primary" onClick={startCreateArticle}>Tulis artikel pertama</button>}
                </div>
              ) : (
                <ul className="cms-post-list">
                  {pagedArticles.map((article) => (
                    <li key={article.id} className="cms-post-row">
                      <div className="cms-post-thumb">
                        <img src={coverImageUrl(article.imageSeo || DEFAULT_IMAGE, 200)} alt="" loading="lazy" />
                      </div>
                      <div className="cms-post-body">
                        <div className="cms-post-top">
                          <span className="cms-pill is-live">{article.categoryName}</span>
                          {article.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="cms-tag">#{tag}</span>
                          ))}
                        </div>
                        <h2>{article.title}</h2>
                        <p>{article.descSeo}</p>
                        <span className="cms-post-meta">{article.author} · dibuat {formatDate(article.createdAt)}</span>
                      </div>
                      <div className="cms-post-actions">
                        <button type="button" onClick={() => startEditArticle(article)}>Edit</button>
                        <a href={`/artikel/${article.slug}`} target="_blank" rel="noreferrer">Lihat</a>
                        <button
                          type="button"
                          className="cms-danger"
                          onClick={() => deleteArticle(article)}
                          disabled={busyId === article.id}
                        >
                          Hapus
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {!loading && filteredArticles.length > 0 && <Pagination />}
            </>
          ) : (
            <>
              <header className="cms-page-head cms-editor-head">
                <div>
                  <button type="button" className="cms-back-inline" onClick={() => { setArticleMode('list'); setError(''); }}>← Semua artikel</button>
                  <h1>{editingArticleId ? 'Edit artikel' : 'Artikel baru'}</h1>
                </div>
                {editingArticleId && articleForm.slug && (
                  <a className="cms-ghost" href={`/artikel/${articleForm.slug}`} target="_blank" rel="noreferrer">Lihat di situs ↗</a>
                )}
              </header>

              {categories.length === 0 && (
                <div className="cms-notice" style={{ marginBottom: 18 }}>
                  Buat kategori terlebih dahulu sebelum menulis artikel.
                  <button type="button" onClick={() => { setTab('categories'); startCreateCategory(); }} style={{ position: 'static', textDecoration: 'underline', marginLeft: 8 }}>Buat kategori</button>
                </div>
              )}

              <form className="cms-form" onSubmit={saveArticle}>
                <div className="cms-field cms-span-2">
                  <label htmlFor="a-title">Judul</label>
                  <input id="a-title" value={articleForm.title} onChange={(event) => updateArticle('title', event.target.value)} maxLength={180} required />
                </div>

                <div className="cms-field cms-span-2">
                  <label htmlFor="a-slug">Slug URL</label>
                  <div className="cms-slug-wrap">
                    <span>/artikel/</span>
                    <input
                      id="a-slug"
                      value={articleForm.slug}
                      onChange={(event) => { setArticleSlugTouched(true); updateArticle('slug', slugify(event.target.value)); }}
                      maxLength={190}
                      required
                    />
                  </div>
                </div>

                <div className="cms-field">
                  <label htmlFor="a-category">Kategori</label>
                  <select id="a-category" value={articleForm.categoryUuid} onChange={(event) => updateArticle('categoryUuid', event.target.value)} required>
                    <option value="" disabled>Pilih kategori</option>
                    {categories.map((category) => (
                      <option key={category.uuid} value={category.uuid}>{category.name}</option>
                    ))}
                  </select>
                </div>

                <div className="cms-field">
                  <label htmlFor="a-tags">Tags</label>
                  <input
                    id="a-tags"
                    value={articleForm.tagsText}
                    onChange={(event) => updateArticle('tagsText', event.target.value)}
                    placeholder="cerita, pagi, kopi"
                  />
                  <span className="cms-hint">Pisahkan dengan koma, maksimal 12 tag.</span>
                </div>

                <div className="cms-field cms-span-2">
                  <label htmlFor="a-content">Isi artikel</label>
                  <RichTextEditor
                    id="a-content"
                    value={articleForm.content}
                    onChange={(html) => updateArticle('content', html)}
                    placeholder="Tulis cerita di sini…"
                  />
                  <span className="cms-hint">{wordCount} kata · gunakan toolbar untuk format teks.</span>
                </div>

                <div className="cms-field cms-span-2">
                  <label htmlFor="a-image">Gambar (image SEO)</label>
                  <div className="cms-cover-row">
                    <div className="cms-cover-preview">
                      <img src={coverImageUrl(articleForm.imageSeo || DEFAULT_IMAGE, 400)} alt="Pratinjau sampul" />
                    </div>
                    <div className="cms-cover-input">
                      <input id="a-image" value={articleForm.imageSeo} onChange={(event) => updateArticle('imageSeo', event.target.value)} maxLength={500} placeholder={DEFAULT_IMAGE} />
                      <span className="cms-hint">ID foto Unsplash atau URL https://images.unsplash.com/…</span>
                    </div>
                  </div>
                </div>

                <div className="cms-field cms-span-2">
                  <label htmlFor="a-title-seo">Judul SEO</label>
                  <input
                    id="a-title-seo"
                    value={articleForm.titleSeo}
                    onChange={(event) => updateArticle('titleSeo', event.target.value)}
                    maxLength={180}
                    placeholder="Kosongkan untuk memakai judul artikel"
                  />
                </div>

                <div className="cms-field cms-span-2">
                  <label htmlFor="a-desc-seo">Deskripsi SEO</label>
                  <textarea
                    id="a-desc-seo"
                    value={articleForm.descSeo}
                    onChange={(event) => updateArticle('descSeo', event.target.value)}
                    maxLength={300}
                    rows={3}
                    placeholder="Kosongkan untuk mengambil dari isi artikel"
                  />
                  <div className="cms-seo-actions">
                    <span className="cms-hint">{articleForm.descSeo.length}/300 karakter</span>
                    <button type="button" className="cms-ghost" onClick={() => updateArticle('descSeo', firstSentences(articleForm.content))}>
                      Ambil dari isi
                    </button>
                  </div>
                </div>

                <div className="cms-publish-row cms-span-2">
                  <span className="cms-hint">Artikel langsung tampil di situs setelah disimpan.</span>
                  <div className="cms-form-actions">
                    <button type="button" className="cms-ghost" onClick={() => { setArticleMode('list'); setError(''); }}>Batal</button>
                    <button type="submit" className="cms-primary" disabled={savingArticle || categories.length === 0}>
                      {savingArticle ? 'Menyimpan…' : editingArticleId ? 'Simpan perubahan' : 'Simpan artikel'}
                    </button>
                  </div>
                </div>
              </form>
            </>
          )
        ) : tab === 'categories' ? (
          categoryMode === 'list' ? (
          <>
            <header className="cms-page-head">
              <div>
                <span className="cms-eyebrow">DASHBOARD</span>
                <h1>Kategori</h1>
                <p className="cms-muted">{categories.length} kategori terdaftar</p>
              </div>
              <button type="button" className="cms-primary" onClick={startCreateCategory}>+ Kategori baru</button>
            </header>

            {loading ? (
              <p className="cms-empty">Memuat kategori…</p>
            ) : categories.length === 0 ? (
              <div className="cms-empty-card">
                <span>◫</span>
                <h2>Belum ada kategori.</h2>
                <p>Setiap artikel harus punya kategori.</p>
                <button type="button" className="cms-primary" onClick={startCreateCategory}>Buat kategori pertama</button>
              </div>
            ) : (
              <ul className="cms-post-list">
                {pagedCategories.map((category) => (
                  <li key={category.id} className="cms-cat-row">
                    <div className="cms-post-body">
                      <div className="cms-post-top">
                        <span className={`cms-pill${category.showOnHome ? ' is-live' : ''}`}>
                          {category.showOnHome ? 'Tampil di beranda' : 'Disembunyikan dari beranda'}
                        </span>
                        <span className="cms-tag">urutan {category.homeOrder}</span>
                      </div>
                      <h2>{category.name}</h2>
                      <span className="cms-post-meta">/kategori/{category.slug} · {category.articleCount} artikel · {formatDate(category.updatedAt)}</span>
                      {category.desc && <p>{category.desc}</p>}
                    </div>
                    <div className="cms-post-actions">
                      <button
                        type="button"
                        onClick={() => toggleCategoryHome(category)}
                        disabled={busyId === category.id}
                      >
                        {category.showOnHome ? 'Sembunyikan' : 'Tampilkan'}
                      </button>
                      <button type="button" onClick={() => startEditCategory(category)}>Edit</button>
                      <button
                        type="button"
                        className="cms-danger"
                        onClick={() => deleteCategory(category)}
                        disabled={busyId === category.id || category.articleCount > 0}
                        title={category.articleCount > 0 ? 'Kategori masih dipakai artikel' : 'Hapus kategori'}
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {!loading && categories.length > 0 && <Pagination />}
          </>
        ) : (
          <>
            <header className="cms-page-head cms-editor-head">
              <div>
                <button type="button" className="cms-back-inline" onClick={() => { setCategoryMode('list'); setError(''); }}>← Semua kategori</button>
                <h1>{editingCategoryId ? 'Edit kategori' : 'Kategori baru'}</h1>
              </div>
            </header>

            <form className="cms-form" onSubmit={saveCategory}>
              <div className="cms-field">
                <label htmlFor="c-name">Nama kategori</label>
                <input id="c-name" value={categoryForm.name} onChange={(event) => updateCategory('name', event.target.value)} maxLength={80} required />
              </div>

              <div className="cms-field">
                <label htmlFor="c-slug">Slug</label>
                <input
                  id="c-slug"
                  value={categoryForm.slug}
                  onChange={(event) => { setCategorySlugTouched(true); updateCategory('slug', slugify(event.target.value)); }}
                  maxLength={100}
                  required
                />
              </div>

              <div className="cms-field cms-span-2">
                <label htmlFor="c-desc">Deskripsi</label>
                <textarea id="c-desc" value={categoryForm.desc} onChange={(event) => updateCategory('desc', event.target.value)} rows={3} maxLength={1000} />
              </div>

              <div className="cms-field cms-span-2">
                <label htmlFor="c-title-seo">Judul SEO</label>
                <input id="c-title-seo" value={categoryForm.titleSeo} onChange={(event) => updateCategory('titleSeo', event.target.value)} maxLength={160} />
              </div>

              <div className="cms-field cms-span-2">
                <label htmlFor="c-desc-seo">Deskripsi SEO</label>
                <textarea id="c-desc-seo" value={categoryForm.descSeo} onChange={(event) => updateCategory('descSeo', event.target.value)} rows={3} maxLength={300} />
              </div>

              <div className="cms-field">
                <label htmlFor="c-home-order">Urutan di beranda</label>
                <input
                  id="c-home-order"
                  type="number"
                  min={0}
                  max={999}
                  value={categoryForm.homeOrder}
                  onChange={(event) => updateCategory('homeOrder', event.target.value)}
                />
                <span className="cms-hint">Angka kecil tampil lebih dulu.</span>
              </div>

              <label className="cms-check">
                <input
                  type="checkbox"
                  checked={categoryForm.showOnHome}
                  onChange={(event) => updateCategory('showOnHome', event.target.checked)}
                />
                <span>Tampilkan blok kategori ini di halaman depan.</span>
              </label>

              <div className="cms-publish-row cms-span-2">
                <span className="cms-hint">Kategori yang dipakai artikel tidak bisa dihapus.</span>
                <div className="cms-form-actions">
                  <button type="button" className="cms-ghost" onClick={() => { setCategoryMode('list'); setError(''); }}>Batal</button>
                  <button type="submit" className="cms-primary" disabled={savingCategory}>
                    {savingCategory ? 'Menyimpan…' : editingCategoryId ? 'Simpan perubahan' : 'Simpan kategori'}
                  </button>
                </div>
              </div>
            </form>
          </>
          )
        ) : tab === 'menu' ? (
          menuMode === 'list' ? (
          <>
            <header className="cms-page-head">
              <div>
                <span className="cms-eyebrow">DASHBOARD</span>
                <h1>Menu</h1>
                <p className="cms-muted">{menuItems.length} item · {menuTree.length} menu utama</p>
              </div>
              <button type="button" className="cms-primary" onClick={() => startCreateMenu()}>+ Menu baru</button>
            </header>

            {loading ? (
              <p className="cms-empty">Memuat menu…</p>
            ) : menuTree.length === 0 ? (
              <div className="cms-empty-card">
                <span>☰</span>
                <h2>Belum ada menu.</h2>
                <p>Tambahkan kategori atau tautan untuk navigasi situs.</p>
                <button type="button" className="cms-primary" onClick={() => startCreateMenu()}>Buat menu pertama</button>
              </div>
            ) : (
              <>
              <ul className="cms-menu-tree">
                {pagedMenuTree.map((root) => (
                  <li key={root.id} className="cms-menu-block">
                    <div className="cms-menu-row">
                      <div className="cms-post-body">
                        <div className="cms-post-top">
                          <span className={`cms-pill${root.isActive ? ' is-live' : ''}`}>{root.isActive ? 'Aktif' : 'Nonaktif'}</span>
                          <span className="cms-menu-type">{menuTypeLabel(root)}</span>
                        </div>
                        <h2>{root.label}</h2>
                        <span className="cms-post-meta">urutan {root.position} · {root.children.length} submenu</span>
                      </div>
                      <div className="cms-post-actions">
                        <button type="button" onClick={() => startEditMenu(root)}>Edit</button>
                        {root.type === 'Group' && (
                          <button type="button" onClick={() => startCreateMenu(root.uuid)}>+ Submenu</button>
                        )}
                        <button
                          type="button"
                          className="cms-danger"
                          onClick={() => deleteMenu(root)}
                          disabled={busyId === root.id}
                        >
                          Hapus
                        </button>
                      </div>
                    </div>

                    {root.children.length > 0 && (
                      <ul className="cms-menu-children">
                        {root.children.map((child) => (
                          <li key={child.id} className="cms-menu-row is-child">
                            <div className="cms-post-body">
                              <h2>{child.label}</h2>
                              <span className="cms-post-meta">
                                {menuTypeLabel(child)} · urutan {child.position}
                                {child.isActive ? '' : ' · nonaktif'}
                              </span>
                            </div>
                            <div className="cms-post-actions">
                              <button type="button" onClick={() => startEditMenu(child)}>Edit</button>
                              <button
                                type="button"
                                className="cms-danger"
                                onClick={() => deleteMenu(child)}
                                disabled={busyId === child.id}
                              >
                                Hapus
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
              {!loading && menuTree.length > 0 && <Pagination />}
              </>
            )}
          </>
        ) : (
          <>
            <header className="cms-page-head cms-editor-head">
              <div>
                <button type="button" className="cms-back-inline" onClick={() => { setMenuMode('list'); setError(''); }}>← Semua menu</button>
                <h1>{editingMenuId ? 'Edit menu' : 'Menu baru'}</h1>
              </div>
              <a className="cms-ghost" href="/" target="_blank" rel="noreferrer">Lihat navigasi ↗</a>
            </header>

            <form className="cms-form" onSubmit={saveMenu}>
              <div className="cms-field">
                <label htmlFor="m-label">Label</label>
                <input
                  id="m-label"
                  value={menuForm.label}
                  onChange={(event) => updateMenu('label', event.target.value)}
                  maxLength={80}
                  placeholder="Misal: Gaya Hidup"
                  required
                />
              </div>

              <div className="cms-field">
                <label htmlFor="m-type">Tipe menu</label>
                <select
                  id="m-type"
                  value={menuForm.type}
                  onChange={(event) => updateMenu('type', event.target.value as MenuForm['type'])}
                >
                  <option value="Link">Tautan</option>
                  <option value="Category">Kategori</option>
                  {!menuForm.parentUuid && <option value="Group">Grup (dropdown / mega menu)</option>}
                </select>
              </div>

              {menuForm.type === 'Category' && (
                <div className="cms-field cms-span-2">
                  <label htmlFor="m-category">Kategori</label>
                  <select
                    id="m-category"
                    value={menuForm.categoryUuid}
                    onChange={(event) => updateMenu('categoryUuid', event.target.value)}
                    required
                  >
                    <option value="" disabled>Pilih kategori</option>
                    {categories.map((category) => (
                      <option key={category.uuid} value={category.uuid}>{category.name}</option>
                    ))}
                  </select>
                  <span className="cms-hint">Menu ini otomatis mengarah ke /kategori/&lt;slug&gt;.</span>
                </div>
              )}

              {menuForm.type === 'Link' && (
                <div className="cms-field cms-span-2">
                  <label htmlFor="m-url">URL</label>
                  <input
                    id="m-url"
                    value={menuForm.url}
                    onChange={(event) => updateMenu('url', event.target.value)}
                    maxLength={500}
                    placeholder="/#cerita, #tentang, https://…, mailto:…"
                    required
                  />
                  <span className="cms-hint">Boleh path internal (/…), anchor (#…), https://, atau mailto:.</span>
                </div>
              )}

              {menuForm.type === 'Group' && (
                <div className="cms-field cms-span-2">
                  <span className="cms-hint">
                    Grup tidak punya tautan sendiri. Simpan grup, lalu tambahkan submenu dari daftar menu.
                  </span>
                </div>
              )}

              <div className="cms-field">
                <label htmlFor="m-parent">Penempatan</label>
                <select
                  id="m-parent"
                  value={menuForm.parentUuid}
                  onChange={(event) => updateMenu('parentUuid', event.target.value)}
                >
                  <option value="">Menu utama</option>
                  {groupOptions.map((group) => (
                    <option key={group.uuid} value={group.uuid}>Submenu dari: {group.label}</option>
                  ))}
                </select>
              </div>

              <div className="cms-field">
                <label htmlFor="m-position">Urutan</label>
                <input
                  id="m-position"
                  type="number"
                  min={0}
                  max={999}
                  value={menuForm.position}
                  onChange={(event) => updateMenu('position', event.target.value)}
                />
                <span className="cms-hint">Angka kecil tampil lebih dulu.</span>
              </div>

              {menuForm.type === 'Group' && !menuForm.parentUuid && (
                <label className="cms-check cms-span-2">
                  <input
                    type="checkbox"
                    checked={menuForm.isMega}
                    onChange={(event) => updateMenu('isMega', event.target.checked)}
                  />
                  <span>Mega menu — tampilkan submenu sebagai grid dengan deskripsi kategori.</span>
                </label>
              )}

              <label className="cms-check cms-span-2">
                <input
                  type="checkbox"
                  checked={menuForm.isActive}
                  onChange={(event) => updateMenu('isActive', event.target.checked)}
                />
                <span>Tampilkan menu ini di navigasi situs.</span>
              </label>

              <div className="cms-publish-row cms-span-2">
                <span className="cms-hint">Perubahan langsung tampil di navigasi situs.</span>
                <div className="cms-form-actions">
                  <button type="button" className="cms-ghost" onClick={() => { setMenuMode('list'); setError(''); }}>Batal</button>
                  <button type="submit" className="cms-primary" disabled={savingMenu}>
                    {savingMenu ? 'Menyimpan…' : editingMenuId ? 'Simpan perubahan' : 'Simpan menu'}
                  </button>
                </div>
              </div>
            </form>
          </>
          )
        ) : adMode === 'list' ? (
          <>
            <header className="cms-page-head">
              <div>
                <span className="cms-eyebrow">DASHBOARD</span>
                <h1>Iklan sidebar</h1>
                <p className="cms-muted">{ads.length} iklan · tampil di sidebar halaman artikel</p>
              </div>
              <button type="button" className="cms-primary" onClick={startCreateAd}>+ Iklan baru</button>
            </header>

            {loading ? (
              <p className="cms-empty">Memuat iklan…</p>
            ) : ads.length === 0 ? (
              <div className="cms-empty-card">
                <span>◆</span>
                <h2>Belum ada iklan.</h2>
                <p>Tambahkan banner untuk sidebar artikel.</p>
                <button type="button" className="cms-primary" onClick={startCreateAd}>Buat iklan pertama</button>
              </div>
            ) : (
              <>
              <ul className="cms-post-list">
                {pagedAds.map((ad) => (
                  <li key={ad.id} className="cms-post-row">
                    <div className="cms-post-thumb">
                      {ad.image ? (
                        <img src={ad.image} alt="" loading="lazy" />
                      ) : (
                        <span className="cms-ad-placeholder">◆</span>
                      )}
                    </div>
                    <div className="cms-post-body">
                      <div className="cms-post-top">
                        <span className={`cms-pill${ad.isActive ? ' is-live' : ''}`}>
                          {ad.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                        <span className="cms-tag">urutan {ad.position}</span>
                      </div>
                      <h2>{ad.title}</h2>
                      {ad.description && <p>{ad.description}</p>}
                      <span className="cms-post-meta">{ad.url} · diperbarui {formatDate(ad.updatedAt)}</span>
                    </div>
                    <div className="cms-post-actions">
                      <button
                        type="button"
                        onClick={() => toggleAdActive(ad)}
                        disabled={busyId === ad.id}
                      >
                        {ad.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button type="button" onClick={() => startEditAd(ad)}>Edit</button>
                      <button
                        type="button"
                        className="cms-danger"
                        onClick={() => deleteAd(ad)}
                        disabled={busyId === ad.id}
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              {!loading && ads.length > 0 && <Pagination />}
              </>
            )}
          </>
        ) : (
          <>
            <header className="cms-page-head cms-editor-head">
              <div>
                <button type="button" className="cms-back-inline" onClick={() => { setAdMode('list'); setError(''); }}>← Semua iklan</button>
                <h1>{editingAdId ? 'Edit iklan' : 'Iklan baru'}</h1>
              </div>
              <a className="cms-ghost" href="/artikel/merawat-ritme-di-tengah-kesibukan" target="_blank" rel="noreferrer">Lihat sidebar ↗</a>
            </header>

            <form className="cms-form" onSubmit={saveAd}>
              <div className="cms-field cms-span-2">
                <label htmlFor="ad-title">Judul iklan</label>
                <input
                  id="ad-title"
                  value={adForm.title}
                  onChange={(event) => updateAd('title', event.target.value)}
                  maxLength={120}
                  placeholder="Misal: Kelas Menulis Naratif"
                  required
                />
              </div>

              <div className="cms-field cms-span-2">
                <label htmlFor="ad-url">URL tujuan</label>
                <input
                  id="ad-url"
                  value={adForm.url}
                  onChange={(event) => updateAd('url', event.target.value)}
                  maxLength={500}
                  placeholder="https://…, /…, #…, mailto:…"
                  required
                />
                <span className="cms-hint">Boleh URL eksternal (https://) atau tautan internal.</span>
              </div>

              <div className="cms-field cms-span-2">
                <label htmlFor="ad-image">Gambar banner (opsional)</label>
                <div className="cms-cover-row">
                  <div className="cms-cover-preview is-ad">
                    {adForm.image ? (
                      <img src={adForm.image} alt="Pratinjau iklan" />
                    ) : (
                      <span className="cms-ad-placeholder">◆</span>
                    )}
                  </div>
                  <div className="cms-cover-input">
                    <input
                      id="ad-image"
                      value={adForm.image}
                      onChange={(event) => updateAd('image', event.target.value)}
                      maxLength={500}
                      placeholder="https://images.unsplash.com/…"
                    />
                    <span className="cms-hint">URL https://. Kosongkan untuk banner teks saja.</span>
                  </div>
                </div>
              </div>

              <div className="cms-field cms-span-2">
                <label htmlFor="ad-desc">Deskripsi singkat</label>
                <textarea
                  id="ad-desc"
                  value={adForm.description}
                  onChange={(event) => updateAd('description', event.target.value)}
                  rows={3}
                  maxLength={300}
                  placeholder="Satu-dua kalimat pendukung."
                />
              </div>

              <div className="cms-field">
                <label htmlFor="ad-position">Urutan</label>
                <input
                  id="ad-position"
                  type="number"
                  min={0}
                  max={999}
                  value={adForm.position}
                  onChange={(event) => updateAd('position', event.target.value)}
                />
                <span className="cms-hint">Angka kecil tampil lebih dulu.</span>
              </div>

              <label className="cms-check cms-span-2">
                <input
                  type="checkbox"
                  checked={adForm.isActive}
                  onChange={(event) => updateAd('isActive', event.target.checked)}
                />
                <span>Tampilkan iklan ini di sidebar artikel.</span>
              </label>

              <div className="cms-publish-row cms-span-2">
                <span className="cms-hint">Maksimal 4 iklan aktif ditampilkan di sidebar.</span>
                <div className="cms-form-actions">
                  <button type="button" className="cms-ghost" onClick={() => { setAdMode('list'); setError(''); }}>Batal</button>
                  <button type="submit" className="cms-primary" disabled={savingAd}>
                    {savingAd ? 'Menyimpan…' : editingAdId ? 'Simpan perubahan' : 'Simpan iklan'}
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
        </main>

        <footer className="cms-footer">
          <span>© {new Date().getFullYear()} Ruang Cerita</span>
          <span className="cms-footer-sep" aria-hidden="true">•</span>
          <span>CMS Admin · Konten dikelola dengan aman</span>
        </footer>
      </div>
    </div>
  );
}
