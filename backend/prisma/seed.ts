import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const ROLES = [
  { name: 'SUPER_ADMIN', description: 'System Super Administrator with full system control' },
  { name: 'ADMIN', description: 'Hospital Administrator managing daily operations' },
  { name: 'DOCTOR', description: 'Medical Professional / Practitioner' },
  { name: 'PATIENT', description: 'Hospital Patient / User' },
  { name: 'RECEPTIONIST', description: 'Front desk receptionist managing patient check-in & appointments' },
  { name: 'ACCOUNTANT', description: 'Financial & Billing Officer' },
  { name: 'PHARMACIST', description: 'Pharmacy Manager & Medication Dispenser' },
  { name: 'LAB_STAFF', description: 'Laboratory Technician & Test Reporter' },
  { name: 'INVENTORY_STAFF', description: 'Hospital Inventory & Medical Supply Manager' },
];

const DEFAULT_DEPARTMENTS = [
  { name: 'Cardiology', description: 'Heart and Cardiovascular Care' },
  { name: 'Neurology', description: 'Brain and Nervous System Care' },
  { name: 'Orthopedics', description: 'Bones and Joint Surgery' },
  { name: 'Pediatrics', description: 'Child and Infant Care' },
  { name: 'General Medicine', description: 'General Health Diagnostics' },
];

async function main() {
  console.log('🌱 Starting Prisma database seed...');

  // 1. Seed Roles
  const createdRoles: Record<string, string> = {};
  for (const roleData of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: roleData.name },
      update: { description: roleData.description },
      create: roleData,
    });
    createdRoles[role.name] = role.id;
    console.log(`✅ Role seeded: ${role.name}`);
  }

  // 2. Seed Departments
  for (const deptData of DEFAULT_DEPARTMENTS) {
    await prisma.department.upsert({
      where: { name: deptData.name },
      update: { description: deptData.description },
      create: deptData,
    });
    console.log(`✅ Department seeded: ${deptData.name}`);
  }

  // 3. Seed Super Admin User
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL || 'admin@sanjeevni.com';
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdminPass123!';
  const passwordHash = await bcrypt.hash(superAdminPassword, 10);

  const superAdminRole = createdRoles['SUPER_ADMIN'];

  const superAdminUser = await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: {
      passwordHash,
      roleId: superAdminRole,
    },
    create: {
      firstName: process.env.SUPER_ADMIN_FIRST_NAME || 'Super',
      lastName: process.env.SUPER_ADMIN_LAST_NAME || 'Admin',
      email: superAdminEmail,
      phone: process.env.SUPER_ADMIN_PHONE || '+919876543210',
      passwordHash,
      roleId: superAdminRole,
      isActive: true,
    },
  });

  console.log(`🚀 Super Admin user created/updated: ${superAdminUser.email}`);
  console.log('🎉 Database seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
