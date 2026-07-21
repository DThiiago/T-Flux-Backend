import { Module } from '@nestjs/common';
import { TerminalsService } from './terminals.service';
import { TerminalsController } from './terminals.controller';
import { ReportsModule } from '../reports/reports.module';

@Module({
  imports: [ReportsModule],
  providers: [TerminalsService],
  controllers: [TerminalsController],
  exports: [TerminalsService],
})
export class TerminalsModule {}
