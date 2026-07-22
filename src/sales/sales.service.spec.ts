import { Test, TestingModule } from '@nestjs/testing';
import { SalesService } from './sales.service';
import { PrismaService } from '../database/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('SalesService', () => {
  let service: SalesService;
  let prisma: PrismaService;

  const mockSale = {
    id: 'sale-1',
    valor: 1500.0,
    status: 'FINALIZADO',
    origem: 'POS',
    userId: 'user-operador-1',
    dataProcessamento: new Date(),
    user: { nome: 'Operador 1', matricula: 'TF001' },
    terminal: { identificador: 'POS-01', nomePosto: 'Posto Central' },
  };

  const mockPrismaService = {
    sale: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<SalesService>(SalesService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('deve estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('deve filtrar as vendas exclusivamente do operador se o perfil for OPERADOR', async () => {
      mockPrismaService.sale.findMany.mockResolvedValue([mockSale]);
      mockPrismaService.sale.count.mockResolvedValue(1);

      await service.findAll({}, 'user-operador-1', 'OPERADOR');

      expect(prisma.sale.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: 'user-operador-1' }),
        }),
      );
    });

    it('deve permitir que o SUPERVISOR ou ADMIN liste vendas de todos os operadores', async () => {
      mockPrismaService.sale.findMany.mockResolvedValue([mockSale]);
      mockPrismaService.sale.count.mockResolvedValue(1);

      await service.findAll({}, 'user-admin-1', 'ADMIN');

      expect(prisma.sale.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.not.objectContaining({ userId: 'user-admin-1' }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('deve retornar a venda se o operador for o proprietário', async () => {
      mockPrismaService.sale.findUnique.mockResolvedValue(mockSale);

      const result = await service.findOne('sale-1', 'user-operador-1', 'OPERADOR');

      expect(result.id).toBe('sale-1');
    });

    it('deve lançar NotFoundException se o OPERADOR tentar acessar venda de outro usuário', async () => {
      mockPrismaService.sale.findUnique.mockResolvedValue(mockSale);

      await expect(
        service.findOne('sale-1', 'outro-operador', 'OPERADOR'),
      ).rejects.toThrow(NotFoundException);
    });

    it('deve permitir que um ADMIN acesse qualquer venda de qualquer operador', async () => {
      mockPrismaService.sale.findUnique.mockResolvedValue(mockSale);

      const result = await service.findOne('sale-1', 'user-admin-1', 'ADMIN');

      expect(result.id).toBe('sale-1');
    });
  });
});
