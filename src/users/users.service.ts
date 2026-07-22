import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { paginate, buildSearchWhere } from '../common/helpers/paginate.helper';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private prisma: PrismaService) {}

  async findAll(query: PaginationDto) {
    const {
      page = 1,
      limit = 20,
      search,
      sort = 'createdAt',
      order = 'desc',
    } = query;

    const where: any = {};
    const searchWhere = buildSearchWhere(search, [
      'nome',
      'email',
      'matricula',
    ]);
    if (searchWhere) Object.assign(where, searchWhere);

    const result = await paginate(
      this.prisma.user,
      where,
      { [sort]: order },
      page,
      limit,
      { role: true },
    );

    // Remove a senha de todos os usuários retornados
    const safeData = result.data.map((user: any) => {
      const { senha, ...safeUser } = user;
      return safeUser;
    });

    this.logger.log(
      `findAll: ${result.meta.total} users, page ${page}/${result.meta.pages}`,
    );
    return { ...result, data: safeData };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    const { senha, ...safeUser } = user;
    return safeUser;
  }

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (exists) throw new ConflictException('Email já cadastrado');

    if (!dto.senha) {
      throw new BadRequestException('A senha é obrigatória.');
    }

    const hashedPassword = await bcrypt.hash(dto.senha, 10);
    const user = await this.prisma.user.create({
      data: { ...dto, senha: hashedPassword },
      include: { role: true },
    });

    this.logger.log(`User created: ${user.email} (${user.id})`);
    const { senha, ...safeUser } = user;
    return safeUser;
  }

  async update(id: string, dto: UpdateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Usuário não encontrado');

    const updateData: any = { ...dto };
    if (updateData.senha) {
      updateData.senha = await bcrypt.hash(updateData.senha, 10);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: updateData,
      include: { role: true },
    });

    this.logger.log(`User updated: ${id}`);
    const { senha, ...safeUser } = user;
    return safeUser;
  }

  async remove(id: string) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Usuário não encontrado');

    await this.prisma.user.delete({ where: { id } });
    this.logger.log(`User deleted: ${id}`);
    return { message: 'Usuário removido com sucesso.' };
  }
}
