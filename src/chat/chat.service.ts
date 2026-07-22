import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ChatService implements OnModuleInit {
  private readonly logger = new Logger(ChatService.name);

  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    this.logger.log('Checking corporate chat channels...');
    const canais = [
      { slug: 'financeiro', titulo: 'Financeiro' },
      { slug: 'suporte-pos', titulo: 'Suporte POS' },
      { slug: 'comercial-supervisao', titulo: 'Comercial / Supervisão' },
      { slug: 'rh', titulo: 'RH' },
      { slug: 'comunicados', titulo: 'Comunicados' },
    ];

    for (const canal of canais) {
      const exists = await this.prisma.conversation.findUnique({
        where: { slug: canal.slug },
      });

      if (!exists) {
        await this.prisma.conversation.create({
          data: {
            slug: canal.slug,
            titulo: canal.titulo,
            isGrupo: true,
          },
        });
        this.logger.log(`Created chat channel: ${canal.titulo}`);
      }
    }
  }

  async getChannelsForUser() {
    // Retorna todos os canais corporativos (isGrupo = true)
    return this.prisma.conversation.findMany({
      where: { isGrupo: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async saveMessage(
    authorId: string,
    channelId: string,
    conteudo: string,
    isWhisper = false,
    destinatarioExclusivo?: string,
  ) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: channelId },
    });

    if (!conversation) throw new NotFoundException('Canal não encontrado.');

    // Se for o canal de comunicados, verifica a permissão
    if (conversation.slug === 'comunicados') {
      const user = await this.prisma.user.findUnique({
        where: { id: authorId },
        include: {
          role: {
            include: {
              permissions: {
                include: { permission: true },
              },
            },
          },
        },
      });

      const userPermissions =
        user?.role?.permissions.map((p) => p.permission.slug) || [];
      if (!userPermissions.includes('chat.comunicados.write')) {
        throw new ForbiddenException(
          'Apenas supervisores e administradores podem publicar comunicados.',
        );
      }
    }

    return this.prisma.message.create({
      data: {
        texto: conteudo,
        isWhisper: isWhisper,
        destinatarioExclusivo: destinatarioExclusivo,
        conversationId: channelId,
        userId: authorId,
      },
      include: {
        user: {
          select: { id: true, nome: true, email: true, avatarUrl: true },
        },
        attachments: true,
      },
    });
  }

  async getChannelMessages(channelId: string, page = 1, limit = 50) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: channelId },
    });

    if (!conversation) throw new NotFoundException('Canal não encontrado.');

    return this.prisma.message.findMany({
      where: { conversationId: channelId },
      orderBy: { data: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: { id: true, nome: true, email: true, avatarUrl: true },
        },
        attachments: true,
      },
    });
  }

  async markMessageAsRead(messageId: string, userId: string) {
    try {
      const exists = await this.prisma.messageRead.findFirst({
        where: { messageId, userId },
      });

      if (!exists) {
        await this.prisma.messageRead.create({
          data: {
            messageId,
            userId,
          },
        });
      }
    } catch (error: any) {
      // Ignore unique constraint / race condition errors safely
    }
  }
}
