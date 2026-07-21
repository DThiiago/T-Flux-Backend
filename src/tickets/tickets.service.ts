import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { ReplyTicketDto } from './dto/reply-ticket.dto';
import { ChatGateway } from '../chat/chat.gateway';
import { TicketStatus } from '@prisma/client';
import { paginate } from '../common/helpers/paginate.helper';

@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    private prisma: PrismaService,
    private chatGateway: ChatGateway,
  ) {}

  async create(userId: string, createTicketDto: CreateTicketDto) {
    const ticket = await this.prisma.ticket.create({
      data: {
        ...createTicketDto,
        clienteId: userId,
        historico: {
          create: {
            acao: 'Chamado aberto',
          },
        },
      },
      include: {
        cliente: { select: { nome: true, role: true } },
      },
    });

    // Emite evento para os admins/supervisores conectados
    this.chatGateway.server.emit('ticket_created', ticket);

    return ticket;
  }

  async findAll(
    user: { id: string; role: string },
    status?: TicketStatus,
    page = 1,
    limit = 20,
  ) {
    const where: any = {};
    if (user.role === 'OPERADOR') where.clienteId = user.id;
    if (status) where.status = status;

    const result = await paginate(
      this.prisma.ticket,
      where,
      { createdAt: 'desc' },
      page,
      limit,
      {
        cliente: { select: { id: true, nome: true } },
        responsavel: { select: { id: true, nome: true } },
      },
    );

    this.logger.log(`findAll tickets: ${result.meta.total}, page ${page}`);
    return result;
  }

  async findOne(id: string, user: { id: string; role: string }) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        cliente: { select: { id: true, nome: true, role: true } },
        responsavel: { select: { id: true, nome: true, role: true } },
        mensagens: {
          orderBy: { enviadoEm: 'asc' },
        },
        historico: {
          orderBy: { data: 'asc' },
        },
        anexos: true,
      },
    });

    if (!ticket) throw new NotFoundException('Ticket não encontrado');

    // Validação de acesso
    if (user.role === 'OPERADOR' && ticket.clienteId !== user.id) {
      throw new ForbiddenException('Você não tem acesso a este ticket');
    }

    return ticket;
  }

  async update(
    id: string,
    user: { id: string; role: string; nome: string },
    updateTicketDto: UpdateTicketDto,
  ) {
    const ticket = await this.findOne(id, user);

    if (user.role === 'OPERADOR' && updateTicketDto.status) {
      // Opcional: operador só pode cancelar o próprio ticket
      if (updateTicketDto.status !== 'CANCELADO') {
        throw new ForbiddenException(
          'Você só pode mudar o status para CANCELADO',
        );
      }
    }

    const data: any = {};
    const historicoData: any[] = [];

    if (updateTicketDto.status && updateTicketDto.status !== ticket.status) {
      data.status = updateTicketDto.status;
      historicoData.push({
        acao: `Status alterado de ${ticket.status} para ${updateTicketDto.status} por ${user.nome}`,
      });
      if (['RESOLVIDO', 'CANCELADO'].includes(updateTicketDto.status)) {
        data.closedAt = new Date();
      } else {
        data.closedAt = null;
      }
    }

    if (
      updateTicketDto.prioridade &&
      updateTicketDto.prioridade !== ticket.prioridade
    ) {
      data.prioridade = updateTicketDto.prioridade;
      historicoData.push({
        acao: `Prioridade alterada de ${ticket.prioridade} para ${updateTicketDto.prioridade} por ${user.nome}`,
      });
    }

    if (
      updateTicketDto.responsavelId &&
      updateTicketDto.responsavelId !== ticket.responsavelId
    ) {
      data.responsavelId = updateTicketDto.responsavelId;
      historicoData.push({ acao: `Atendimento assumido por ${user.nome}` });
    }

    if (Object.keys(data).length === 0) return ticket;

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        ...data,
        historico: {
          create: historicoData,
        },
      },
      include: {
        cliente: { select: { id: true, nome: true } },
        responsavel: { select: { id: true, nome: true } },
      },
    });

    // Notificar mudança em real-time
    this.chatGateway.server.emit('ticket_updated', updated);

    return updated;
  }

  async reply(
    id: string,
    user: { id: string; nome: string; role: string },
    replyTicketDto: ReplyTicketDto,
  ) {
    const ticket = await this.findOne(id, user);

    if (ticket.status === 'RESOLVIDO' || ticket.status === 'CANCELADO') {
      throw new ForbiddenException('Este chamado está encerrado');
    }

    const newMessage = await this.prisma.ticketMessage.create({
      data: {
        texto: replyTicketDto.texto,
        autorNome: user.nome,
        ticketId: id,
      },
    });

    // Se supervisor/admin respondeu, joga para AGUARDANDO_CLIENTE
    // Se cliente respondeu, joga para EM_ATENDIMENTO
    let newStatus = ticket.status;
    let acaoHistorico = `Mensagem enviada por ${user.nome}`;

    if (user.role === 'OPERADOR' && ticket.status === 'AGUARDANDO_CLIENTE') {
      newStatus = 'EM_ATENDIMENTO';
      acaoHistorico += ` - Status alterado para EM_ATENDIMENTO`;
    } else if (
      user.role !== 'OPERADOR' &&
      ['NOVO', 'EM_ATENDIMENTO'].includes(ticket.status)
    ) {
      newStatus = 'AGUARDANDO_CLIENTE';
      acaoHistorico += ` - Status alterado para AGUARDANDO_CLIENTE`;
    }

    if (newStatus !== ticket.status) {
      await this.prisma.ticket.update({
        where: { id },
        data: {
          status: newStatus,
          historico: {
            create: { acao: acaoHistorico },
          },
        },
      });
    } else {
      await this.prisma.ticketHistory.create({
        data: {
          acao: acaoHistorico,
          ticketId: id,
        },
      });
    }

    // Emitir mensagem no WebSocket via sala do ticket
    this.chatGateway.server.emit('ticket_message', {
      ticketId: id,
      message: newMessage,
    });

    // Disparar atualização do ticket (pois o status pode ter mudado)
    const updatedTicket = await this.findOne(id, user);
    this.chatGateway.server.emit('ticket_updated', updatedTicket);

    return newMessage;
  }
}
