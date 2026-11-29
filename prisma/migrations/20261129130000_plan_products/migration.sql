-- Products a plan opens. Empty array = every POSA360 product.
ALTER TABLE "Plan" ADD COLUMN "products" TEXT[] DEFAULT ARRAY[]::TEXT[];
