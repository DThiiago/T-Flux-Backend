import { IsString, IsOptional, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTrainingDto {
  @ApiProperty({ example: 'Operação Básica do POS' })
  @IsString()
  titulo: string;

  @ApiProperty({ example: 'Terminais POS' })
  @IsString()
  orgao: string;

  @ApiPropertyOptional({
    example: 'Leitura de boletos e inicialização física.',
  })
  @IsOptional()
  @IsString()
  descricao?: string;

  @ApiPropertyOptional({
    example: 'http://localhost:3000/uploads/trainings/video.mp4',
  })
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @ApiPropertyOptional({
    example: 'http://localhost:3000/uploads/trainings/manual.pdf',
  })
  @IsOptional()
  @IsString()
  pdfUrl?: string;
}
