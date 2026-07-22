import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../database/prisma.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('UsersService', () => {
  let service: UsersService;
  let prisma: PrismaService;

  const mockUser = {
    id: 'user-1',
    matricula: 'TF001',
    nome: 'Maria Santos',
    email: 'maria@tflux.com',
    senha: '$2b$10$hashedpassword',
    postoTrabalho: 'Filial 1',
    status: 'Ativo',
    roleId: 'role-1',
    role: { id: 'role-1', nome: 'OPERADOR' },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('deve estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('deve retornar a lista paginada de usuários sem a propriedade de senha', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([mockUser]);
      mockPrismaService.user.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.data[0]).not.toHaveProperty('senha');
      expect(result.data[0].nome).toBe('Maria Santos');
      expect(result.meta.total).toBe(1);
    });
  });

  describe('findOne', () => {
    it('deve retornar um usuário por ID sem o campo de senha', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findOne('user-1');

      expect(result).not.toHaveProperty('senha');
      expect(result.email).toBe('maria@tflux.com');
    });

    it('deve lançar NotFoundException se o usuário não for encontrado', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.findOne('inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('deve criar um novo usuário com a senha criptografada', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue(mockUser);
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedpassword');

      const createDto = {
        matricula: 'TF001',
        nome: 'Maria Santos',
        email: 'maria@tflux.com',
        senha: 'senhaSegura123',
        postoTrabalho: 'Filial 1',
        roleId: 'role-1',
      };

      const result = await service.create(createDto);

      expect(bcrypt.hash).toHaveBeenCalledWith('senhaSegura123', 10);
      expect(result).not.toHaveProperty('senha');
      expect(result.nome).toBe('Maria Santos');
    });

    it('deve lançar ConflictException se o e-mail já estiver cadastrado', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        service.create({
          matricula: 'TF002',
          nome: 'Outro',
          email: 'maria@tflux.com',
          senha: '123',
          postoTrabalho: 'M',
          roleId: 'r1',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('deve remover o usuário com sucesso', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.delete.mockResolvedValue(mockUser);

      const result = await service.remove('user-1');

      expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'user-1' } });
      expect(result.message).toBe('Usuário removido com sucesso.');
    });

    it('deve lançar NotFoundException se tentar remover usuário inexistente', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.remove('inexistente')).rejects.toThrow(NotFoundException);
    });
  });
});
