-- CreateTable
CREATE TABLE "AdisyonLink" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "adisyonTenantId" INTEGER NOT NULL,
    "adisyonBranchId" INTEGER NOT NULL,
    "adisyonUserId" INTEGER NOT NULL,
    "adisyonSlug" TEXT NOT NULL,
    "adminPin" TEXT NOT NULL,
    "adminPhone" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdisyonLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdisyonLink_tenantId_key" ON "AdisyonLink"("tenantId");

-- AddForeignKey
ALTER TABLE "AdisyonLink" ADD CONSTRAINT "AdisyonLink_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
