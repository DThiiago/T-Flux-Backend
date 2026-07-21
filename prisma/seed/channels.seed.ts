import { Prisma } from '@prisma/client';

export async function seedChannels(tx: Prisma.TransactionClient) {
  const canais = [
    { slug: 'financeiro', titulo: 'Financeiro' },
    { slug: 'suporte-pos', titulo: 'Suporte POS' },
    { slug: 'comercial-supervisao', titulo: 'Comercial / Supervisão' },
    { slug: 'rh', titulo: 'RH' },
    { slug: 'comunicados', titulo: 'Comunicados' },
  ];

  console.log('Seeding Channels (Conversations)...');
  
  for (const canal of canais) {
    const exists = await tx.conversation.findUnique({
      where: { slug: canal.slug },
    });

    if (!exists) {
      await tx.conversation.create({
        data: {
          slug: canal.slug,
          titulo: canal.titulo,
          isGrupo: true,
        },
      });
    }
  }
}
