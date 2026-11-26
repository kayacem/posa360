-- CreateEnum
CREATE TYPE "MerchantRecordKind" AS ENUM ('INVOICE', 'CASH', 'EXPENSE', 'SUPPLIER', 'CHANNEL', 'WAREHOUSE', 'PURCHASE', 'QUOTE', 'BANK', 'NOTIFICATION', 'TASK', 'DOCUMENT');

-- CreateTable
CREATE TABLE "MerchantRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "kind" "MerchantRecordKind" NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "amount" DOUBLE PRECISION,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MerchantRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MerchantRecord_tenantId_kind_idx" ON "MerchantRecord"("tenantId", "kind");

-- AddForeignKey
ALTER TABLE "MerchantRecord" ADD CONSTRAINT "MerchantRecord_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
