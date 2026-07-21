import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { ReportsService } from './reports.service';
import { MailService } from '../mail/mail.service';
import * as cronParser from 'cron-parser';

@Injectable()
export class ReportsScheduler {
  private readonly logger = new Logger(ReportsScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly reportsService: ReportsService,
    private readonly mailService: MailService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleScheduledReports() {
    this.logger.log('Checking for scheduled reports...');
    const now = new Date();

    const schedules = await this.prisma.scheduledReport.findMany({
      where: { ativo: true },
    });

    for (const schedule of schedules) {
      try {
        const interval = (cronParser as any).parseExpression(schedule.cron);
        const nextDate = interval.next().toDate();
        const prevDate = interval.prev().toDate();

        const toleranceMinutes = 2;
        const diffMs = Math.abs(now.getTime() - prevDate.getTime());
        const diffMinutes = Math.floor(diffMs / 60000);

        if (diffMinutes <= toleranceMinutes) {
          if (
            !schedule.ultimoEnvio ||
            schedule.ultimoEnvio.getTime() < prevDate.getTime() - 60000
          ) {
            await this.executeReport(schedule);
          }
        }
      } catch (err) {
        this.logger.error(
          `Error parsing cron rule for schedule ${schedule.id}: ${schedule.cron}`,
          err,
        );
      }
    }
  }

  private async executeReport(schedule: any) {
    this.logger.log(
      `Executing scheduled report: ${schedule.nome} (${schedule.modulo})`,
    );

    try {
      const filtros = schedule.filtros ? schedule.filtros : {};

      const fileUrl = await this.reportsService.generateExport(
        schedule.modulo,
        schedule.formato,
        [],
        null,
        filtros,
      );

      if (schedule.emailTo) {
        // the fileUrl is a local path like /uploads/reports/123-file.pdf or an external URL
        // we could attach it directly or send a link, let's send a link in the email for simplicity or attach it if it's local.
        // As standard for reporting: just send the link if we don't have direct access, but since we are backend,
        // usually we'd pass the actual Buffer or path. For now we will pass a link to the generated file in the email.

        await this.mailService.sendReport(
          schedule.emailTo,
          { titulo: schedule.titulo, periodo: 'Atual' },
          [
            {
              filename: `relatorio_${schedule.modulo}.${schedule.formato.toLowerCase()}`,
              path: fileUrl.startsWith('http')
                ? fileUrl
                : `http://localhost:3000${fileUrl}`, // Simplified fallback
            },
          ],
        );
      }

      this.logger.log(`Scheduled report ${schedule.titulo} executed.`);
    } catch (err) {
      this.logger.error(`Failed to execute report ${schedule.titulo}`, err);
    }
  }
}
