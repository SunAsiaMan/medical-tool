import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../user/user.entity';
import { Role } from '../user/role.entity';
import { UserRole } from '../user/user-role.entity';

// Load .env from the server package root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEFAULT_TENANT = '00000000-0000-0000-0000-000000000001';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'medical_formula',
  entities: [User, Role, UserRole],
  synchronize: false,
  logging: false,
});

const ROLES = [
  { role_code: 'super_admin', role_name: '系统管理员' },
  { role_code: 'content_admin', role_name: '内容管理员' },
  { role_code: 'content_editor', role_name: '内容编辑' },
  { role_code: 'auditor', role_name: '审计人员' },
  { role_code: 'doctor', role_name: '医生' },
];

async function seed() {
  console.log('Initializing database connection...');
  await AppDataSource.initialize();
  console.log('Connected to database.');

  const roleRepo = AppDataSource.getRepository(Role);
  const userRepo = AppDataSource.getRepository(User);
  const userRoleRepo = AppDataSource.getRepository(UserRole);

  // ── Step 1: Seed roles ────────────────────────────────────────────
  console.log('\n── Seeding roles ──');
  const roleMap: Record<string, string> = {};

  for (const { role_code, role_name } of ROLES) {
    const existing = await roleRepo.findOne({
      where: { role_code, tenant_id: DEFAULT_TENANT },
    });
    if (existing) {
      console.log(`  [SKIP] Role "${role_code}" already exists.`);
      roleMap[role_code] = existing.role_id;
    } else {
      const newRole = roleRepo.create({
        tenant_id: DEFAULT_TENANT,
        role_name,
        role_code,
      });
      const saved = await roleRepo.save(newRole);
      console.log(`  [OK] Created role: ${role_code} (${role_name})`);
      roleMap[role_code] = saved.role_id;
    }
  }

  // ── Step 2: Seed admin user ───────────────────────────────────────
  console.log('\n── Seeding admin user ──');

  let adminUserId: string;
  const existingAdmin = await userRepo.findOne({
    where: { username: 'admin', tenant_id: DEFAULT_TENANT },
  });

  if (existingAdmin) {
    console.log('  [SKIP] Admin user "admin" already exists.');
    adminUserId = existingAdmin.user_id;
  } else {
    const passwordHash = await bcrypt.hash('admin123', 10);
    const newUser = userRepo.create({
      tenant_id: DEFAULT_TENANT,
      username: 'admin',
      password_hash: passwordHash,
      user_type: 4, // super_admin
      real_name: '系统管理员',
    });
    const saved = await userRepo.save(newUser);
    console.log('  [OK] Created admin user: admin (user_type=4, super_admin)');
    adminUserId = saved.user_id;
  }

  // ── Step 3: Link admin to super_admin role ────────────────────────
  console.log('\n── Linking admin to roles ──');

  const superAdminRoleId = roleMap['super_admin'];
  if (!superAdminRoleId) {
    console.error('  [ERROR] super_admin role not found — cannot link admin user.');
    process.exit(1);
  }

  const existingLink = await userRoleRepo.findOne({
    where: { user_id: adminUserId, role_id: superAdminRoleId },
  });

  if (existingLink) {
    console.log('  [SKIP] Admin already linked to super_admin role.');
  } else {
    const link = userRoleRepo.create({
      user_id: adminUserId,
      role_id: superAdminRoleId,
    });
    await userRoleRepo.save(link);
    console.log('  [OK] Linked admin user to super_admin role.');
  }

  console.log('\nSeed completed successfully!');
  await AppDataSource.destroy();
}

seed().catch((err: unknown) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
