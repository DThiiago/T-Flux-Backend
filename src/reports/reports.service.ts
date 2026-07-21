import { Injectable, Logger, Inject } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { IStorageProvider } from '../upload/storage/storage.interface';
import { STORAGE_PROVIDER } from '../upload/storage/storage.interface';
import { ExcelExporter } from './exporters/excel.exporter';
import { CSVExporter } from './exporters/csv.exporter';
import { PDFExporter } from './exporters/pdf.exporter';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private readonly storage: IStorageProvider,
    private readonly excelExporter: ExcelExporter,
    private readonly csvExporter: CSVExporter,
    private readonly pdfExporter: PDFExporter,
  ) {}

  async fetchModuleData(modulo: string, filtros: any = {}): Promise<any[]> {
    const mod = modulo.toUpperCase();

    // Simplified fetching based on module.
    // In a real scenario, this could be more robust, delegating to specialized services.
    try {
      if (mod === 'VENDAS' || mod === 'SALES') {
        return await this.prisma.sale.findMany({
          where: filtros.status ? { status: filtros.status } : undefined,
          include: {
            user: { select: { nome: true } },
            terminal: { select: { identificador: true } },
          },
          take: filtros.limit ? parseInt(filtros.limit, 10) : 50,
          orderBy: { dataProcessamento: 'desc' },
        });
      }
      if (mod === 'TICKETS') {
        return await this.prisma.ticket.findMany({
          where: filtros.status ? { status: filtros.status } : undefined,
          include: { cliente: { select: { nome: true } } },
          take: filtros.limit ? parseInt(filtros.limit, 10) : 50,
          orderBy: { createdAt: 'desc' },
        });
      }
      if (mod === 'TERMINAIS' || mod === 'TERMINALS') {
        return await this.prisma.terminal.findMany({
          where: filtros.status ? { status: filtros.status } : undefined,
          take: filtros.limit ? parseInt(filtros.limit, 10) : 50,
          orderBy: { createdAt: 'desc' },
        });
      }

      throw new Error(`Módulo ${modulo} não mapeado para busca automática.`);
    } catch (err) {
      this.logger.error(`Error fetching data for ${modulo}`, err);
      return [];
    }
  }

  async generateExport(
    modulo: string,
    formato: 'XLSX' | 'CSV' | 'PDF',
    data: any[],
    userId: string | null,
    filtros?: any,
  ): Promise<string> {
    let buffer: Buffer;
    const filename = `Export_${modulo}_${Date.now()}.${formato.toLowerCase()}`;

    if (!data || data.length === 0) {
      data = await this.fetchModuleData(modulo, filtros);
    }

    if (data.length === 0) {
      throw new Error('Nenhum dado encontrado para exportação');
    }

    // Flatten nested objects for export
    const flatData = data.map((item) => {
      const flat: any = { ...item };
      if (flat.user?.nome) flat.usuario = flat.user.nome;
      if (flat.cliente?.nome) flat.cliente = flat.cliente.nome;
      if (flat.terminal?.identificador)
        flat.terminal = flat.terminal.identificador;
      delete flat.user;
      delete flat.cliente;

      // Stringify json fields if any
      for (const key in flat) {
        if (typeof flat[key] === 'object' && flat[key] !== null) {
          flat[key] = JSON.stringify(flat[key]);
        }
      }
      return flat;
    });

    if (formato === 'XLSX') {
      buffer = await this.excelExporter.export(flatData);
    } else if (formato === 'CSV') {
      buffer = await this.csvExporter.export(flatData);
    } else if (formato === 'PDF') {
      buffer = await this.pdfExporter.export(modulo, flatData);
    } else {
      throw new Error(`Formato ${formato} não suportado.`);
    }

    const mockFile = {
      originalname: filename,
      buffer: buffer,
    };

    const fileUrl = await this.storage.upload(mockFile as any, 'exports');

    if (userId) {
      await this.prisma.exportHistory.create({
        data: {
          nome: `Exportação de ${modulo}`,
          modulo,
          formato,
          filtros: filtros ? filtros : {},
          caminhoArquivo: fileUrl,
          tamanho: buffer.length,
          usuarioId: userId,
        },
      });
    }

    return fileUrl;
  }
}
