-- AlterTable: Add optional description column
ALTER TABLE "Board" ADD COLUMN "description" TEXT;

-- AlterTable: Add inviteCode as nullable first (safe for existing rows)
ALTER TABLE "Board" ADD COLUMN "inviteCode" TEXT;

-- Backfill: Generate unique invite codes for existing rows using cuid id as entropy
UPDATE "Board" SET "inviteCode" = substr(md5(id || random()::text || clock_timestamp()::text), 1, 8) WHERE "inviteCode" IS NULL;

-- AlterTable: Make inviteCode required now that all rows have values
ALTER TABLE "Board" ALTER COLUMN "inviteCode" SET NOT NULL;

-- AlterTable: Set default for new rows (Prisma handles this via @default(cuid()) but we need a DB-level default for safety)
ALTER TABLE "Board" ALTER COLUMN "inviteCode" SET DEFAULT gen_random_uuid();

-- CreateIndex: Add unique constraint
CREATE UNIQUE INDEX "Board_inviteCode_key" ON "Board"("inviteCode");
