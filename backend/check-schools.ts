import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const schools = await prisma.schools.findMany({
    take: 5,
    select: { id: true, name: true }
  });
  console.log('Total schools:', await prisma.schools.count());
  console.log('Sample schools:', JSON.stringify(schools, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
