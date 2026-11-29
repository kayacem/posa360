-- AlterTable
ALTER TABLE "Lead" ADD COLUMN "planSlug" TEXT,
ADD COLUMN "billingInterval" TEXT NOT NULL DEFAULT 'monthly',
ADD COLUMN "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "paymentMethod" TEXT NOT NULL DEFAULT '',
ADD COLUMN "paymentStatus" TEXT NOT NULL DEFAULT 'NONE',
ADD COLUMN "paidAt" TIMESTAMP(3),
ADD COLUMN "planStartsAt" TIMESTAMP(3),
ADD COLUMN "planEndsAt" TIMESTAMP(3),
ADD COLUMN "paymentRef" TEXT,
ADD COLUMN "tenantId" TEXT;

-- CreateIndex
CREATE INDEX "Lead_paymentStatus_idx" ON "Lead"("paymentStatus");
