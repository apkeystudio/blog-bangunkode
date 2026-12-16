CREATE TYPE "MenuType" AS ENUM ('Category', 'Link', 'Group');

CREATE TABLE "menu_data" (
  "id" SERIAL NOT NULL,
  "uuid" TEXT NOT NULL,
  "label" VARCHAR(80) NOT NULL,
  "type" "MenuType" NOT NULL DEFAULT 'Group',
  "category_uuid" TEXT,
  "url" VARCHAR(500),
  "parent_uuid" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "is_mega" BOOLEAN NOT NULL DEFAULT false,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "menu_data_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "menu_data_uuid_key" ON "menu_data"("uuid");
CREATE INDEX "menu_data_parent_uuid_idx" ON "menu_data"("parent_uuid");
CREATE INDEX "menu_data_position_idx" ON "menu_data"("position");

ALTER TABLE "menu_data" ADD CONSTRAINT "menu_data_category_uuid_fkey"
  FOREIGN KEY ("category_uuid") REFERENCES "categories"("uuid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "menu_data" ADD CONSTRAINT "menu_data_parent_uuid_fkey"
  FOREIGN KEY ("parent_uuid") REFERENCES "menu_data"("uuid") ON DELETE CASCADE ON UPDATE CASCADE;
