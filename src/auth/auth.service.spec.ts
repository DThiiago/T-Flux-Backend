import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../database/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;

  const mockUser = {
    id: 'user-123',
    nome: 'João Silva',
    email: 'joao@tflux.com',
    senha: '$2b$10$hashedpassword',
    matricula: 'TF001',
    postoTrabalho: 'Matriz',
    avatarUrl: null,
    role: {
      nome: 'OPERADOR',
      permissions: [
        { permission: { slug: 'sales.view' } },
      ],
    },
  };

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(() => 'mocked-jwt-token'),
    verify: jest.fn(() => ({ sub: 'user-123', email: 'joao@tflux.com' })),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);

    jest.clearAllMocks();
  });

  it('deve estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('deve autenticar o usuário com credenciais válidas e retornar tokens', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login({
        email: 'joao@tflux.com',
        password: 'password123',
      });

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'joao@tflux.com' },
        include: expect.any(Object),
      });
      expect(result).toHaveProperty('accessToken', 'mocked-jwt-token');
      expect(result).toHaveProperty('refreshToken', 'mocked-jwt-token');
      expect(result.user.email).toBe('joao@tflux.com');
      expect(result.user.permissions).toContain('sales.view');
    });

    it('deve lançar UnauthorizedException quando o e-mail não existir', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'inexistente@tflux.com', password: '123' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('deve lançar UnauthorizedException se a senha for incorreta', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ email: 'joao@tflux.com', password: 'senhaincorreta' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('deve renovar o accessToken se o refreshToken for válido', async () => {
      mockJwtService.verify.mockReturnValue({ sub: 'user-123', email: 'joao@tflux.com' });

      const result = await service.refresh('valid-refresh-token');

      expect(result).toHaveProperty('accessToken', 'mocked-jwt-token');
    });

    it('deve lançar UnauthorizedException se o refreshToken for inválido', async () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(service.refresh('invalid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
