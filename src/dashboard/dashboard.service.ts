import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TerminalsService } from '../terminals/terminals.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly terminalsService: TerminalsService,
  ) {}

  async calcularKpis(userId: string, role: string, ano?: string, mes?: string) {
    const filter: any = { status: 'FINALIZADO' };
    if (role === 'OPERADOR') filter.userId = userId;

    let startDate: Date;
    let endDate: Date;
    let prevStartDate: Date;
    let prevEndDate: Date;

    if (ano && mes) {
      startDate = new Date(`${ano}-${mes}-01T00:00:00.000Z`);
      endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);

      prevStartDate = new Date(startDate);
      prevStartDate.setMonth(prevStartDate.getMonth() - 1);
      prevEndDate = new Date(startDate);
    } else {
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

      prevStartDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      prevEndDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    filter.dataProcessamento = { gte: startDate, lt: endDate };

    const vendas = await this.prisma.sale.aggregate({
      _sum: { valor: true },
      _count: { id: true },
      _avg: { valor: true },
      where: filter,
    });

    // META: Vendas do mês anterior
    const prevFilter = {
      ...filter,
      dataProcessamento: { gte: prevStartDate, lt: prevEndDate },
    };
    const prevVendas = await this.prisma.sale.aggregate({
      _sum: { valor: true },
      where: prevFilter,
    });

    // Meta: Faturamento do mês anterior + 10%. Se for 0, estipula 5000 como base.
    const faturamentoPrevio = prevVendas._sum.valor || 0;
    const metaValor =
      faturamentoPrevio > 0
        ? parseFloat((faturamentoPrevio * 1.1).toFixed(2))
        : 5000;

    // FORMAS DE PAGAMENTO / ORIGEM
    const agrupamentoOrigem = await this.prisma.sale.groupBy({
      by: ['origem'],
      _sum: { valor: true },
      where: filter,
    });

    const coresMap: Record<string, string> = {
      POS: '#c5a059',
      LINK: '#e2be75',
      PIX: '#8a8a93',
      BOLETO: '#4a4b52',
    };

    const faturamentoTotal = vendas._sum.valor || 1; // previne div por 0
    const faturamentoFormas = agrupamentoOrigem
      .map((item) => ({
        nome: item.origem,
        valor: item._sum.valor || 0,
        percentual: parseFloat(
          (((item._sum.valor || 0) / faturamentoTotal) * 100).toFixed(1),
        ),
        cor: coresMap[item.origem] || '#ffffff',
      }))
      .sort((a, b) => b.valor - a.valor);

    // COLABORADORES
    let totalColaboradores = 0;
    if (role !== 'OPERADOR') {
      totalColaboradores = await this.prisma.user.count();
    }

    return {
      meuFaturamento: vendas._sum.valor || 0,
      minhasTransacoes: vendas._count.id || 0,
      ticketMedio: parseFloat((vendas._avg.valor || 0).toFixed(2)),
      metaValor,
      faturamentoFormas,
      totalColaboradores,
    };
  }

  async obterVendasRecentes(userId: string, role: string) {
    const filter: any = {};
    if (role === 'OPERADOR') filter.userId = userId;

    return this.prisma.sale.findMany({
      where: filter,
      take: 5,
      orderBy: { dataProcessamento: 'desc' },
      include: {
        terminal: { select: { identificador: true, estabelecimento: true } },
      },
    });
  }

  /**
   * Delega completamente para TerminalsService.getKPIs().
   * Nenhum cálculo duplicado aqui.
   */
  async obterStatusTerminais() {
    const kpis = await this.terminalsService.getKPIs();

    // Monta a lista de terminais para o Dashboard (GET /dashboard/terminals)
    const postos = await this.prisma.terminal.findMany({
      orderBy: { identificador: 'asc' },
      select: {
        identificador: true,
        estabelecimento: true,
        status: true,
        expedienteInicio: true,
        expedienteFim: true,
        merchantId: true,
        cidade: true,
        ultimaConexao: true,
      },
    });

    const statusMap: Record<string, string> = {
      ONLINE: 'Online',
      OFFLINE: 'Offline',
      MANUTENCAO: 'Manutenção',
      BLOQUEADO: 'Bloqueado',
      INATIVO: 'Inativo',
    };

    return {
      ...kpis,
      lista: postos.map((p) => ({
        identificador: p.identificador,
        terminal: p.estabelecimento || 'T-FLUX Terminal',
        status: statusMap[p.status] ?? p.status,
        expedienteInicio: p.expedienteInicio,
        expedienteFim: p.expedienteFim,
        merchantId: p.merchantId || '--',
        cidade: p.cidade,
        ultimaConexao: p.ultimaConexao,
      })),
    };
  }
}
