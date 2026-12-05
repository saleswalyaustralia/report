import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("123456", 10);

  // 1. Admin Account (Aap)
  const admin = await prisma.user.upsert({
    where: { email: "admin@saleswaly.com" },
    update: {},
    create: {
      name: "Umair (Admin)",
      email: "admin@saleswaly.com",
      password,
      role: "ADMIN",
      isApproved: true,
    },
  });

  // 2. Demo Client
  const client = await prisma.client.create({
    data: {
      name: "Odin Motors",
      website: "https://odinmotors.com.au",
      activeServices: "WEB_DEV,SEO,PAID_ADS,SOCIAL_MEDIA",
    },
  });

  // 3. Client Login Account
  await prisma.user.upsert({
    where: { email: "client@odinmotors.com" },
    update: {},
    create: {
      name: "Odin Motors Team",
      email: "client@odinmotors.com",
      password,
      role: "CLIENT",
      isApproved: true,
      clientId: client.id,
    },
  });

  // 4. Employees (Alag-alag Department Roles ke saath)
  const webDev = await prisma.user.upsert({
    where: { email: "dev@saleswaly.com" },
    update: {},
    create: {
      name: "Ali (Web Developer)",
      email: "dev@saleswaly.com",
      password,
      role: "EMPLOYEE",
      department: "WEB_DEV",
      isApproved: true,
    },
  });

  const seoSpec = await prisma.user.upsert({
    where: { email: "seo@saleswaly.com" },
    update: {},
    create: {
      name: "Sara (SEO Specialist)",
      email: "seo@saleswaly.com",
      password,
      role: "EMPLOYEE",
      department: "SEO",
      isApproved: true,
    },
  });

  const adsMgr = await prisma.user.upsert({
    where: { email: "ads@saleswaly.com" },
    update: {},
    create: {
      name: "Hamza (Ads Manager)",
      email: "ads@saleswaly.com",
      password,
      role: "EMPLOYEE",
      department: "PAID_ADS",
      isApproved: true,
    },
  });

  const socialMgr = await prisma.user.upsert({
    where: { email: "social@saleswaly.com" },
    update: {},
    create: {
      name: "Ayesha (Social Media)",
      email: "social@saleswaly.com",
      password,
      role: "EMPLOYEE",
      department: "SOCIAL_MEDIA",
      isApproved: true,
    },
  });

  // 5. Employees ko Client Assign Karein
  const assignments = [
    { userId: webDev.id, clientId: client.id, department: "WEB_DEV" },
    { userId: seoSpec.id, clientId: client.id, department: "SEO" },
    { userId: adsMgr.id, clientId: client.id, department: "PAID_ADS" },
    { userId: socialMgr.id, clientId: client.id, department: "SOCIAL_MEDIA" },
  ];

  for (const a of assignments) {
    await prisma.clientAssignment.upsert({
      where: {
        userId_clientId_department: {
          userId: a.userId,
          clientId: a.clientId,
          department: a.department,
        },
      },
      update: {},
      create: a,
    });
  }

  console.log("✅ Seed data successfully inserted!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });