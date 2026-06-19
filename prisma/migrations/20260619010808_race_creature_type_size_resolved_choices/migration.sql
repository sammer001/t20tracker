-- AlterTable
ALTER TABLE "races" ADD COLUMN "creature_type" TEXT NOT NULL DEFAULT 'Humanoide',
ADD COLUMN "size" TEXT NOT NULL DEFAULT 'Médio';

-- AlterTable
ALTER TABLE "characters" ADD COLUMN "resolved_choices" JSONB NOT NULL DEFAULT '{}';
