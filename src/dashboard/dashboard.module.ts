import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { TerminalsModule } from '../terminals/terminals.module';

@Module({
  imports: [TerminalsModule],
  providers: [DashboardService],
  controllers: [DashboardController],
})
export class DashboardModule {}
