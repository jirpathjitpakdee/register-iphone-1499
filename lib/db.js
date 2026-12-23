import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;


export function getDb() {
  if (globalForPrisma.registrationPrisma) {
    return globalForPrisma.registrationPrisma;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

  const adapter = new PrismaPg({ connectionString });
  
  const client = new PrismaClient({ adapter, log: [] });

  globalForPrisma.registrationPrisma = client;
  return client;
}
