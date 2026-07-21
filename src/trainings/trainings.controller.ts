import { Controller, Get, Post, Body, Param, Delete } from '@nestjs/common';
import { TrainingsService } from './trainings.service';
import { CreateTrainingDto } from './dto/create-training.dto';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { RequirePermission } from '../common/decorators/require-permission.decorator';

@ApiTags('Trainings')
@ApiBearerAuth()
@Controller('trainings')
export class TrainingsController {
  constructor(private readonly trainingsService: TrainingsService) {}

  @Post()
  @RequirePermission('trainings.manage')
  @ApiOperation({ summary: 'Criar novo treinamento' })
  create(@Body() createTrainingDto: CreateTrainingDto) {
    return this.trainingsService.create(createTrainingDto);
  }

  @Get()
  @RequirePermission('trainings.view')
  @ApiOperation({ summary: 'Listar treinamentos' })
  findAll() {
    return this.trainingsService.findAll();
  }

  @Get(':id')
  @RequirePermission('trainings.view')
  @ApiOperation({ summary: 'Obter treinamento' })
  findOne(@Param('id') id: string) {
    return this.trainingsService.findOne(id);
  }

  @Delete(':id')
  @RequirePermission('trainings.manage')
  @ApiOperation({ summary: 'Excluir treinamento' })
  remove(@Param('id') id: string) {
    return this.trainingsService.remove(id);
  }
}
