import * as crypto from 'crypto';
import { getSharedPrisma } from '../prisma/shared-prisma';

const VAULT_KEYS = [
  'JWT_SECRET',
  'GROQ_API_KEY',
  'GROQ_MODEL',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'CRON_SECRET',
  'PUBLIC_API_URL',
] as const;

const PLACEHOLDER = /^(YOUR_|changeme|TODO|dev-|test-)/i;

export function isUsable(value?: string | null): value is string {
  return !!value && value.trim().length > 0 && !PLACEHOLDER.test(value.trim());
}

export function validateSecrets(): void {
  const isProduction = process.env.NODE_ENV === 'production';
  const jwtSecret = process.env.JWT_SECRET;
  const cronSecret = process.env.CRON_SECRET;
  const databaseUrl = process.env.DATABASE_URL;

  // In production, enforce strict secrets policy
  if (isProduction) {
    const errors: string[] = [];

    if (!databaseUrl || databaseUrl.trim().length === 0) {
      errors.push('DATABASE_URL ortam değişkeni zorunludur.');
    }

    if (!isUsable(jwtSecret)) {
      errors.push('JWT_SECRET tanımlı değil veya geçersiz (placeholder kullanılamaz).');
    } else if (jwtSecret.length < 32) {
      errors.push('JWT_SECRET en az 32 karakter uzunluğunda olmalıdır.');
    }

    if (!isUsable(cronSecret)) {
      errors.push('CRON_SECRET tanımlı değil veya geçersiz (placeholder kullanılamaz).');
    } else if (cronSecret.length < 32) {
      errors.push('CRON_SECRET en az 32 karakter uzunluğunda olmalıdır.');
    }

    if (jwtSecret && cronSecret && jwtSecret === cronSecret) {
      errors.push('JWT_SECRET ile CRON_SECRET birbirinden farklı olmalıdır; aynı gizli anahtar paylaşılamaz.');
    }

    if (errors.length > 0) {
      console.error('================================================================');
      console.error('CANLI ORTAM GÜVENLİK HATASI: Eksik veya yetersiz ortam değişkenleri:');
      for (const err of errors) {
        console.error(`- ${err}`);
      }
      console.error('================================================================');
      process.exit(1);
    }
  } else {
    // Non-production (development / test)
    if (!isUsable(process.env.CRON_SECRET)) {
      // Never fallback to JWT_SECRET! Generate a secure random key
      process.env.CRON_SECRET = crypto.randomBytes(32).toString('hex');
    }

    if (process.env.JWT_SECRET && process.env.CRON_SECRET && process.env.JWT_SECRET === process.env.CRON_SECRET) {
      // Disallow equal secrets even in development
      process.env.CRON_SECRET = crypto.randomBytes(32).toString('hex');
    }
  }
}

function isMissingTableError(err: unknown): boolean {
  const e = err as { code?: string; meta?: { code?: string }; message?: string } | null;
  const code = e?.code ?? e?.meta?.code;
  const msg = e?.message ?? '';
  return code === '42P01' || code === 'P2010' && msg.includes('42P01') || /relation .*AppSecret.* does not exist/i.test(msg);
}

async function ensureAuxTables(prisma: ReturnType<typeof getSharedPrisma>) {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "AppSecret" (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "MediaObject" (
      id TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      kind TEXT NOT NULL,
      "mimeType" TEXT NOT NULL,
      bytes BYTEA NOT NULL,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "MediaObject_userId_kind_idx" ON "MediaObject" ("userId", kind)
  `);
}

/**
 * Fast serverless-friendly secret hydration:
 * Uses one shared PrismaClient, issues a single SELECT on warm schemas,
 * creates auxiliary tables only if missing (42P01), and writes only keys
 * whose usable process.env value actually differs from the DB row.
 */
export async function hydrateSecretsFromSupabase(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DATABASE_URL gerekli (Supabase Postgres).');
    }
    validateSecrets();
    return;
  }

  const prisma = getSharedPrisma();
  try {
    let rows: Array<{ key: string; value: string }>;
    try {
      rows = await prisma.$queryRaw<Array<{ key: string; value: string }>>`
        SELECT key, value FROM "AppSecret"
      `;
    } catch (err) {
      if (!isMissingTableError(err)) throw err;
      await ensureAuxTables(prisma);
      rows = [];
    }

    const existing = new Map(rows.map((r) => [r.key, r.value]));

    // Sync only changed usable env values (0 writes on normal cold boots)
    for (const key of VAULT_KEYS) {
      const fromEnv = process.env[key];
      if (!isUsable(fromEnv)) continue;
      if (existing.get(key) === fromEnv) continue;
      await prisma.$executeRaw`
        INSERT INTO "AppSecret" (key, value, "updatedAt")
        VALUES (${key}, ${fromEnv}, NOW())
        ON CONFLICT (key) DO UPDATE
        SET value = EXCLUDED.value, "updatedAt" = NOW()
      `;
      existing.set(key, fromEnv);
    }

    for (const [key, value] of existing.entries()) {
      if (isUsable(value)) {
        process.env[key] = value;
      }
    }
  } catch (err) {
    if (process.env.NODE_ENV === 'production') {
      throw err;
    }
    console.warn('Supabase secret hydration atlandı veya bağlanılamadı, mevcut ortam değişkenleri kullanılacak.');
  } finally {
    validateSecrets();
  }
}
