-- AlterTable
ALTER TABLE "slab_listings" ADD COLUMN     "product" TEXT;

-- Listings made with the catalog stored the sub-product in "materialName".
UPDATE "slab_listings" SET "product" = "materialName" WHERE "productCategory" IS NOT NULL;
