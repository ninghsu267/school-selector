import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const applications = await prisma.applications.findMany();
  console.log('Total applications:', applications.length);
  console.log('Applications:', JSON.stringify(applications, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
