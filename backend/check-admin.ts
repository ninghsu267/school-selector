import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'ninghsu267@qq.com';
  const adminPassword = 'imissMarcus1222!';

  // Check if admin exists
  const existingAdmin = await prisma.users.findUnique({
    where: { email: adminEmail },
  });

  if (existingAdmin) {
    console.log('Admin user exists:');
    console.log('ID:', existingAdmin.id);
    console.log('Email:', existingAdmin.email);
    console.log('Role:', existingAdmin.role);
    console.log('Active:', existingAdmin.isActive);

    // Test password
    const isValid = await bcrypt.compare(adminPassword, existingAdmin.passwordHash);
    console.log('Password valid:', isValid);
  } else {
    console.log('Admin user does not exist. Creating...');

    // Hash password
    const passwordHash = await bcrypt.hash(adminPassword, 12);

    // Create admin user
    const admin = await prisma.users.create({
      data: {
        email: adminEmail,
        passwordHash,
        role: 'admin',
        isActive: true,
      },
    });

    console.log('Admin user created:');
    console.log('ID:', admin.id);
    console.log('Email:', admin.email);
    console.log('Role:', admin.role);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
