import { Prisma } from '@prisma/client';

export async function seedPermissions(tx: Prisma.TransactionClient) {
  const permissions = [
    { slug: 'dashboard.view', descricao: 'Visualizar Dashboard' },
    { slug: 'dashboard.edit', descricao: 'Editar configurações do Dashboard' },
    { slug: 'sales.view', descricao: 'Visualizar Vendas' },
    { slug: 'sales.edit', descricao: 'Editar/Reembolsar Vendas' },
    { slug: 'tickets.create', descricao: 'Criar Tickets' },
    { slug: 'tickets.edit', descricao: 'Editar Tickets' },
    { slug: 'tickets.close', descricao: 'Fechar Tickets' },
    { slug: 'chat.view', descricao: 'Visualizar Chat' },
    { slug: 'chat.send', descricao: 'Enviar Mensagens no Chat' },
    { slug: 'chat.comunicados.write', descricao: 'Publicar no canal de Comunicados' },
    { slug: 'manuals.view', descricao: 'Acessar Manuais' },
    { slug: 'manuals.edit', descricao: 'Gerenciar Manuais' },
    { slug: 'training.manage', descricao: 'Gerenciar Treinamentos' },
    { slug: 'users.manage', descricao: 'Gerenciar Usuários e Roles' },
    { slug: 'reports.export', descricao: 'Exportar Relatórios' },
    { slug: 'terminals.view', descricao: 'Visualizar Terminais' },
    { slug: 'terminals.manage', descricao: 'Gerenciar Terminais' },
    { slug: 'finance.view', descricao: 'Visualizar Financeiro' },
    { slug: 'finance.edit', descricao: 'Gerenciar Financeiro' },
    { slug: 'simulation.view', descricao: 'Acessar Simulação' },
    { slug: 'settings.manage', descricao: 'Gerenciar Configurações Gerais' }
  ];

  console.log('Seeding Permissions...');
  for (const perm of permissions) {
    await tx.permission.upsert({
      where: { slug: perm.slug },
      update: {},
      create: perm,
    });
  }
}
