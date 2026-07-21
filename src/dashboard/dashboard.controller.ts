import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermission } from '../common/decorators/require-permission.decorator';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('kpis')
  @RequirePermission('dashboard.view')
  async getKpis(
    @CurrentUser() user: any,
    @Query('ano') ano: string,
    @Query('mes') mes: string,
  ) {
    // Passa o filtro do calendário corporativo de anos selecionado no front
    return this.dashboardService.calcularKpis(user.sub, user.role, ano, mes);
  }

  @Get('recent-sales')
  @RequirePermission('dashboard.view')
  async getRecentSales(@CurrentUser() user: any) {
    return this.dashboardService.obterVendasRecentes(user.sub, user.role);
  }

  @Get('terminals')
  @RequirePermission('dashboard.view')
  async getTerminalsStatus() {
    return this.dashboardService.obterStatusTerminais();
  }
}
