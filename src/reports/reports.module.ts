import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportsScheduler } from './reports.scheduler';
import { PrismaService } from '../database/prisma.service';
import { UploadModule } from '../upload/upload.module';
import { StorageModule } from '../upload/storage/storage.module';
import { MailModule } from '../mail/mail.module';
import { ExcelExporter } from './exporters/excel.exporter';
import { CSVExporter } from './exporters/csv.exporter';
import { PDFExporter } from './exporters/pdf.exporter';

@Module({
  imports: [UploadModule, StorageModule, MailModule],
  controllers: [ReportsController],
  providers: [
    ReportsService,
    ReportsScheduler,
    PrismaService,
    ExcelExporter,
    CSVExporter,
    PDFExporter,
  ],
  exports: [ReportsService],
})
export class ReportsModule {}
