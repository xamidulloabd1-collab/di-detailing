-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('UZS', 'USD');

-- AlterTable: add structured pricing fields (backward compatible)
ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "currency" "Currency" NOT NULL DEFAULT 'UZS';
ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "priceLightMin" INTEGER;
ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "priceLightMax" INTEGER;
ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "priceLargeMin" INTEGER;
ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "priceLargeMax" INTEGER;
ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "contactForPrice" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: copy legacy price into light min when structured fields empty
UPDATE "Service"
SET "priceLightMin" = "price"
WHERE "price" IS NOT NULL AND "priceLightMin" IS NULL;

-- Mark services with no price as contact-for-price
UPDATE "Service"
SET "contactForPrice" = true
WHERE "price" IS NULL AND "priceLightMin" IS NULL AND "priceLargeMin" IS NULL;
