import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateTrainingDto } from './dto/create-training.dto';

@Injectable()
export class TrainingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateTrainingDto) {
    return this.prisma.training.create({ data });
  }

  async findAll() {
    return this.prisma.training.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const training = await this.prisma.training.findUnique({ where: { id } });
    if (!training) throw new NotFoundException('Treinamento não encontrado');
    return training;
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.training.delete({ where: { id } });
  }
}
