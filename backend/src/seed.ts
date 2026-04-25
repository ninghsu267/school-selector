import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  // Create admin user
  const adminEmail = 'ninghsu267@qq.com';
  const existingAdmin = await prisma.users.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('imissMarcus1222!', 12);
    await prisma.users.create({
      data: {
        email: adminEmail,
        passwordHash,
        role: 'admin',
        isActive: true,
        updatedAt: new Date(),
      },
    });
    console.log('✓ Admin user created');
  } else {
    console.log('✓ Admin user already exists');
  }

  // Import schools from JSON
  const schoolsPath = '/Users/cipher/Documents/02 Personal/冬冬转校/school-selector/public/data/schools.json';
  if (fs.existsSync(schoolsPath)) {
    const schoolsData = JSON.parse(fs.readFileSync(schoolsPath, 'utf-8'));

    // Clear existing schools
    await prisma.schools.deleteMany({});

    // Insert schools with snake_case field names
    const schools = schoolsData.map((school: any) => ({
      id: school.id,
      name: school.name || '',
      type: school.type || null,
      band: school.band || null,
      tuition: school.tuition || null,
      language: school.language || null,
      district: school.district || null,
      gender: school.gender || null,
      instruction_mode: school.instructionMode || school.instruction_mode || null,
      address: school.address || null,
      phone: school.phone || null,
      email: school.email || null,
      website: school.website || null,
      open_status: school.openStatus || school.open_status || null,
      transfer_time: school.transferTime || school.transfer_time || null,
      description: school.description || null,
      language_policy: school.languagePolicy || school.language_policy || null,
      philosophy: school.philosophy || null,
      updatedAt: new Date(),
    }));

    await prisma.schools.createMany({ data: schools });
    console.log(`✓ Imported ${schools.length} schools`);
  } else {
    console.log('⚠ Schools JSON not found at', schoolsPath);
  }

  console.log('Seed completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
