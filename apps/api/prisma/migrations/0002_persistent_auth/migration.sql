-- Persist credential-based accounts in PostgreSQL/Supabase. Email identities do not
-- require a phone number; phone identities remain unique when present.
ALTER TABLE "User" ALTER COLUMN "phone" DROP NOT NULL;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordHash" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "authProvider" TEXT;
