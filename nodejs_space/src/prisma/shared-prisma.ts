import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  __pusenaSharedPrisma?: PrismaClient;
};

/**
 * Singleton PrismaClient cached on globalThis so serverless secret hydration
 * and cold-start helpers reuse one warm connection pool instead of spinning up
 * and tearing down a second client on every Lambda boot.
 */
export function getSharedPrisma(): PrismaClient {
  if (!globalForPrisma.__pusenaSharedPrisma) {
    globalForPrisma.__pusenaSharedPrisma = new PrismaClient();
  }
  return globalForPrisma.__pusenaSharedPrisma;
}
