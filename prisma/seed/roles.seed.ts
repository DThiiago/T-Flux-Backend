import { Prisma } from '@prisma/client';

export async function seedRoles(tx: Prisma.TransactionClient) {
  const roles = [
    { nome: 'ADMIN', descricao: 'Administrador do Sistema' },
    { nome: 'SUPERVISOR', descricao: 'Supervisor de Equipe e Comercial' },
    { nome: 'OPERADOR', descricao: 'Operador de Sistema' },
    { nome: 'FINANCEIRO', descricao: 'Equipe Financeira' },
    { nome: 'RH', descricao: 'Recursos Humanos' },
  ];

  console.log('Seeding Roles...');
  for (const role of roles) {
    await tx.role.upsert({
      where: { nome: role.nome },
      update: {},
      create: role,
    });
  }

  // Get Admin role and all permissions
  const adminRole = await tx.role.findUnique({ where: { nome: 'ADMIN' } });
  const allPermissions = await tx.permission.findMany();

  // Define per-role permissions
  const rolePermissionsMap = {
    'ADMIN': allPermissions.map(p => p.slug),
    'SUPERVISOR': [
      'dashboard.view', 'sales.view', 'sales.edit', 'tickets.create', 
      'tickets.edit', 'tickets.close', 'chat.view', 'chat.send', 
      'chat.comunicados.write', 'manuals.view', 'manuals.edit', 
      'training.manage', 'users.manage', 'reports.export', 'terminals.view',
      'finance.view', 'simulation.view'
    ],
    'OPERADOR': [
      'dashboard.view', 'sales.view', 'tickets.create', 'chat.view', 
      'chat.send', 'manuals.view', 'simulation.view', 'training.manage'
    ],
    'FINANCEIRO': [
      'dashboard.view', 'finance.view', 'finance.edit', 'reports.export', 'chat.view', 'chat.send', 'simulation.view'
    ],
    'RH': [
      'dashboard.view', 'users.manage', 'training.manage', 'chat.view', 'chat.send'
    ]
  };

  for (const [roleName, slugs] of Object.entries(rolePermissionsMap)) {
    const role = await tx.role.findUnique({ where: { nome: roleName } });
    if (!role) continue;

    for (const slug of slugs) {
      const perm = allPermissions.find(p => p.slug === slug || p.slug.startsWith(slug));
      if (!perm) continue;

      await tx.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: perm.id,
        },
      });
    }
  }
}

