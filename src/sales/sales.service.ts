import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { FindSalesQueryDto } from './dto/find-sales-query.dto';
import { paginate } from '../common/helpers/paginate.helper';

@Injectable()
export class SalesService {
  private readonly logger = new Logger(SalesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: FindSalesQueryDto, userId: string, role: string) {
    const {
      page = 1,
      limit = 20,
      dataInicio,
      dataFim,
      operadorId,
      terminalId,
      status,
      origem,
    } = query;

    const where: any = {};

    // Segurança de escopo: Operador só lista o que ele mesmo vendeu
    if (role === 'OPERADOR') {
      where.userId = userId;
    } else if (operadorId) {
      where.userId = operadorId;
    }

    if (terminalId) where.terminalId = terminalId;
    if (status) where.status = status;
    if (origem) where.origem = origem;

    if (dataInicio && dataFim) {
      where.dataProcessamento = {
        gte: new Date(dataInicio),
        lte: new Date(dataFim),
      };
    }

    const result = await paginate(
      this.prisma.sale,
      where,
      { dataProcessamento: 'desc' },
      page,
      limit,
      {
        user: { select: { nome: true, matricula: true } },
        terminal: { select: { identificador: true, estabelecimento: true } },
      },
    );

    this.logger.log(`findAll: ${result.meta.total} sales, page ${page}`);
    return result;
  }

  async findOne(id: string, userId: string, role: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: { user: true, terminal: true },
    });

    if (!sale)
      throw new NotFoundException('Transação financeira não localizada.');

    // Bloqueio de segurança horizontal
    if (role === 'OPERADOR' && sale.userId !== userId) {
      throw new NotFoundException('Transação financeira não localizada.');
    }

    return sale;
  }
}
