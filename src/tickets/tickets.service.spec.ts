import { Test, TestingModule } from '@nestjs/testing';
import { TicketsService } from './tickets.service';
import { PrismaService } from '../database/prisma.service';
import { ChatGateway } from '../chat/chat.gateway';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('TicketsService', () => {
  let service: TicketsService;
  let prisma: PrismaService;

  const mockTicket = {
    id: 'ticket-1',
    numero: 1001,
    titulo: 'Erro ao imprimir comprovante',
    descricao: 'A POS trava no meio da impressão',
    status: 'NOVO',
    prioridade: 'MEDIA',
    categoria: 'RELATAR_ERRO',
    clienteId: 'user-cliente-1',
    responsavelId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    cliente: { id: 'user-cliente-1', nome: 'Cliente 1', role: 'OPERADOR' },
    responsavel: null,
    mensagens: [],
    historico: [],
    anexos: [],
  };

  const mockPrismaService = {
    ticket: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    ticketMessage: {
      create: jest.fn(),
    },
    ticketHistory: {
      create: jest.fn(),
    },
  };

  const mockChatGateway = {
    server: {
      emit: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ChatGateway, useValue: mockChatGateway },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('deve estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('deve criar um ticket e emitir o evento WebSocket ticket_created', async () => {
      mockPrismaService.ticket.create.mockResolvedValue(mockTicket);

      const dto = {
        titulo: 'Erro ao imprimir comprovante',
        descricao: 'A POS trava no meio da impressão',
        categoria: 'RELATAR_ERRO' as any,
      };

      const result = await service.create('user-cliente-1', dto);

      expect(prisma.ticket.create).toHaveBeenCalled();
      expect(mockChatGateway.server.emit).toHaveBeenCalledWith(
        'ticket_created',
        mockTicket,
      );
      expect(result.id).toBe('ticket-1');
    });
  });

  describe('findOne', () => {
    it('deve retornar o ticket se o usuário for o próprio cliente', async () => {
      mockPrismaService.ticket.findUnique.mockResolvedValue(mockTicket);

      const result = await service.findOne('ticket-1', {
        id: 'user-cliente-1',
        role: 'OPERADOR',
      });

      expect(result.id).toBe('ticket-1');
    });

    it('deve recusar acesso se OPERADOR tentar visualizar ticket de outro cliente', async () => {
      mockPrismaService.ticket.findUnique.mockResolvedValue(mockTicket);

      await expect(
        service.findOne('ticket-1', {
          id: 'outro-cliente',
          role: 'OPERADOR',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('deve permitir acesso se o perfil for ADMIN', async () => {
      mockPrismaService.ticket.findUnique.mockResolvedValue(mockTicket);

      const result = await service.findOne('ticket-1', {
        id: 'user-admin',
        role: 'ADMIN',
      });

      expect(result.id).toBe('ticket-1');
    });
  });
});
