ALTER TABLE "TenantUser" ADD COLUMN IF NOT EXISTS "warehouseIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "minStock" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "maxStock" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "safetyStock" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "reorderPoint" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "reorderQty" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "unit" TEXT NOT NULL DEFAULT 'adet';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "purchaseUnit" TEXT NOT NULL DEFAULT 'adet';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "salesUnit" TEXT NOT NULL DEFAULT 'adet';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "unitFactor" DOUBLE PRECISION NOT NULL DEFAULT 1;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "unitConversions" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "vatRate" DOUBLE PRECISION NOT NULL DEFAULT 0.20;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "currency" TEXT NOT NULL DEFAULT 'TRY';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "serialTracked" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "lotTracked" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "expiryTracked" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "lastMovementAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "Product_tenantId_sku_idx" ON "Product"("tenantId", "sku");
CREATE INDEX IF NOT EXISTS "Product_tenantId_barcode_idx" ON "Product"("tenantId", "barcode");

ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "warehouseId" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "toWarehouseId" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "locationId" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "documentNo" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "userId" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "unitCost" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "extraCost" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "fxRate" DOUBLE PRECISION NOT NULL DEFAULT 1;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "reversedOfId" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "lotId" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "serialId" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'POSTED';
ALTER TABLE "StockMovement" ADD COLUMN IF NOT EXISTS "unit" TEXT NOT NULL DEFAULT 'adet';

CREATE TABLE IF NOT EXISTS "Warehouse" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'MAIN',
  "address" TEXT NOT NULL DEFAULT '',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "allowNegative" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Warehouse_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Warehouse_tenantId_code_key" ON "Warehouse"("tenantId", "code");
CREATE INDEX IF NOT EXISTS "Warehouse_tenantId_idx" ON "Warehouse"("tenantId");
ALTER TABLE "Warehouse" DROP CONSTRAINT IF EXISTS "Warehouse_tenantId_fkey";
ALTER TABLE "Warehouse" ADD CONSTRAINT "Warehouse_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Warehouse" ("id", "tenantId", "code", "name", "kind", "updatedAt")
SELECT 'wh_' || t."id", t."id", 'ANA', 'Ana depo', 'MAIN', CURRENT_TIMESTAMP
FROM "Tenant" t
WHERE NOT EXISTS (SELECT 1 FROM "Warehouse" w WHERE w."tenantId" = t."id");

CREATE TABLE IF NOT EXISTS "WarehouseLocation" (
  "id" TEXT NOT NULL,
  "warehouseId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "aisle" TEXT NOT NULL DEFAULT '',
  "shelf" TEXT NOT NULL DEFAULT '',
  "bin" TEXT NOT NULL DEFAULT '',
  CONSTRAINT "WarehouseLocation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WarehouseLocation_warehouseId_code_key" ON "WarehouseLocation"("warehouseId", "code");
ALTER TABLE "WarehouseLocation" DROP CONSTRAINT IF EXISTS "WarehouseLocation_warehouseId_fkey";
ALTER TABLE "WarehouseLocation" ADD CONSTRAINT "WarehouseLocation_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "StockBalance" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "warehouseId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "variantId" TEXT NOT NULL DEFAULT '',
  "onHand" INTEGER NOT NULL DEFAULT 0,
  "reserved" INTEGER NOT NULL DEFAULT 0,
  "inbound" INTEGER NOT NULL DEFAULT 0,
  "avgCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockBalance_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "StockBalance_warehouseId_productId_variantId_key" ON "StockBalance"("warehouseId", "productId", "variantId");
CREATE INDEX IF NOT EXISTS "StockBalance_tenantId_productId_idx" ON "StockBalance"("tenantId", "productId");
ALTER TABLE "StockBalance" DROP CONSTRAINT IF EXISTS "StockBalance_tenantId_fkey";
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockBalance" DROP CONSTRAINT IF EXISTS "StockBalance_warehouseId_fkey";
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockBalance" DROP CONSTRAINT IF EXISTS "StockBalance_productId_fkey";
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "StockBalance" ("id", "tenantId", "warehouseId", "productId", "onHand", "avgCost")
SELECT 'bal_' || p."id", p."tenantId", w."id", p."id", p."stock", COALESCE(p."costPrice", 0)
FROM "Product" p
JOIN "Warehouse" w ON w."tenantId" = p."tenantId" AND w."code" = 'ANA'
WHERE NOT EXISTS (
  SELECT 1 FROM "StockBalance" b WHERE b."warehouseId" = w."id" AND b."productId" = p."id" AND b."variantId" = ''
);

CREATE TABLE IF NOT EXISTS "StockLot" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "warehouseId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "variantId" TEXT,
  "lotCode" TEXT NOT NULL,
  "expiryDate" TIMESTAMP(3),
  "qty" INTEGER NOT NULL DEFAULT 0,
  "unitCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "supplierId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockLot_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "StockLot_tenantId_productId_expiryDate_idx" ON "StockLot"("tenantId", "productId", "expiryDate");
CREATE INDEX IF NOT EXISTS "StockLot_lotCode_idx" ON "StockLot"("lotCode");
ALTER TABLE "StockLot" ADD CONSTRAINT "StockLot_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockLot" ADD CONSTRAINT "StockLot_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockLot" ADD CONSTRAINT "StockLot_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "StockSerial" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "warehouseId" TEXT,
  "productId" TEXT NOT NULL,
  "serial" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'IN_STOCK',
  "orderId" TEXT,
  CONSTRAINT "StockSerial_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "StockSerial_tenantId_serial_key" ON "StockSerial"("tenantId", "serial");
ALTER TABLE "StockSerial" ADD CONSTRAINT "StockSerial_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockSerial" ADD CONSTRAINT "StockSerial_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "StockSerial" ADD CONSTRAINT "StockSerial_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "ProductBarcode" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "variantId" TEXT,
  "code" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'INTERNAL',
  CONSTRAINT "ProductBarcode_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ProductBarcode_tenantId_code_key" ON "ProductBarcode"("tenantId", "code");
CREATE INDEX IF NOT EXISTS "ProductBarcode_productId_idx" ON "ProductBarcode"("productId");
ALTER TABLE "ProductBarcode" ADD CONSTRAINT "ProductBarcode_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ProductBarcode" ("id", "tenantId", "productId", "code", "kind")
SELECT 'bc_' || p."id", p."tenantId", p."id", p."barcode", 'EAN13'
FROM "Product" p
WHERE p."barcode" IS NOT NULL AND p."barcode" <> ''
AND NOT EXISTS (SELECT 1 FROM "ProductBarcode" b WHERE b."tenantId" = p."tenantId" AND b."code" = p."barcode");

CREATE TABLE IF NOT EXISTS "StockTransfer" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "fromWarehouseId" TEXT NOT NULL,
  "toWarehouseId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "documentNo" TEXT NOT NULL,
  "note" TEXT NOT NULL DEFAULT '',
  "userId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockTransfer_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "StockTransfer_tenantId_documentNo_key" ON "StockTransfer"("tenantId", "documentNo");
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_fromWarehouseId_fkey" FOREIGN KEY ("fromWarehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_toWarehouseId_fkey" FOREIGN KEY ("toWarehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "StockTransferLine" (
  "id" TEXT NOT NULL,
  "transferId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "variantId" TEXT,
  "quantity" INTEGER NOT NULL,
  CONSTRAINT "StockTransferLine_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "StockTransferLine" ADD CONSTRAINT "StockTransferLine_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "StockTransfer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "InventoryCount" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "warehouseId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "freezeMoves" BOOLEAN NOT NULL DEFAULT false,
  "note" TEXT NOT NULL DEFAULT '',
  "userId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "postedAt" TIMESTAMP(3),
  CONSTRAINT "InventoryCount_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "InventoryCount" ADD CONSTRAINT "InventoryCount_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InventoryCount" ADD CONSTRAINT "InventoryCount_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "InventoryCountLine" (
  "id" TEXT NOT NULL,
  "countId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "variantId" TEXT,
  "expected" INTEGER NOT NULL DEFAULT 0,
  "counted" INTEGER,
  CONSTRAINT "InventoryCountLine_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "InventoryCountLine" ADD CONSTRAINT "InventoryCountLine_countId_fkey" FOREIGN KEY ("countId") REFERENCES "InventoryCount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "Supplier" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '',
  "taxNumber" TEXT NOT NULL DEFAULT '',
  "address" TEXT NOT NULL DEFAULT '',
  "paymentTermDays" INTEGER NOT NULL DEFAULT 0,
  "leadTimeDays" INTEGER NOT NULL DEFAULT 7,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Supplier_tenantId_idx" ON "Supplier"("tenantId");
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Supplier" ("id", "tenantId", "name", "address")
SELECT 'sup_' || r."id", r."tenantId", r."title", COALESCE(r."detail", '')
FROM "MerchantRecord" r
WHERE r."kind" = 'SUPPLIER'
AND NOT EXISTS (SELECT 1 FROM "Supplier" s WHERE s."id" = 'sup_' || r."id");

CREATE TABLE IF NOT EXISTS "SupplierProduct" (
  "id" TEXT NOT NULL,
  "supplierId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "supplierSku" TEXT NOT NULL DEFAULT '',
  "lastPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'TRY',
  "leadTimeDays" INTEGER NOT NULL DEFAULT 7,
  CONSTRAINT "SupplierProduct_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "SupplierProduct_supplierId_productId_key" ON "SupplierProduct"("supplierId", "productId");
ALTER TABLE "SupplierProduct" ADD CONSTRAINT "SupplierProduct_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "PurchaseOrder" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "supplierId" TEXT NOT NULL,
  "warehouseId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "documentNo" TEXT NOT NULL,
  "note" TEXT NOT NULL DEFAULT '',
  "currency" TEXT NOT NULL DEFAULT 'TRY',
  "fxRate" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "extraCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "expectedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PurchaseOrder_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PurchaseOrder_tenantId_documentNo_key" ON "PurchaseOrder"("tenantId", "documentNo");
CREATE INDEX IF NOT EXISTS "PurchaseOrder_tenantId_status_idx" ON "PurchaseOrder"("tenantId", "status");
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "PurchaseOrderLine" (
  "id" TEXT NOT NULL,
  "purchaseId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "variantId" TEXT,
  "quantity" INTEGER NOT NULL,
  "receivedQty" INTEGER NOT NULL DEFAULT 0,
  "unitCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
  CONSTRAINT "PurchaseOrderLine_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "PurchaseOrderLine" ADD CONSTRAINT "PurchaseOrderLine_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "GoodsReceipt" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "purchaseId" TEXT,
  "warehouseId" TEXT NOT NULL,
  "documentNo" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GoodsReceipt_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "PurchaseOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "GoodsReceiptLine" (
  "id" TEXT NOT NULL,
  "receiptId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "orderedQty" INTEGER NOT NULL DEFAULT 0,
  "receivedQty" INTEGER NOT NULL DEFAULT 0,
  "damagedQty" INTEGER NOT NULL DEFAULT 0,
  "excessQty" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "GoodsReceiptLine_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "GoodsReceipt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "Bom" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "wasteRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
  CONSTRAINT "Bom_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Bom_productId_key" ON "Bom"("productId");
ALTER TABLE "Bom" ADD CONSTRAINT "Bom_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bom" ADD CONSTRAINT "Bom_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "BomLine" (
  "id" TEXT NOT NULL,
  "bomId" TEXT NOT NULL,
  "componentId" TEXT NOT NULL,
  "quantity" DOUBLE PRECISION NOT NULL,
  CONSTRAINT "BomLine_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "BomLine" ADD CONSTRAINT "BomLine_bomId_fkey" FOREIGN KEY ("bomId") REFERENCES "Bom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "ProductionOrder" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "warehouseId" TEXT,
  "qty" INTEGER NOT NULL,
  "produced" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "documentNo" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProductionOrder_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "ProductionOrder" ADD CONSTRAINT "ProductionOrder_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "BundleItem" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "componentId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "BundleItem_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "BundleItem_productId_componentId_key" ON "BundleItem"("productId", "componentId");

CREATE TABLE IF NOT EXISTS "StockAlert" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "warehouseId" TEXT,
  "kind" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockAlert_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "StockAlert_tenantId_isRead_idx" ON "StockAlert"("tenantId", "isRead");
ALTER TABLE "StockAlert" ADD CONSTRAINT "StockAlert_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "StockSetting" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "costingMethod" TEXT NOT NULL DEFAULT 'AVERAGE',
  "allowNegative" BOOLEAN NOT NULL DEFAULT false,
  "deadStockDays" INTEGER NOT NULL DEFAULT 90,
  "notifyEmail" TEXT NOT NULL DEFAULT '',
  "telegramChatId" TEXT NOT NULL DEFAULT '',
  "whatsappTo" TEXT NOT NULL DEFAULT '',
  "countingFrozen" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "StockSetting_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "StockSetting_tenantId_key" ON "StockSetting"("tenantId");
ALTER TABLE "StockSetting" ADD CONSTRAINT "StockSetting_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "StockSetting" ("id", "tenantId")
SELECT 'ss_' || t."id", t."id" FROM "Tenant" t
WHERE NOT EXISTS (SELECT 1 FROM "StockSetting" s WHERE s."tenantId" = t."id");

DO $$ BEGIN
  ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_toWarehouseId_fkey" FOREIGN KEY ("toWarehouseId") REFERENCES "Warehouse"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "StockMovement_tenantId_warehouseId_createdAt_idx" ON "StockMovement"("tenantId", "warehouseId", "createdAt");
CREATE INDEX IF NOT EXISTS "StockMovement_tenantId_kind_createdAt_idx" ON "StockMovement"("tenantId", "kind", "createdAt");
CREATE INDEX IF NOT EXISTS "StockMovement_documentNo_idx" ON "StockMovement"("documentNo");

UPDATE "StockMovement" m
SET "warehouseId" = w."id"
FROM "Warehouse" w
WHERE w."tenantId" = m."tenantId" AND w."code" = 'ANA' AND m."warehouseId" IS NULL;
