import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { PrismaService } from '../database/prisma.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('ChatService', () => {
  let service: ChatService;
  let prisma: PrismaService;

  const mockChannel = {
    id: 'ch-comunicados',
    slug: 'comunicados',
    titulo: 'Comunicados',
    isGrupo: true,
  };

  const mockUserNoPermission = {
    id: 'user-operador',
    role: {
      permissions: [
        { permission: { slug: 'chat.read' } },
      ],
    },
  };

  const mockUserWithPermission = {
    id: 'user-supervisor',
    role: {
      permissions: [
        { permission: { slug: 'chat.comunicados.write' } },
      ],
    },
  };

  const mockPrismaService = {
    conversation: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    message: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    messageRead: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('deve estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('saveMessage', () => {
    it('deve recusar mensagem no canal de Comunicados se o usuário não tiver permissão', async () => {
      mockPrismaService.conversation.findUnique.mockResolvedValue(mockChannel);
      mockPrismaService.user.findUnique.mockResolvedValue(mockUserNoPermission);

      await expect(
        service.saveMessage('user-operador', 'ch-comunicados', 'Comunicado falso'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('deve permitir envio no canal de Comunicados se o usuário tiver a permissão chat.comunicados.write', async () => {
      mockPrismaService.conversation.findUnique.mockResolvedValue(mockChannel);
      mockPrismaService.user.findUnique.mockResolvedValue(mockUserWithPermission);
      mockPrismaService.message.create.mockResolvedValue({
        id: 'msg-1',
        texto: 'Comunicado Oficial',
        conversationId: 'ch-comunicados',
        userId: 'user-supervisor',
      });

      const msg = await service.saveMessage(
        'user-supervisor',
        'ch-comunicados',
        'Comunicado Oficial',
      );

      expect(msg.texto).toBe('Comunicado Oficial');
    });
  });
});
