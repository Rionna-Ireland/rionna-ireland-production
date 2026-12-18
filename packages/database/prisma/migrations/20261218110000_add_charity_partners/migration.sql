-- S18-08: several charity partners per programme. Money stays on charity_config;
-- the old name/description/logo/website columns stay and mirror the first active partner.
CREATE TABLE "charity" (
  "id" TEXT NOT NULL,
  "charityConfigId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "url" TEXT,
  "logoUrl" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "charity_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "charity_charityConfigId_active_sortOrder_idx" ON "charity"("charityConfigId", "active", "sortOrder");
ALTER TABLE "charity" ADD CONSTRAINT "charity_charityConfigId_fkey" FOREIGN KEY ("charityConfigId") REFERENCES "charity_config"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "charity" ENABLE ROW LEVEL SECURITY;

-- Backfill: one partner per existing programme (current and history) from its own fields.
INSERT INTO "charity" ("id", "charityConfigId", "name", "description", "url", "logoUrl", "sortOrder", "active", "createdAt", "updatedAt")
SELECT 'chy_' || "id", "id", "charityName", "description", "websiteUrl", "logoUrl", 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "charity_config";
