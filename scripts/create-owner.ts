import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  let name = process.env.OWNER_NAME;
  let email = process.env.OWNER_EMAIL;
  let password = process.env.OWNER_PASSWORD;

  if (!email || !password) {
    // Prefer: create-owner "Full Name" email password
    // Also accept: create-owner email password  (name defaults)
    if (args.length >= 3) {
      password = args[args.length - 1];
      email = args[args.length - 2];
      name = args.slice(0, -2).join(" ") || "Business Owner";
    } else if (args.length === 2) {
      email = args[0];
      password = args[1];
      name = name || "Business Owner";
    }
  }

  name = name || "Business Owner";

  if (!email || !password) {
    console.error(
      "Usage: npm run create-owner -- \"Owner Name\" owner@example.com StrongPassword123",
    );
    console.error("Or set OWNER_NAME, OWNER_EMAIL, OWNER_PASSWORD env vars.");
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: { name, passwordHash },
    create: {
      name,
      email: email.toLowerCase(),
      passwordHash,
      settings: {
        create: {
          selectedLanguage: "en",
          selectedVoiceId: process.env.UPLIFT_DEFAULT_VOICE_ID || "helpdesk-agent",
          businessName: name,
        },
      },
    },
  });

  console.log(`Owner ready: ${user.email} (${user.id})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
