import { PrismaClient } from '@prisma/client';
import { seedRoles } from './seed/roles.seed';
import { seedPermissions } from './seed/permissions.seed';
import { seedUsers } from './seed/users.seed';
import { seedChannels } from './seed/channels.seed';
import { seedTerminals } from './seed/terminals.seed';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Start seeding...');

  await prisma.$transaction(async (tx) => {
    await seedPermissions(tx);
    await seedRoles(tx);
    await seedUsers(tx);
    await seedChannels(tx);
    // await seedTerminals(tx); // Mock data removido conforme solicitado para produção
  });

  console.log('✅ Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
