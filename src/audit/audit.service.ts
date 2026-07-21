import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(data: {
    userId?: string | null;
    action: string;
    endpoint: string;
    ip: string;
    payload?: Record<string, any>;
    resultado?: Record<string, any>;
  }): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: data.userId ?? null,
          method: data.action.split(' ')[0] || 'UNKNOWN',
          endpoint: data.endpoint,
          ip: data.ip,
          payload: data.payload ?? {},
          responseStatus: data.resultado?.status ?? 200,
          executionTime: data.resultado?.duration ?? 0,
        },
      });
    } catch (err) {
      this.logger.error('Failed to persist AuditLog', err?.message);
    }
  }

  async findAll(page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { nome: true, email: true } } },
      }),
      this.prisma.auditLog.count(),
    ]);
    return {
      data,
      meta: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }
}
