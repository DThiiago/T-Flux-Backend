const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const comercialRole = await prisma.role.findUnique({ where: { nome: 'COMERCIAL' } });
  if (comercialRole) {
    const supervisorRole = await prisma.role.findUnique({ where: { nome: 'SUPERVISOR' } });
    if (supervisorRole) {
      await prisma.user.updateMany({ 
        where: { roleId: comercialRole.id }, 
        data: { roleId: supervisorRole.id } 
      });
    }
    await prisma.rolePermission.deleteMany({ where: { roleId: comercialRole.id } });
    await prisma.role.delete({ where: { id: comercialRole.id } });
    console.log('Role COMERCIAL removed and users migrated to SUPERVISOR');
  } else {
    console.log('Role COMERCIAL already removed');
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
