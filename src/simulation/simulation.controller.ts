import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Controller, Post, Body } from '@nestjs/common';
import { SimulationService } from './simulation.service';
import { CalculateSimulationDto } from './dto/calculate-simulation.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermission } from '../common/decorators/require-permission.decorator';

@ApiTags('Simulation')
@ApiBearerAuth()
@Controller('simulation')
export class SimulationController {
  constructor(private readonly simulationService: SimulationService) {}

  @Post('calculate')
  @RequirePermission('simulation.calculate')
  async calculate(
    @Body() dto: CalculateSimulationDto,
    @CurrentUser() user: any,
  ) {
    return this.simulationService.calcular21x(dto.valor, user.sub);
  }
}
