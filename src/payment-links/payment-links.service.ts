import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreatePaymentLinkDto } from './dto/create-payment-link.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { paginate, buildSearchWhere } from '../common/helpers/paginate.helper';

@Injectable()
export class PaymentLinksService {
  private readonly logger = new Logger(PaymentLinksService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePaymentLinkDto, userId: string) {
    const expiracaoEmDias = dto.expiracaoEmDias || 7;
    const expiracao = new Date();
    expiracao.setDate(expiracao.getDate() + expiracaoEmDias);

    const paymentLink = await this.prisma.paymentLink.create({
      data: {
        clienteNome: dto.clienteNome,
        emailNotificado: dto.emailNotificado,
        valor: dto.valor,
        formasPagamentoAceitas: dto.formasPagamentoAceitas ?? 'Cartão de crédito, Pix',
        parcelaFixa: dto.parcelaFixa ?? 1,
        redirecionamentoSucesso: dto.redirecionamentoSucesso ?? null,
        redirecionamentoExpirado: dto.redirecionamentoExpirado ?? null,
        expiracao,
        userId,
      },
      include: {
        user: { select: { id: true, nome: true, email: true } },
      },
    });

    this.logger.log(`PaymentLink criado: ${paymentLink.tokenUnico} por userId: ${userId}`);
    return paymentLink;
  }

  async findAll(query: PaginationDto, userId: string, role: string) {
    const { page = 1, limit = 20, search } = query;
    const where: any = {};

    if (role === 'OPERADOR') {
      where.userId = userId;
    }

    const searchWhere = buildSearchWhere(search, ['clienteNome', 'emailNotificado', 'tokenUnico']);
    if (searchWhere) Object.assign(where, searchWhere);

    return paginate(
      this.prisma.paymentLink,
      where,
      { createdAt: 'desc' },
      page,
      limit,
      { user: { select: { nome: true, email: true } } },
    );
  }

  async findOne(idOrToken: string) {
    const paymentLink = await this.prisma.paymentLink.findFirst({
      where: {
        OR: [{ id: idOrToken }, { tokenUnico: idOrToken }],
      },
      include: {
        user: { select: { id: true, nome: true, email: true } },
        historicoVisualizacoes: true,
      },
    });

    if (!paymentLink) {
      throw new NotFoundException('Link de pagamento não encontrado.');
    }

    return paymentLink;
  }

  async registerView(tokenUnico: string, ipAddress: string, userId?: string) {
    const paymentLink = await this.prisma.paymentLink.findUnique({
      where: { tokenUnico },
    });

    if (!paymentLink) {
      throw new NotFoundException('Link de pagamento não encontrado.');
    }

    // Incrementa contador de cliques
    await this.prisma.paymentLink.update({
      where: { tokenUnico },
      data: { cliques: { increment: 1 } },
    });

    // Registra no histórico se houver usuário autenticado
    if (userId) {
      await this.prisma.linkViewHistory.create({
        data: {
          paymentLinkId: paymentLink.id,
          userId,
          ipAddress,
        },
      });
    }

    return paymentLink;
  }

  async cancel(id: string, userId: string, role: string) {
    const paymentLink = await this.prisma.paymentLink.findUnique({ where: { id } });

    if (!paymentLink) {
      throw new NotFoundException('Link de pagamento não encontrado.');
    }

    if (role === 'OPERADOR' && paymentLink.userId !== userId) {
      throw new NotFoundException('Link de pagamento não encontrado.');
    }

    return this.prisma.paymentLink.update({
      where: { id },
      data: { status: 'Cancelado' },
    });
  }
}
