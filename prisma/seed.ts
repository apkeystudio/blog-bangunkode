import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { posts } from '../src/data/posts';
import { hashPassword } from '../src/lib/password';

const connectionString = process.env.DATABASE_URL_POOLED || process.env.POSTGRES_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error('Atur DATABASE_URL_POOLED atau DATABASE_URL sebelum menjalankan seed.');

const adminPassword = process.env.CMS_ADMIN_PASSWORD;
if (!adminPassword) throw new Error('Atur CMS_ADMIN_PASSWORD sebelum menjalankan seed.');

const adminEmail = (process.env.CMS_ADMIN_EMAIL || 'admin@ruangcerita.id').toLowerCase();
const adminName = process.env.CMS_ADMIN_NAME || 'Admin Ruang Cerita';

const pool = new Pool({ connectionString, max: 2 });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const categoryDescriptions: Record<string, string> = {
  'Gaya Hidup': 'Cerita dan catatan tentang ritme, kebiasaan, dan keseharian yang dijalani lebih sadar.',
  Perjalanan: 'Catatan perjalanan, tempat baru, dan hal-hal kecil yang ditemui di sepanjang jalan.',
  Kreativitas: 'Ide, proses, dan kebiasaan yang membantu menjaga ruang untuk berkarya.',
  Cerita: 'Kisah pendek dari hari-hari biasa yang layak untuk dikenang.',
};

try {
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { fullName: adminName },
    create: {
      fullName: adminName,
      email: adminEmail,
      password: hashPassword(adminPassword),
    },
  });

  await prisma.role.upsert({
    where: { userUuid_role: { userUuid: admin.uuid, role: 'Admin' } },
    update: {},
    create: { userUuid: admin.uuid, role: 'Admin' },
  });

  const categoryNames = [...new Set(posts.map((post) => post.category))];
  const categories = new Map<string, { uuid: string }>();

  for (const [index, name] of categoryNames.entries()) {
    const slug = slugify(name);
    const record = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: {
        name,
        slug,
        desc: categoryDescriptions[name] ?? `Kumpulan artikel kategori ${name}.`,
        titleSeo: `${name} — Ruang Cerita`,
        descSeo: categoryDescriptions[name] ?? `Kumpulan artikel kategori ${name} di Ruang Cerita.`,
        showOnHome: true,
        homeOrder: (index + 1) * 10,
      },
    });
    categories.set(name, record);
  }

  const dates = [
    '2025-06-12',
    '2025-06-04',
    '2025-05-28',
    '2025-05-16',
    '2025-05-08',
    '2025-04-30',
    '2025-04-22',
    '2025-04-14',
    '2025-04-06',
    '2025-03-28',
  ];

  for (const [index, post] of posts.entries()) {
    const category = categories.get(post.category);
    if (!category) continue;
    await prisma.article.upsert({
      where: { slug: post.slug },
      update: {},
      create: {
        userUuid: admin.uuid,
        categoryUuid: category.uuid,
        title: post.title,
        content: post.content.join('\n\n'),
        imageSeo: `https://images.unsplash.com/${post.cover}?auto=format&fit=crop&w=1600&q=90`,
        tags: [],
        slug: post.slug,
        titleSeo: `${post.title} — Ruang Cerita`,
        descSeo: post.excerpt,
        createdAt: new Date(`${dates[index] ?? '2025-05-01'}T12:00:00.000Z`),
      },
    });
  }

  const [userCount, categoryCount, articleCount] = await Promise.all([
    prisma.user.count(),
    prisma.category.count(),
    prisma.article.count(),
  ]);

  if ((await prisma.menuData.count()) === 0) {
    await prisma.menuData.create({
      data: { label: 'Home', type: 'Link', url: '/', position: 0 },
    });
    const group = await prisma.menuData.create({
      data: { label: 'Jelajahi', type: 'Group', isMega: true, position: 10 },
    });
    let position = 10;
    for (const name of categoryNames) {
      const category = categories.get(name);
      if (!category) continue;
      await prisma.menuData.create({
        data: {
          label: name,
          type: 'Category',
          categoryUuid: category.uuid,
          parentUuid: group.uuid,
          position,
        },
      });
      position += 10;
    }
    console.log('Menu awal dibuat: Home, Jelajahi (mega menu).');
  }

  const menuCount = await prisma.menuData.count();

  if ((await prisma.sidebarAd.count()) === 0) {
    await prisma.sidebarAd.createMany({
      data: [
        {
          title: 'Kelas Menulis Naratif',
          description: 'Belajar menyusun cerita dari pengalaman sehari-hari bersama penulis Ruang Cerita.',
          image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=80',
          url: 'https://example.com/kelas-menulis',
          position: 10,
        },
        {
          title: 'Ngopi & Bercerita',
          description: 'Ruang terbuka untuk berbagi cerita setiap Sabtu pagi di kedai kecil kota.',
          image: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=900&q=80',
          url: 'https://example.com/ngopi-bercerita',
          position: 20,
        },
      ],
    });
    console.log('Contoh iklan sidebar dibuat.');
  }

  const adCount = await prisma.sidebarAd.count();
  console.log(
    `Seed selesai: ${userCount} user, ${categoryCount} kategori, ${articleCount} artikel, ${menuCount} menu, ${adCount} iklan.`,
  );
  console.log(`Admin login: ${adminEmail}`);
} finally {
  await prisma.$disconnect();
  await pool.end();
}
