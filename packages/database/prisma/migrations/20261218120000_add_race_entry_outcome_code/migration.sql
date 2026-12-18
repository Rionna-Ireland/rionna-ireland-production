-- Why a runner has no finishing position (provider result code, e.g. "PU", "UR").
ALTER TABLE "race_entry" ADD COLUMN "outcomeCode" TEXT;
