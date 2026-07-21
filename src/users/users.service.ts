import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { paginate, buildSearchWhere } from '../common/helpers/paginate.helper';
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

    this.logger.log(
      `findAll: ${result.meta.total} users, page ${page}/${result.meta.pages}`,
    );
    return result;
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  async create(data: any) {
    const exists = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (exists) throw new ConflictException('Email já cadastrado');

    const hashedPassword = await bcrypt.hash(data.senha || '123456', 10);
    const user = await this.prisma.user.create({
      data: { ...data, senha: hashedPassword },
    });

    this.logger.log(`User created: ${user.email} (${user.id})`);
    return user;
  }

  async update(id: string, data: any) {
    if (data.senha) {
      data.senha = await bcrypt.hash(data.senha, 10);
    }
    const user = await this.prisma.user.update({ where: { id }, data });
    this.logger.log(`User updated: ${id}`);
    return user;
  }

  async remove(id: string) {
    await this.prisma.user.delete({ where: { id } });
    this.logger.log(`User deleted: ${id}`);
    return { message: 'Usuário removido com sucesso.' };
  }
}
