import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { EmitNotificationDto } from '../dto/emit-notification.dto';
import { paginate } from '../../common/helpers/paginate.helper';

/**
 * NotificationService — central única de notificações.
 *
 * Responsabilidades:
 * 1. Persistir notificação na tabela Notification (sempre)
 * 2. Emitir via WebSocket para o usuário conectado (quando gateway disponível)
 * 3. Suporte a email via MailService (injetável nas próximas sprints)
 *
 * Integração futura:
 * - Chat (Sprint 7.8): emit('nova_mensagem', ...)
 * - Tickets (Sprint 7.8): emit('ticket_atualizado', ...)
 * - Alertas POS (Sprint 7.7): emit('alerta_pos', ...)
 */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  // Gateway WebSocket injetado opcionalmente para evitar dependência circular
  private gateway: any = null;

  constructor(private readonly prisma: PrismaService) {}

  /** Registra o gateway WebSocket (chamado no OnModuleInit do gateway) */
  setGateway(gateway: any) {
    this.gateway = gateway;
  }

  /**
   * Emite uma notificação:
   * 1. Persiste no banco
   * 2. Envia via WebSocket se o usuário estiver conectado
   */
  async emit(dto: EmitNotificationDto): Promise<void> {
    const { userId, tipo, titulo, mensagem, link, urgente = false } = dto;

    // 1. Persistir
    const notification = await this.prisma.notification.create({
      data: {
        userId,
        titulo,
        mensagem,
        prioridade: urgente ? 'CRITICO' : 'INFO',
      },
    });

    this.logger.log(
      `Notification emitted [${tipo}] → user:${userId} "${titulo}"`,
    );

    // 2. WebSocket push (se gateway registrado)
    if (this.gateway?.server) {
      this.gateway.server.to(`user:${userId}`).emit('notification', {
        id: notification.id,
        tipo,
        titulo,
        mensagem,
        link,
        urgente,
        createdAt: notification.createdAt,
      });
    }
  }

  /** Lista notificações do usuário (paginada) */
  async findAll(userId: string, page = 1, limit = 20) {
    return paginate(
      this.prisma.notification,
      { userId },
      { createdAt: 'desc' },
      page,
      limit,
    );
  }

  /** Marca uma notificação como lida */
  async markRead(id: string, userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { lida: true },
    });
  }

  /** Marca todas as notificações do usuário como lidas */
  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, lida: false },
      data: { lida: true },
    });
    this.logger.log(`All notifications marked read for user:${userId}`);
  }

  /** Conta não lidas */
  async countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, lida: false } });
  }
}
