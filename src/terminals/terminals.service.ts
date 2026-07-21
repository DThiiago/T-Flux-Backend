import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TerminalStatus, TerminalEventType } from '@prisma/client';

// ============================================================
// Versão mínima de firmware considerada "atualizada"
// Terminais abaixo disso aparecem em /alerts como desatualizados
// ============================================================
const FIRMWARE_MIN_VERSION = '4.0.0';

function firmwareIsOutdated(version: string | null): boolean {
  if (!version) return true;
  const parse = (v: string) => v.split('.').map(Number);
  const [mA, mB, mC] = parse(FIRMWARE_MIN_VERSION);
  const [vA, vB, vC] = parse(version);
  if (vA !== mA) return vA < mA;
  if (vB !== mB) return vB < mB;
  return vC < mC;
}

@Injectable()
export class TerminalsService {
  constructor(private readonly prisma: PrismaService) {}

  // ============================================================
  // MAP: Prisma model → frontend-safe object
  // ============================================================
  private mapToFrontendFormat(
    terminal: any,
    todaySales: number,
    lastSale: any,
  ) {
    const formatter = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

    const statusMap: Record<TerminalStatus, string> = {
      ONLINE: 'Online',
      OFFLINE: 'Offline',
      MANUTENCAO: 'Manutenção',
      BLOQUEADO: 'Bloqueado',
      INATIVO: 'Inativo',
    };

    const eventoMap: Partial<Record<TerminalEventType, string>> = {
      ONLINE: 'Terminal Online',
      OFFLINE: 'Terminal Offline',
      MANUTENCAO: 'Enviado para Manutenção',
      HEARTBEAT: 'Heartbeat Recebido',
      ERRO: 'Erro Detectado',
      REINICIALIZACAO: 'Reinicialização',
      BLOQUEIO: 'Terminal Bloqueado',
      DESBLOQUEIO: 'Terminal Desbloqueado',
      ALTERACAO_MANUAL: 'Alteração Manual',
      FIRMWARE_ATUALIZADO: 'Firmware Atualizado',
      CONFIGURACAO_ALTERADA: 'Configuração Alterada',
    };

    const formatDate = (date: Date | null) => {
      if (!date) return '--/--/---- --:--';
      const pad = (n: number) => n.toString().padStart(2, '0');
      return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    };

    return {
      id: terminal.identificador,
      terminal: terminal.estabelecimento || 'T-FLUX Terminal',
      unit: terminal.cidade || 'Matriz',
      manager: terminal.merchantId || '--',
      serial: terminal.serialNumber,
      model: terminal.modelo,
      fabricante: terminal.fabricante,
      patrimonio: terminal.patrimonio,

      estabelecimento: terminal.estabelecimento,
      merchantId: terminal.merchantId,
      cidade: terminal.cidade,
      estado: terminal.estado,
      endereco: terminal.endereco,

      operator: terminal.chipOperadora,
      chip: terminal.chipNumero,

      signal: terminal.nivelSinal ?? 0,
      battery: terminal.nivelBateria ?? 0,
      ip: terminal.ipAddress,
      mac: terminal.macAddress,
      imei: terminal.imei,
      iccid: terminal.iccid,

      availability: 99.98,

      status: statusMap[terminal.status as TerminalStatus] ?? 'Offline',
      firmware: terminal.firmwareVersion,
      version: terminal.appVersion,
      temperatura: terminal.temperatura,

      location: terminal.localizacao,
      latitude: terminal.latitude,
      longitude: terminal.longitude,

      observations: terminal.observacoes,
      expedienteInicio: terminal.expedienteInicio,
      expedienteFim: terminal.expedienteFim,

      lastConnection: formatDate(terminal.ultimaConexao),
      deletedAt: terminal.deletedAt ? formatDate(terminal.deletedAt) : null,

      lastSale: lastSale
        ? formatDate(lastSale.dataProcessamento)
        : '--/--/---- --:--',
      lastSaleValue: lastSale ? formatter.format(lastSale.valor) : 'R$ 0,00',
      salesToday: todaySales,

      history: (terminal.historico ?? [])
        .map((h: any) => ({
          hour: formatDate(h.createdAt),
          event: eventoMap[h.evento as TerminalEventType] ?? h.evento,
          descricao: h.descricao,
        }))
        .reverse(),
    };
  }

  // ============================================================
  // LIST — com filtros completos e paginação futura
  // ============================================================
  async findAll(filters?: {
    status?: string;
    operadora?: string;
    modelo?: string;
    search?: string;
    fabricante?: string;
    merchantId?: string;
    cidade?: string;
    estado?: string;
    firmwareVersion?: string;
    page?: number;
    limit?: number;
  }) {
    const where: any = {};

    if (filters?.status && filters.status !== 'Todos') {
      const revMap: Record<string, TerminalStatus> = {
        Online: TerminalStatus.ONLINE,
        Offline: TerminalStatus.OFFLINE,
        Manutenção: TerminalStatus.MANUTENCAO,
        Bloqueado: TerminalStatus.BLOQUEADO,
        Inativo: TerminalStatus.INATIVO,
      };
      where.status =
        revMap[filters.status] ?? (filters.status as TerminalStatus);
    }

    if (filters?.operadora && filters.operadora !== 'Todos')
      where.chipOperadora = { equals: filters.operadora, mode: 'insensitive' };
    if (filters?.modelo && filters.modelo !== 'Todos')
      where.modelo = { equals: filters.modelo, mode: 'insensitive' };
    if (filters?.fabricante && filters.fabricante !== 'Todos')
      where.fabricante = { equals: filters.fabricante, mode: 'insensitive' };
    if (filters?.cidade && filters.cidade !== 'Todos')
      where.cidade = { equals: filters.cidade, mode: 'insensitive' };
    if (filters?.estado && filters.estado !== 'Todos')
      where.estado = { equals: filters.estado, mode: 'insensitive' };
    if (filters?.merchantId)
      where.merchantId = { equals: filters.merchantId, mode: 'insensitive' };
    if (filters?.firmwareVersion)
      where.firmwareVersion = {
        equals: filters.firmwareVersion,
        mode: 'insensitive',
      };

    if (filters?.search) {
      const term = filters.search.trim();
      if (term) {
        where.OR = [
          { identificador: { contains: term, mode: 'insensitive' } },
          { estabelecimento: { contains: term, mode: 'insensitive' } },
          { serialNumber: { contains: term, mode: 'insensitive' } },
          { cidade: { contains: term, mode: 'insensitive' } },
          { merchantId: { contains: term, mode: 'insensitive' } },
        ];
      }
    }

    const page = filters?.page ?? 1;
    const limit = filters?.limit ?? 100;
    const skip = (page - 1) * limit;

    const [terminals, total] = await Promise.all([
      this.prisma.terminal.findMany({
        where,
        skip,
        take: limit,
        orderBy: { identificador: 'asc' },
        include: { historico: { orderBy: { createdAt: 'desc' }, take: 5 } },
      }),
      this.prisma.terminal.count({ where }),
    ]);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const result = [];
    for (const term of terminals) {
      const [todaySales, lastSale] = await Promise.all([
        this.prisma.sale.count({
          where: {
            terminalId: term.id,
            dataProcessamento: { gte: startOfDay },
          },
        }),
        this.prisma.sale.findFirst({
          where: { terminalId: term.id },
          orderBy: { dataProcessamento: 'desc' },
        }),
      ]);
      result.push(this.mapToFrontendFormat(term, todaySales, lastSale));
    }

    return { data: result, total, page, limit };
  }

  // ============================================================
  // FIND ONE
  // ============================================================
  async findOne(id: string) {
    const terminal = await this.prisma.terminal.findUnique({
      where: { identificador: id },
      include: { historico: { orderBy: { createdAt: 'desc' }, take: 20 } },
    });
    if (!terminal) throw new NotFoundException('Terminal não encontrado.');

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [todaySales, lastSale] = await Promise.all([
      this.prisma.sale.count({
        where: {
          terminalId: terminal.id,
          dataProcessamento: { gte: startOfDay },
        },
      }),
      this.prisma.sale.findFirst({
        where: { terminalId: terminal.id },
        orderBy: { dataProcessamento: 'desc' },
      }),
    ]);

    return this.mapToFrontendFormat(terminal, todaySales, lastSale);
  }

  // ============================================================
  // GET KPIs — reutilizado pelo DashboardService
  // ============================================================
  async getKPIs() {
    const terminais = await this.prisma.terminal.findMany({
      select: {
        status: true,
        nivelSinal: true,
        nivelBateria: true,
        ultimaConexao: true,
      },
    });

    const count = (s: TerminalStatus) =>
      terminais.filter((t) => t.status === s).length;

    const terminaisOnline = count(TerminalStatus.ONLINE);
    const terminaisOffline = count(TerminalStatus.OFFLINE);
    const emManutencao = count(TerminalStatus.MANUTENCAO);
    const bloqueados = count(TerminalStatus.BLOQUEADO);
    const inativos = count(TerminalStatus.INATIVO);
    const totalEquipamentos = terminais.length;

    const ativos = terminais.filter((t) => t.status !== TerminalStatus.INATIVO);

    const sinalMedio =
      ativos.length > 0
        ? parseFloat(
            (
              ativos.reduce((s, t) => s + (t.nivelSinal ?? 0), 0) /
              ativos.length
            ).toFixed(1),
          )
        : 0;
    const bateriaMedia =
      ativos.length > 0
        ? parseFloat(
            (
              ativos.reduce((s, t) => s + (t.nivelBateria ?? 0), 0) /
              ativos.length
            ).toFixed(1),
          )
        : 0;
    const totalAlertas = terminais.filter(
      (t) =>
        t.status !== TerminalStatus.ONLINE ||
        (t.nivelBateria ?? 100) < 30 ||
        (t.nivelSinal ?? 5) < 2,
    ).length;

    const connections = terminais
      .filter((t) => t.ultimaConexao)
      .map((t) => t.ultimaConexao!.getTime());
    let ultimaComunicacao = '--/--/---- --:--';
    if (connections.length > 0) {
      const d = new Date(Math.max(...connections));
      const pad = (n: number) => n.toString().padStart(2, '0');
      ultimaComunicacao = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    return {
      terminaisOnline,
      terminaisOffline,
      emManutencao,
      bloqueados,
      inativos,
      totalEquipamentos,
      sinalMedio,
      bateriaMedia,
      totalAlertas,
      ultimaComunicacao,
    };
  }

  // ============================================================
  // GET STATISTICS — endpoint futuro para dashboards analíticos
  // ============================================================
  async getStatistics() {
    const terminais = await this.prisma.terminal.findMany({
      select: {
        status: true,
        nivelSinal: true,
        nivelBateria: true,
        ultimaConexao: true,
        chipOperadora: true,
        fabricante: true,
      },
    });

    const ativos = terminais.filter((t) => t.status !== TerminalStatus.INATIVO);

    // Médias
    const mediaBateria =
      ativos.length > 0
        ? parseFloat(
            (
              ativos.reduce((s, t) => s + (t.nivelBateria ?? 0), 0) /
              ativos.length
            ).toFixed(1),
          )
        : 0;
    const mediaSinal =
      ativos.length > 0
        ? parseFloat(
            (
              ativos.reduce((s, t) => s + (t.nivelSinal ?? 0), 0) /
              ativos.length
            ).toFixed(1),
          )
        : 0;

    // Tempo médio online (minutos desde ultimaConexao para os ONLINE)
    const online = terminais.filter(
      (t) => t.status === TerminalStatus.ONLINE && t.ultimaConexao,
    );
    const tempoMedioOnlineMin =
      online.length > 0
        ? Math.round(
            online.reduce(
              (s, t) => s + (Date.now() - t.ultimaConexao!.getTime()) / 60000,
              0,
            ) / online.length,
          )
        : 0;

    // Quantidade por operadora
    const porOperadora: Record<string, number> = {};
    for (const t of ativos) {
      const op = t.chipOperadora ?? 'WiFi-only';
      porOperadora[op] = (porOperadora[op] ?? 0) + 1;
    }

    // Quantidade por fabricante
    const porFabricante: Record<string, number> = {};
    for (const t of ativos) {
      const fab = t.fabricante ?? 'Desconhecido';
      porFabricante[fab] = (porFabricante[fab] ?? 0) + 1;
    }

    return {
      mediaBateria,
      mediaSinal,
      tempoMedioOnlineMin,
      porOperadora: Object.entries(porOperadora).map(
        ([operadora, quantidade]) => ({ operadora, quantidade }),
      ),
      porFabricante: Object.entries(porFabricante).map(
        ([fabricante, quantidade]) => ({ fabricante, quantidade }),
      ),
    };
  }

  // ============================================================
  // GET ALERTS — apenas equipamentos críticos
  // ============================================================
  async getAlerts() {
    const terminais = await this.prisma.terminal.findMany({
      where: { status: { not: TerminalStatus.INATIVO } },
      select: {
        identificador: true,
        estabelecimento: true,
        cidade: true,
        estado: true,
        status: true,
        nivelBateria: true,
        nivelSinal: true,
        ultimaConexao: true,
        firmwareVersion: true,
      },
    });

    const now = Date.now();
    const alerts: any[] = [];

    for (const t of terminais) {
      const alertas: string[] = [];

      if (t.status === TerminalStatus.OFFLINE) alertas.push('offline');
      if (t.status === TerminalStatus.BLOQUEADO) alertas.push('bloqueado');
      if (t.status === TerminalStatus.MANUTENCAO) alertas.push('em_manutencao');
      if ((t.nivelBateria ?? 100) < 20) alertas.push('bateria_critica');
      else if ((t.nivelBateria ?? 100) < 30) alertas.push('bateria_baixa');
      if ((t.nivelSinal ?? 5) < 2) alertas.push('sinal_fraco');
      if (firmwareIsOutdated(t.firmwareVersion))
        alertas.push('firmware_desatualizado');
      if (t.ultimaConexao) {
        const minsSemConexao = (now - t.ultimaConexao.getTime()) / 60000;
        if (minsSemConexao > 60) alertas.push('sem_conexao_prolongada');
      }

      if (alertas.length > 0) {
        alerts.push({
          id: t.identificador,
          terminal: t.estabelecimento || 'T-FLUX Terminal',
          cidade: t.cidade,
          estado: t.estado,
          status: t.status,
          nivelBateria: t.nivelBateria,
          nivelSinal: t.nivelSinal,
          firmwareVersion: t.firmwareVersion,
          ultimaConexao: t.ultimaConexao,
          alertas,
          totalAlertas: alertas.length,
        });
      }
    }

    // Mais crítico primeiro
    alerts.sort((a, b) => b.totalAlertas - a.totalAlertas);

    return { total: alerts.length, equipamentos: alerts };
  }

  // ============================================================
  // CREATE
  // ============================================================
  async create(dto: any) {
    const { operadorId, ...createData } = dto;
    const terminal = await this.prisma.terminal.create({ data: createData });

    await this.prisma.terminalHistory.create({
      data: {
        terminalId: terminal.id,
        evento: TerminalEventType.ALTERACAO_MANUAL,
        descricao: 'Terminal criado e registrado no sistema',
        operadorId: operadorId ?? null,
      },
    });

    return terminal;
  }

  // ============================================================
  // UPDATE
  // ============================================================
  async update(id: string, dto: any) {
    const terminal = await this.prisma.terminal.findUnique({
      where: { identificador: id },
    });
    if (!terminal) throw new NotFoundException('Terminal não localizado.');

    const revMap: Record<string, TerminalStatus> = {
      Online: TerminalStatus.ONLINE,
      Offline: TerminalStatus.OFFLINE,
      Manutenção: TerminalStatus.MANUTENCAO,
      Bloqueado: TerminalStatus.BLOQUEADO,
      Inativo: TerminalStatus.INATIVO,
    };

    const { operadorId, ...updateData } = dto;
    if (updateData.status && revMap[updateData.status])
      updateData.status = revMap[updateData.status];

    const updated = await this.prisma.terminal.update({
      where: { id: terminal.id },
      data: updateData,
    });

    await this.prisma.terminalHistory.create({
      data: {
        terminalId: terminal.id,
        evento: TerminalEventType.ALTERACAO_MANUAL,
        descricao: 'Dados do terminal atualizados',
        operadorId: operadorId ?? null,
      },
    });

    return updated;
  }

  // ============================================================
  // REMOVE — soft delete via INATIVO + deletedAt
  // ============================================================
  async remove(id: string) {
    const terminal = await this.prisma.terminal.findUnique({
      where: { identificador: id },
    });
    if (!terminal) throw new NotFoundException('Terminal não localizado.');

    await this.prisma.terminal.update({
      where: { id: terminal.id },
      data: { status: TerminalStatus.INATIVO, deletedAt: new Date() },
    });

    await this.prisma.terminalHistory.create({
      data: {
        terminalId: terminal.id,
        evento: TerminalEventType.ALTERACAO_MANUAL,
        descricao: 'Terminal desativado (soft delete)',
        operadorId: null,
      },
    });

    return { message: 'Terminal desativado com sucesso.' };
  }

  // ============================================================
  // HEARTBEAT — apenas campos de telemetria (sem alterar dados cadastrais)
  // ============================================================
  async heartbeat(
    id: string,
    dto: {
      battery?: number;
      signal?: number;
      ip?: string;
      firmware?: string;
      version?: string;
      temperatura?: number;
    },
  ) {
    const terminal = await this.prisma.terminal.findUnique({
      where: { identificador: id },
    });
    if (!terminal) throw new NotFoundException('Terminal não encontrado.');

    // Somente os campos permitidos — outros campos do dto são descartados
    const updated = await this.prisma.terminal.update({
      where: { id: terminal.id },
      data: {
        nivelBateria: dto.battery ?? terminal.nivelBateria,
        nivelSinal: dto.signal ?? terminal.nivelSinal,
        ipAddress: dto.ip ?? terminal.ipAddress,
        firmwareVersion: dto.firmware ?? terminal.firmwareVersion,
        appVersion: dto.version ?? terminal.appVersion,
        temperatura: dto.temperatura ?? terminal.temperatura,
        ultimaConexao: new Date(),
      },
    });

    await this.prisma.terminalHistory.create({
      data: {
        terminalId: terminal.id,
        evento: TerminalEventType.HEARTBEAT,
        descricao: `Sinal: ${updated.nivelSinal}/5 | Bateria: ${updated.nivelBateria}% | IP: ${updated.ipAddress} | Temp: ${updated.temperatura ?? '--'}°C`,
      },
    });

    return { ok: true };
  }
}
