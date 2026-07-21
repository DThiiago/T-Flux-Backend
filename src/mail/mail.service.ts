import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly mailerService: MailerService) {}

  async sendMail(options: {
    to: string;
    subject: string;
    template: string;
    context: Record<string, any>;
    attachments?: any[];
  }) {
    try {
      await this.mailerService.sendMail({
        to: options.to,
        subject: options.subject,
        template: `./${options.template}`,
        context: options.context,
        attachments: options.attachments,
      });
      this.logger.log(`Mail sent to ${options.to} [${options.template}]`);
    } catch (err) {
      this.logger.error(`Failed to send mail to ${options.to}`, err?.stack);
    }
  }

  async sendWelcome(to: string, context: { nome: string }) {
    return this.sendMail({
      to,
      subject: 'Bem-vindo ao T-FLUX',
      template: 'welcome',
      context,
    });
  }

  async sendPasswordReset(to: string, context: { nome: string; link: string }) {
    return this.sendMail({
      to,
      subject: 'Redefinição de Senha - T-FLUX',
      template: 'reset-password',
      context,
    });
  }

  async sendTicketCreated(
    to: string,
    context: { ticketId: string; titulo: string; categoria: string },
  ) {
    return this.sendMail({
      to,
      subject: `Chamado #${context.ticketId} aberto com sucesso`,
      template: 'ticket-created',
      context,
    });
  }

  async sendTicketReplied(
    to: string,
    context: { ticketId: string; titulo: string; resposta: string },
  ) {
    return this.sendMail({
      to,
      subject: `Seu chamado #${context.ticketId} foi respondido`,
      template: 'ticket-replied',
      context,
    });
  }

  async sendAnnouncement(
    to: string,
    context: { titulo: string; mensagem: string },
  ) {
    return this.sendMail({
      to,
      subject: context.titulo,
      template: 'announcement',
      context,
    });
  }

  async sendReport(
    to: string,
    context: { titulo: string; periodo: string },
    attachments?: any[],
  ) {
    return this.sendMail({
      to,
      subject: `Relatório: ${context.titulo}`,
      template: 'report',
      context,
      attachments,
    });
  }
}
