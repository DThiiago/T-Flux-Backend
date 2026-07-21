import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';

export async function seedUsers(tx: Prisma.TransactionClient) {
  const passwordHash = await bcrypt.hash('123456', 10);

  const adminRole = await tx.role.findUnique({ where: { nome: 'ADMIN' } });
  const supervisorRole = await tx.role.findUnique({ where: { nome: 'SUPERVISOR' } });
  const operadorRole = await tx.role.findUnique({ where: { nome: 'OPERADOR' } });

  console.log('Seeding Users...');
  
  if (adminRole) {
    await tx.user.upsert({
      where: { email: 'admin@tflux.com' },
      update: {},
      create: {
        matricula: 'TFLUX-001',
        nome: 'Administrador T-FLUX',
        email: 'admin@tflux.com',
        senha: passwordHash,
        postoTrabalho: 'Matriz',
        roleId: adminRole.id,
      },
    });
  }
}
