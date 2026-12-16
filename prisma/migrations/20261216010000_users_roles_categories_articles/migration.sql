CREATE TYPE "RoleType" AS ENUM ('Admin', 'Member');

CREATE TABLE "users" (
  "id" SERIAL NOT NULL,
  "uuid" TEXT NOT NULL,
  "full_name" VARCHAR(120) NOT NULL,
  "email" VARCHAR(160) NOT NULL,
  "password" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_uuid_key" ON "users"("uuid");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

CREATE TABLE "roles" (
  "id" SERIAL NOT NULL,
  "role" "RoleType" NOT NULL DEFAULT 'Member',
  "user_uuid" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "roles_user_uuid_role_key" ON "roles"("user_uuid", "role");
CREATE INDEX "roles_role_idx" ON "roles"("role");

CREATE TABLE "categories" (
  "id" SERIAL NOT NULL,
  "uuid" TEXT NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "slug" VARCHAR(100) NOT NULL,
  "desc" TEXT,
  "title_seo" VARCHAR(160) NOT NULL,
  "desc_seo" VARCHAR(300) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "categories_uuid_key" ON "categories"("uuid");
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

CREATE TABLE "articles" (
  "id" SERIAL NOT NULL,
  "user_uuid" TEXT NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "category_uuid" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "image_seo" VARCHAR(500) NOT NULL DEFAULT '',
  "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "slug" VARCHAR(190) NOT NULL,
  "title_seo" VARCHAR(180) NOT NULL,
  "desc_seo" VARCHAR(300) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "articles_slug_key" ON "articles"("slug");
CREATE INDEX "articles_category_uuid_idx" ON "articles"("category_uuid");
CREATE INDEX "articles_user_uuid_idx" ON "articles"("user_uuid");
CREATE INDEX "articles_created_at_idx" ON "articles"("created_at" DESC);

ALTER TABLE "roles" ADD CONSTRAINT "roles_user_uuid_fkey"
  FOREIGN KEY ("user_uuid") REFERENCES "users"("uuid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "articles" ADD CONSTRAINT "articles_user_uuid_fkey"
  FOREIGN KEY ("user_uuid") REFERENCES "users"("uuid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "articles" ADD CONSTRAINT "articles_category_uuid_fkey"
  FOREIGN KEY ("category_uuid") REFERENCES "categories"("uuid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Skema Post lama digantikan oleh categories + articles.
DROP TABLE IF EXISTS "Post";
