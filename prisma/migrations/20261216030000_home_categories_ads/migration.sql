ALTER TABLE "categories"
  ADD COLUMN "show_on_home" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "home_order" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "sidebar_ads" (
  "id" SERIAL NOT NULL,
  "uuid" TEXT NOT NULL,
  "title" VARCHAR(120) NOT NULL,
  "description" VARCHAR(300),
  "image" VARCHAR(500) NOT NULL DEFAULT '',
  "url" VARCHAR(500) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "position" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "sidebar_ads_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sidebar_ads_uuid_key" ON "sidebar_ads"("uuid");
CREATE INDEX "sidebar_ads_position_idx" ON "sidebar_ads"("position");
