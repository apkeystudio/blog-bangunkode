# Ruang Cerita

Blog berbahasa Indonesia dengan **Astro** (frontend + API), **React** (pencarian & CMS), **Prisma 7 + PostgreSQL**, dan deploy ke **Vercel**.

## Fitur

- **Beranda bergaya portal berita**: slider artikel (autoplay, tombol, swipe), blok **Rekomendasi** pilihan editor, **New Post** (artikel terbaru), dan blok **Post By Category** yang menampilkan nama kategori.
- Setiap kategori bisa **diaktifkan/dinonaktifkan dari beranda** lewat CMS, lengkap dengan urutan tampil.
- Halaman kategori `/kategori/<slug>` dengan meta SEO dari tabel kategori.
- Pencarian artikel di `/cari` (judul, kategori, tag, penulis) dengan kotak cari di topbar.
- Navigasi situs dirender dari tabel `menu_data` — mendukung tautan, menu kategori, dropdown, dan mega menu.
- Halaman artikel dengan meta title/description SEO, **artikel serupa** (kategori sama), **rekomendasi bacaan lain**, dan **sidebar iklan** yang dikelola dari CMS.
- **CMS admin** di `/admin`: login email + password, kelola artikel, kategori, menu, dan iklan sidebar.
- API publik `GET /api/posts.json`.
- API admin terproteksi sesi (cookie HttpOnly, HMAC, SameSite=Strict) + cek Origin.
- Password user di-hash dengan scrypt; akses CMS hanya untuk role `Admin`.

## Skema database

Enam tabel utama (lihat `prisma/schema.prisma`):

**users**
| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | serial | primary key |
| uuid | uuid | unik, dipakai relasi |
| full_name | varchar(120) | |
| email | varchar(160) | unik |
| password | text | hash scrypt |
| created_at / updated_at | timestamptz | |

**roles**
| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | serial | primary key |
| role | enum `RoleType` | `Admin` / `Member` |
| user_uuid | uuid | FK → users.uuid |
| created_at / updated_at | timestamptz | |

Satu user boleh punya beberapa role (`@@unique([user_uuid, role])`).

**categories**
| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | serial | primary key |
| uuid | uuid | unik, dipakai relasi |
| name | varchar(80) | |
| slug | varchar(100) | unik |
| desc | text | opsional |
| title_seo | varchar(160) | |
| desc_seo | varchar(300) | |
| show_on_home | boolean | tampilkan blok kategori di beranda (default true) |
| home_order | integer | urutan blok kategori di beranda (kecil lebih dulu) |
| created_at / updated_at | timestamptz | |

**articles**
| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | serial | primary key |
| user_uuid | uuid | FK → users.uuid |
| title | varchar(180) | |
| category_uuid | uuid | FK → categories.uuid |
| content | text | paragraf dipisah baris kosong |
| image_seo | varchar(500) | ID Unsplash atau URL images.unsplash.com |
| tags | text[] | array tag |
| slug | varchar(190) | unik |
| title_seo | varchar(180) | |
| desc_seo | varchar(300) | dipakai juga sebagai ringkasan |
| created_at / updated_at | timestamptz | |

Relasi: `roles.user_uuid → users.uuid`, `articles.user_uuid → users.uuid`, `articles.category_uuid → categories.uuid`. Kategori yang masih dipakai artikel tidak bisa dihapus.

**menu_data**

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | serial | primary key |
| uuid | uuid | unik, dipakai relasi |
| label | varchar(80) | teks menu |
| type | enum `MenuType` | `Category` / `Link` / `Group` |
| category_uuid | uuid | FK → categories.uuid (tipe Category) |
| url | varchar(500) | tautan internal/anchor/https/mailto (tipe Link) |
| parent_uuid | uuid | FK → menu_data.uuid, untuk submenu |
| position | integer | urutan tampil (kecil lebih dulu) |
| is_mega | boolean | tampilkan submenu sebagai mega menu |
| is_active | boolean | sembunyikan menu tanpa menghapus |
| created_at / updated_at | timestamptz | |

Menu bertipe `Group` menjadi induk dropdown; jika `is_mega` aktif, submenu dirender sebagai grid dengan deskripsi kategori. Submenu hanya boleh satu level dan hanya di dalam grup. Menghapus grup ikut menghapus submenu-nya (cascade), sedangkan kategori tidak terhapus.

**sidebar_ads**

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | serial | primary key |
| uuid | uuid | unik |
| title | varchar(120) | judul iklan |
| description | varchar(300) | deskripsi singkat (opsional) |
| image | varchar(500) | URL gambar https:// (opsional) |
| url | varchar(500) | tujuan iklan (https, path internal, anchor, mailto) |
| is_active | boolean | tampilkan di sidebar artikel |
| position | integer | urutan tampil (kecil lebih dulu) |
| created_at / updated_at | timestamptz | |

Iklan aktif dirender di sidebar halaman artikel dan arsip kategori (maksimal 4). Kelola dari tab **Iklan** di CMS.

Migrasi terakhir: `20261216030000_home_categories_ads` (kolom beranda kategori + tabel `sidebar_ads`).

## Menjalankan lokal

Butuh Node.js 22.23.4 atau lebih baru.

```bash
npm install
# isi .env (lihat .env.example)
npm run db:deploy   # terapkan migrasi
npm run db:seed     # buat admin + kategori + contoh artikel
npm run dev
```

Buka `http://localhost:4321`, CMS di `http://localhost:4321/admin`.

### Variabel lingkungan

| Variabel | Keterangan |
| --- | --- |
| `DATABASE_URL` | Koneksi langsung PostgreSQL, dipakai migrasi Prisma. |
| `DATABASE_URL_POOLED` | Koneksi pool, dipakai aplikasi saat runtime. |
| `CMS_ADMIN_EMAIL` | Email akun admin awal (seed). |
| `CMS_ADMIN_NAME` | Nama tampilan admin (seed). |
| `CMS_ADMIN_PASSWORD` | Password admin awal (seed). Ganti sebelum produksi. |
| `CMS_SESSION_SECRET` | Secret acak minimal 32 karakter untuk menandatangani sesi. |

Jangan commit file `.env`. `.gitignore` sudah mengecualikannya. Mengganti `CMS_SESSION_SECRET` membatalkan semua sesi aktif.

## Perintah database

```bash
npm run db:generate   # generate Prisma Client
npm run db:deploy     # terapkan migrasi (produksi)
npm run db:migrate    # buat migrasi baru saat development
npm run db:seed       # isi admin/kategori/artikel contoh
npm run db:studio     # buka Prisma Studio
```

## Deploy ke Vercel

1. Hubungkan repository ke Vercel. Framework terdeteksi Astro; `postinstall` menjalankan `prisma generate`.
2. Tambahkan Environment Variables: `DATABASE_URL`, `DATABASE_URL_POOLED`, `CMS_ADMIN_EMAIL`, `CMS_ADMIN_NAME`, `CMS_ADMIN_PASSWORD`, `CMS_SESSION_SECRET`.
3. Terapkan migrasi sekali dengan `npm run db:deploy` memakai `DATABASE_URL` produksi (lokal atau CI). Vercel tidak menjalankan migrasi otomatis.

## Struktur penting

```
prisma/schema.prisma                    Model User, Role, Category, Article, MenuData, SidebarAd
prisma/migrations/                      Riwayat migrasi SQL
prisma/seed.ts                          Admin + kategori + artikel + menu + iklan contoh
src/lib/prisma.ts                       Prisma Client + pg pool (singleton)
src/lib/posts.ts                        Query artikel, kategori, beranda, artikel serupa, rekomendasi
src/lib/menu.ts                         Query menu_data menjadi struktur navigasi
src/lib/ads.ts                          Query iklan sidebar aktif
src/lib/cms-auth.ts                     Token sesi HMAC + cookie + Origin check
src/lib/password.ts                     Hash & verifikasi password scrypt
src/lib/admin-api.ts                    Guard admin, validasi input (termasuk iklan)
src/styles/news.css                     Gaya portal berita (beranda, artikel, arsip)
src/components/Header.astro             Header situs (server)
src/components/SiteNav.tsx              Navigasi dropdown/mega menu (React)
src/components/news/*                   Slider, kartu artikel, pilihan editor, sidebar iklan, pencarian, footer
src/pages/index.astro                   Beranda: slider, rekomendasi, new post, per kategori
src/pages/artikel/[slug].astro          Artikel + artikel serupa + rekomendasi + sidebar iklan
src/pages/kategori/[slug].astro         Arsip per kategori
src/pages/cari.astro                    Halaman pencarian artikel
src/pages/admin/index.astro             Halaman CMS (login / dashboard)
src/components/admin/*.tsx              UI CMS React
src/pages/api/posts.json.ts             API publik
src/pages/api/admin/*                   API CMS (login, logout, artikel, kategori, menu, iklan)
```
