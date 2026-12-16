CREATE TABLE "Post" (
  "id" TEXT NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "slug" VARCHAR(180) NOT NULL,
  "excerpt" VARCHAR(300) NOT NULL,
  "category" VARCHAR(60) NOT NULL DEFAULT 'Cerita',
  "author" VARCHAR(100) NOT NULL DEFAULT 'Admin',
  "readTime" VARCHAR(30) NOT NULL DEFAULT '3 menit baca',
  "cover" VARCHAR(500) NOT NULL DEFAULT 'photo-1470252649378-9c29740c9fa8',
  "accent" VARCHAR(20) NOT NULL DEFAULT 'sage',
  "content" TEXT NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Post_slug_key" ON "Post"("slug");
CREATE INDEX "Post_published_publishedAt_idx" ON "Post"("published", "publishedAt" DESC);
CREATE INDEX "Post_updatedAt_idx" ON "Post"("updatedAt" DESC);
