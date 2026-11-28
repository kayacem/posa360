CREATE TABLE IF NOT EXISTS "AccAccount" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "classNo" INTEGER NOT NULL,
  "parentId" TEXT,
  "isLeaf" BOOLEAN NOT NULL DEFAULT true,
  "currency" TEXT NOT NULL DEFAULT 'TRY',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "AccAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccAccount_tenantId_code_key" ON "AccAccount"("tenantId", "code");
CREATE INDEX IF NOT EXISTS "AccAccount_tenantId_classNo_idx" ON "AccAccount"("tenantId", "classNo");
ALTER TABLE "AccAccount" DROP CONSTRAINT IF EXISTS "AccAccount_tenantId_fkey";
ALTER TABLE "AccAccount" ADD CONSTRAINT "AccAccount_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccPeriod" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "startDate" TIMESTAMP(3) NOT NULL,
  "endDate" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "lockedAt" TIMESTAMP(3),
  CONSTRAINT "AccPeriod_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccPeriod_tenantId_year_key" ON "AccPeriod"("tenantId", "year");
ALTER TABLE "AccPeriod" DROP CONSTRAINT IF EXISTS "AccPeriod_tenantId_fkey";
ALTER TABLE "AccPeriod" ADD CONSTRAINT "AccPeriod_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccSequence" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "kind" TEXT NOT NULL,
  "last" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AccSequence_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccSequence_tenantId_year_kind_key" ON "AccSequence"("tenantId", "year", "kind");
ALTER TABLE "AccSequence" DROP CONSTRAINT IF EXISTS "AccSequence_tenantId_fkey";
ALTER TABLE "AccSequence" ADD CONSTRAINT "AccSequence_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccVoucher" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "periodId" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "number" INTEGER NOT NULL,
  "type" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "currency" TEXT NOT NULL DEFAULT 'TRY',
  "fxRate" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "status" TEXT NOT NULL DEFAULT 'POSTED',
  "reversedOfId" TEXT,
  "source" TEXT NOT NULL DEFAULT 'MANUAL',
  "sourceId" TEXT,
  "costCenterId" TEXT,
  "projectId" TEXT,
  "userId" TEXT,
  "yearHash" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccVoucher_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccVoucher_tenantId_yearHash_type_number_key" ON "AccVoucher"("tenantId", "yearHash", "type", "number");
CREATE INDEX IF NOT EXISTS "AccVoucher_tenantId_date_idx" ON "AccVoucher"("tenantId", "date");
CREATE INDEX IF NOT EXISTS "AccVoucher_tenantId_source_sourceId_idx" ON "AccVoucher"("tenantId", "source", "sourceId");
ALTER TABLE "AccVoucher" DROP CONSTRAINT IF EXISTS "AccVoucher_tenantId_fkey";
ALTER TABLE "AccVoucher" ADD CONSTRAINT "AccVoucher_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AccVoucher" DROP CONSTRAINT IF EXISTS "AccVoucher_periodId_fkey";
ALTER TABLE "AccVoucher" ADD CONSTRAINT "AccVoucher_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "AccPeriod"("id") ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccLine" (
  "id" TEXT NOT NULL,
  "voucherId" TEXT NOT NULL,
  "accountId" TEXT NOT NULL,
  "debit" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "credit" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "description" TEXT NOT NULL DEFAULT '',
  "partnerId" TEXT,
  "currency" TEXT NOT NULL DEFAULT 'TRY',
  "fxRate" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "fxDebit" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "fxCredit" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "documentNo" TEXT,
  "dueDate" TIMESTAMP(3),
  CONSTRAINT "AccLine_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AccLine_accountId_idx" ON "AccLine"("accountId");
CREATE INDEX IF NOT EXISTS "AccLine_partnerId_idx" ON "AccLine"("partnerId");
ALTER TABLE "AccLine" DROP CONSTRAINT IF EXISTS "AccLine_voucherId_fkey";
ALTER TABLE "AccLine" ADD CONSTRAINT "AccLine_voucherId_fkey" FOREIGN KEY ("voucherId") REFERENCES "AccVoucher"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AccLine" DROP CONSTRAINT IF EXISTS "AccLine_accountId_fkey";
ALTER TABLE "AccLine" ADD CONSTRAINT "AccLine_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "AccAccount"("id") ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccPartner" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'CUSTOMER',
  "title" TEXT NOT NULL,
  "taxOffice" TEXT NOT NULL DEFAULT '',
  "vkn" TEXT NOT NULL DEFAULT '',
  "tckn" TEXT NOT NULL DEFAULT '',
  "email" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '',
  "address" TEXT NOT NULL DEFAULT '',
  "iban" TEXT NOT NULL DEFAULT '',
  "bankName" TEXT NOT NULL DEFAULT '',
  "paymentTermDays" INTEGER NOT NULL DEFAULT 0,
  "riskLimit" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "accountCode" TEXT NOT NULL DEFAULT '120',
  "customerId" TEXT,
  "supplierId" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccPartner_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AccPartner_tenantId_kind_idx" ON "AccPartner"("tenantId", "kind");
CREATE INDEX IF NOT EXISTS "AccPartner_tenantId_vkn_idx" ON "AccPartner"("tenantId", "vkn");
ALTER TABLE "AccPartner" DROP CONSTRAINT IF EXISTS "AccPartner_tenantId_fkey";
ALTER TABLE "AccPartner" ADD CONSTRAINT "AccPartner_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccInvoice" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "partnerId" TEXT NOT NULL,
  "number" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "dueDate" TIMESTAMP(3),
  "currency" TEXT NOT NULL DEFAULT 'TRY',
  "fxRate" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "vatAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "withholding" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "total" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "eDocType" TEXT NOT NULL DEFAULT 'EARSIV',
  "ublXml" TEXT NOT NULL DEFAULT '',
  "gibUuid" TEXT,
  "gibStatus" TEXT NOT NULL DEFAULT 'DRAFT',
  "ettn" TEXT,
  "voucherId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "note" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccInvoice_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccInvoice_tenantId_kind_number_key" ON "AccInvoice"("tenantId", "kind", "number");
CREATE INDEX IF NOT EXISTS "AccInvoice_tenantId_date_idx" ON "AccInvoice"("tenantId", "date");
ALTER TABLE "AccInvoice" DROP CONSTRAINT IF EXISTS "AccInvoice_tenantId_fkey";
ALTER TABLE "AccInvoice" ADD CONSTRAINT "AccInvoice_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AccInvoice" DROP CONSTRAINT IF EXISTS "AccInvoice_partnerId_fkey";
ALTER TABLE "AccInvoice" ADD CONSTRAINT "AccInvoice_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "AccPartner"("id") ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccInvoiceLine" (
  "id" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "productId" TEXT,
  "description" TEXT NOT NULL,
  "qty" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "unit" TEXT NOT NULL DEFAULT 'adet',
  "price" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "vatRate" DOUBLE PRECISION NOT NULL DEFAULT 0.2,
  "withholdingRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  CONSTRAINT "AccInvoiceLine_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "AccInvoiceLine" DROP CONSTRAINT IF EXISTS "AccInvoiceLine_invoiceId_fkey";
ALTER TABLE "AccInvoiceLine" ADD CONSTRAINT "AccInvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "AccInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccAllocation" (
  "id" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "voucherId" TEXT NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  CONSTRAINT "AccAllocation_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "AccAllocation" DROP CONSTRAINT IF EXISTS "AccAllocation_invoiceId_fkey";
ALTER TABLE "AccAllocation" ADD CONSTRAINT "AccAllocation_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "AccInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccCashAccount" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "accountCode" TEXT NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'TRY',
  "iban" TEXT NOT NULL DEFAULT '',
  "bankName" TEXT NOT NULL DEFAULT '',
  "posCommissionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "blockedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "AccCashAccount_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "AccCashAccount" DROP CONSTRAINT IF EXISTS "AccCashAccount_tenantId_fkey";
ALTER TABLE "AccCashAccount" ADD CONSTRAINT "AccCashAccount_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccBankStatement" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "cashId" TEXT NOT NULL,
  "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "source" TEXT NOT NULL DEFAULT 'CSV',
  CONSTRAINT "AccBankStatement_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "AccBankStatement" DROP CONSTRAINT IF EXISTS "AccBankStatement_tenantId_fkey";
ALTER TABLE "AccBankStatement" ADD CONSTRAINT "AccBankStatement_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccBankLine" (
  "id" TEXT NOT NULL,
  "statementId" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "ref" TEXT NOT NULL DEFAULT '',
  "matchedVoucherId" TEXT,
  CONSTRAINT "AccBankLine_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "AccBankLine" DROP CONSTRAINT IF EXISTS "AccBankLine_statementId_fkey";
ALTER TABLE "AccBankLine" ADD CONSTRAINT "AccBankLine_statementId_fkey" FOREIGN KEY ("statementId") REFERENCES "AccBankStatement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccCheck" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "instrument" TEXT NOT NULL DEFAULT 'CHECK',
  "partnerId" TEXT,
  "amount" DOUBLE PRECISION NOT NULL,
  "dueDate" TIMESTAMP(3) NOT NULL,
  "number" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PORTFOLIO',
  "voucherId" TEXT,
  "note" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccCheck_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AccCheck_tenantId_dueDate_idx" ON "AccCheck"("tenantId", "dueDate");
ALTER TABLE "AccCheck" DROP CONSTRAINT IF EXISTS "AccCheck_tenantId_fkey";
ALTER TABLE "AccCheck" ADD CONSTRAINT "AccCheck_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccAsset" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "purchaseDate" TIMESTAMP(3) NOT NULL,
  "cost" DOUBLE PRECISION NOT NULL,
  "usefulLifeMonths" INTEGER NOT NULL,
  "method" TEXT NOT NULL DEFAULT 'STRAIGHT',
  "accountCode" TEXT NOT NULL DEFAULT '255',
  "accumCode" TEXT NOT NULL DEFAULT '257',
  "residual" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "revaluedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "soldAt" TIMESTAMP(3),
  "saleAmount" DOUBLE PRECISION,
  "accumulated" DOUBLE PRECISION NOT NULL DEFAULT 0,
  CONSTRAINT "AccAsset_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "AccAsset" DROP CONSTRAINT IF EXISTS "AccAsset_tenantId_fkey";
ALTER TABLE "AccAsset" ADD CONSTRAINT "AccAsset_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccEmployee" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "tckn" TEXT NOT NULL DEFAULT '',
  "sgkNo" TEXT NOT NULL DEFAULT '',
  "salary" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leaveDays" DOUBLE PRECISION NOT NULL DEFAULT 14,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "AccEmployee_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "AccEmployee" DROP CONSTRAINT IF EXISTS "AccEmployee_tenantId_fkey";
ALTER TABLE "AccEmployee" ADD CONSTRAINT "AccEmployee_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccPayroll" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "employeeId" TEXT NOT NULL,
  "period" TEXT NOT NULL,
  "gross" DOUBLE PRECISION NOT NULL,
  "sgkEmployee" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "sgkEmployer" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "incomeTax" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "stamp" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "net" DOUBLE PRECISION NOT NULL,
  "voucherId" TEXT,
  CONSTRAINT "AccPayroll_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccPayroll_employeeId_period_key" ON "AccPayroll"("employeeId", "period");
ALTER TABLE "AccPayroll" DROP CONSTRAINT IF EXISTS "AccPayroll_tenantId_fkey";
ALTER TABLE "AccPayroll" ADD CONSTRAINT "AccPayroll_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AccPayroll" DROP CONSTRAINT IF EXISTS "AccPayroll_employeeId_fkey";
ALTER TABLE "AccPayroll" ADD CONSTRAINT "AccPayroll_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "AccEmployee"("id") ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccFxRate" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "currency" TEXT NOT NULL,
  "buying" DOUBLE PRECISION NOT NULL,
  "selling" DOUBLE PRECISION NOT NULL,
  "effectiveBuying" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "effectiveSelling" DOUBLE PRECISION NOT NULL DEFAULT 0,
  CONSTRAINT "AccFxRate_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccFxRate_tenantId_date_currency_key" ON "AccFxRate"("tenantId", "date", "currency");
ALTER TABLE "AccFxRate" DROP CONSTRAINT IF EXISTS "AccFxRate_tenantId_fkey";
ALTER TABLE "AccFxRate" ADD CONSTRAINT "AccFxRate_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccMapping" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "event" TEXT NOT NULL,
  "debitCode" TEXT NOT NULL,
  "creditCode" TEXT NOT NULL,
  "vatCode" TEXT NOT NULL DEFAULT '391',
  "extra" TEXT NOT NULL DEFAULT '{}',
  CONSTRAINT "AccMapping_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccMapping_tenantId_event_key" ON "AccMapping"("tenantId", "event");
ALTER TABLE "AccMapping" DROP CONSTRAINT IF EXISTS "AccMapping_tenantId_fkey";
ALTER TABLE "AccMapping" ADD CONSTRAINT "AccMapping_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccBudget" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "accountCode" TEXT NOT NULL,
  "month" INTEGER NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  CONSTRAINT "AccBudget_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccBudget_tenantId_year_accountCode_month_key" ON "AccBudget"("tenantId", "year", "accountCode", "month");
ALTER TABLE "AccBudget" DROP CONSTRAINT IF EXISTS "AccBudget_tenantId_fkey";
ALTER TABLE "AccBudget" ADD CONSTRAINT "AccBudget_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccCostCenter" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  CONSTRAINT "AccCostCenter_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccCostCenter_tenantId_code_key" ON "AccCostCenter"("tenantId", "code");
ALTER TABLE "AccCostCenter" DROP CONSTRAINT IF EXISTS "AccCostCenter_tenantId_fkey";
ALTER TABLE "AccCostCenter" ADD CONSTRAINT "AccCostCenter_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccProject" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  CONSTRAINT "AccProject_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccProject_tenantId_code_key" ON "AccProject"("tenantId", "code");
ALTER TABLE "AccProject" DROP CONSTRAINT IF EXISTS "AccProject_tenantId_fkey";
ALTER TABLE "AccProject" ADD CONSTRAINT "AccProject_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccTaxCalendar" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "month" INTEGER NOT NULL,
  "dueDate" TIMESTAMP(3) NOT NULL,
  "filed" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "AccTaxCalendar_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AccTaxCalendar_tenantId_dueDate_idx" ON "AccTaxCalendar"("tenantId", "dueDate");
ALTER TABLE "AccTaxCalendar" DROP CONSTRAINT IF EXISTS "AccTaxCalendar_tenantId_fkey";
ALTER TABLE "AccTaxCalendar" ADD CONSTRAINT "AccTaxCalendar_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccSetting" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "currentYear" INTEGER NOT NULL DEFAULT 2026,
  "locale" TEXT NOT NULL DEFAULT 'tr-TR',
  "allowedIps" TEXT NOT NULL DEFAULT '',
  "requireApproval" BOOLEAN NOT NULL DEFAULT false,
  "approvalThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "archiveYears" INTEGER NOT NULL DEFAULT 10,
  "gibIntegrator" TEXT NOT NULL DEFAULT '',
  CONSTRAINT "AccSetting_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccSetting_tenantId_key" ON "AccSetting"("tenantId");
ALTER TABLE "AccSetting" DROP CONSTRAINT IF EXISTS "AccSetting_tenantId_fkey";
ALTER TABLE "AccSetting" ADD CONSTRAINT "AccSetting_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccInbox" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL DEFAULT '',
  "fileUrl" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "fromRole" TEXT NOT NULL DEFAULT 'CUSTOMER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccInbox_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "AccInbox" DROP CONSTRAINT IF EXISTS "AccInbox_tenantId_fkey";
ALTER TABLE "AccInbox" ADD CONSTRAINT "AccInbox_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "AccEdefter" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "periodYear" INTEGER NOT NULL,
  "periodMonth" INTEGER NOT NULL,
  "kind" TEXT NOT NULL,
  "xbrl" TEXT NOT NULL DEFAULT '',
  "beratHash" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccEdefter_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccEdefter_tenantId_periodYear_periodMonth_kind_key" ON "AccEdefter"("tenantId", "periodYear", "periodMonth", "kind");
ALTER TABLE "AccEdefter" DROP CONSTRAINT IF EXISTS "AccEdefter_tenantId_fkey";
ALTER TABLE "AccEdefter" ADD CONSTRAINT "AccEdefter_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
