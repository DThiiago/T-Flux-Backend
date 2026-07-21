import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { TerminalsService } from './terminals.service';
import { ReportsService } from '../reports/reports.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermission } from '../common/decorators/require-permission.decorator';

@ApiTags('Terminals')
@ApiBearerAuth()
@Controller('terminals')
export class TerminalsController {
  constructor(
    private readonly terminalsService: TerminalsService,
    private readonly reportsService: ReportsService,
  ) {}

  // ─── GET /terminals/kpis ─────────────────────────────────────────────────
  // ATENÇÃO: rotas estáticas ANTES de @Get(':id')
  @Get('kpis')
  @RequirePermission('terminals.view')
  getKPIs() {
    return this.terminalsService.getKPIs();
  }

  // ─── GET /terminals/statistics ────────────────────────────────────────────
  @Get('statistics')
  @RequirePermission('terminals.view')
  getStatistics() {
    return this.terminalsService.getStatistics();
  }

  // ─── GET /terminals/alerts ────────────────────────────────────────────────
  @Get('alerts')
  @RequirePermission('terminals.view')
  getAlerts() {
    return this.terminalsService.getAlerts();
  }

  // ─── GET /terminals?status=&operadora=&modelo=&fabricante=&cidade=&estado=&firmwareVersion=&search=&page=&limit= ─
  @Get()
  @RequirePermission('terminals.view')
  findAll(
    @Query('status') status?: string,
    @Query('operadora') operadora?: string,
    @Query('modelo') modelo?: string,
    @Query('fabricante') fabricante?: string,
    @Query('merchantId') merchantId?: string,
    @Query('cidade') cidade?: string,
    @Query('estado') estado?: string,
    @Query('firmwareVersion') firmwareVersion?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.terminalsService.findAll({
      status,
      operadora,
      modelo,
      fabricante,
      merchantId,
      cidade,
      estado,
      firmwareVersion,
      search,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  // ─── GET /terminals/:id ───────────────────────────────────────────────────
  @Get(':id')
  @RequirePermission('terminals.view')
  findOne(@Param('id') id: string) {
    return this.terminalsService.findOne(id);
  }

  // ─── POST /terminals ──────────────────────────────────────────────────────
  @Post()
  @RequirePermission('terminals.manage')
  create(@Body() createData: any) {
    return this.terminalsService.create(createData);
  }

  // ─── PATCH /terminals/:id ─────────────────────────────────────────────────
  @Patch(':id')
  @RequirePermission('terminals.manage')
  update(@Param('id') id: string, @Body() updateData: any) {
    return this.terminalsService.update(id, updateData);
  }

  // ─── DELETE /terminals/:id ────────────────────────────────────────────────
  @Delete(':id')
  @RequirePermission('terminals.manage')
  remove(@Param('id') id: string) {
    return this.terminalsService.remove(id);
  }

  // ─── POST /terminals/:id/heartbeat ────────────────────────────────────────
  @Post(':id/heartbeat')
  heartbeat(@Param('id') id: string, @Body() heartbeatData: any) {
    return this.terminalsService.heartbeat(id, heartbeatData);
  }
}
