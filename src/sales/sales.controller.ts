import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { SalesService } from './sales.service';
import { ReportsService } from '../reports/reports.service';
import { FindSalesQueryDto } from './dto/find-sales-query.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermission } from '../common/decorators/require-permission.decorator';

@ApiTags('Sales')
@ApiBearerAuth()
@Controller('sales')
export class SalesController {
  constructor(
    private readonly salesService: SalesService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('export')
  @Get()
  @RequirePermission('sales.view')
  findAll(@Query() query: FindSalesQueryDto, @CurrentUser() user: any) {
    return this.salesService.findAll(query, user.sub, user.role);
  }

  @Get(':id')
  @RequirePermission('sales.view')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.salesService.findOne(id, user.sub, user.role);
  }
}
