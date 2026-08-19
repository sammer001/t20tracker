-- AlterTable
ALTER TABLE "characters" ADD COLUMN IF NOT EXISTS "creation_state" JSONB NOT NULL DEFAULT '{}';
