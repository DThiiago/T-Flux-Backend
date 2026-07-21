import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(
    private prisma: PrismaService,
    private reportsService: ReportsService,
  ) {}

  @Get('export')
  @ApiOperation({ summary: 'Exporta dados de um módulo para XLSX, CSV ou PDF' })
  async exportData(
    @Req() req: any,
    @Query('module') modulo: string,
    @Query('format') formato: 'XLSX' | 'CSV' | 'PDF',
    @Query() filtros: any,
  ) {
    // Clean up query object to only leave actual filters
    const cleanFiltros = { ...filtros };
    delete cleanFiltros.module;
    delete cleanFiltros.format;

    const fileUrl = await this.reportsService.generateExport(
      modulo,
      formato,
      [],
      req.user.id,
      cleanFiltros,
    );

    return { url: fileUrl };
  }

  @Get('history')
  @ApiOperation({ summary: 'Lista o histórico de exportações do usuário' })
  async getHistory(@Req() req: any) {
    return this.prisma.exportHistory.findMany({
      where: { usuarioId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  @Get('scheduled')
  @ApiOperation({ summary: 'Lista os relatórios agendados do usuário' })
  async getScheduled(@Req() req: any) {
    return this.prisma.scheduledReport.findMany({
      where: { usuarioId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('schedule')
  @ApiOperation({ summary: 'Cria um novo agendamento de relatório' })
  async scheduleReport(@Req() req: any, @Body() body: any) {
    return this.prisma.scheduledReport.create({
      data: {
        nome: body.nome,
        modulo: body.modulo,
        formato: body.formato,
        cron: body.cron,
        destinatarios: body.destinatarios,
        usuarioId: req.user.id,
      },
    });
  }

  @Patch('schedule/:id')
  @ApiOperation({ summary: 'Atualiza um agendamento (ex: ativar/desativar)' })
  async updateSchedule(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.prisma.scheduledReport.update({
      where: { id, usuarioId: req.user.id },
      data: body,
    });
  }

  @Delete('schedule/:id')
  @ApiOperation({ summary: 'Remove um agendamento de relatório' })
  async deleteSchedule(@Req() req: any, @Param('id') id: string) {
    return this.prisma.scheduledReport.delete({
      where: { id, usuarioId: req.user.id },
    });
  }
}
