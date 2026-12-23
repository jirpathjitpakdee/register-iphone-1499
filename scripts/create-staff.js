require("dotenv/config");
const { scryptSync, randomBytes } = require("node:crypto");
const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("@prisma/client");

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password.normalize("NFKC"), salt, 64).toString(
    "hex",
  );
  return `scrypt$${salt}$${derived}`;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is required. Add it to my-app/.env (see .env.example).",
    );
  }

  const username = (process.env.STAFF_USERNAME ?? "").trim().toLowerCase();
  const password = process.env.STAFF_PASSWORD ?? "";
  const name = (process.env.STAFF_NAME ?? username).trim().slice(0, 80);
  const role = (process.env.STAFF_ROLE ?? "STAFF").trim().toUpperCase();

  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw new Error(
      "STAFF_USERNAME must be 3-40 characters using a-z, 0-9, dot, underscore or dash.",
    );
  }
  if (password.length < 12) {
    throw new Error("STAFF_PASSWORD must be at least 12 characters long.");
  }
  if (role !== "STAFF" && role !== "ADMIN") {
    throw new Error('STAFF_ROLE must be either "STAFF" or "ADMIN".');
  }
  if (!name) {
    throw new Error("STAFF_NAME must not be empty.");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.staffUser.upsert({
      where: { username },
      update: {
        name,
        role,
        active: true,
        passwordHash: hashPassword(password),
      },
      create: {
        username,
        name,
        role,
        active: true,
        passwordHash: hashPassword(password),
      },
    });
    console.log(
      `Staff account "${username}" is ready (role: ${role}, name: ${name}).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  // Print only the safe message, never environment values.
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(message);
  process.exitCode = 1;
});
