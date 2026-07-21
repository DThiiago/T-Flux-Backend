import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { OriginType, TransactionStatus } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class FindSalesQueryDto extends PaginationDto {
  @IsOptional()
  @IsDateString()
  dataInicio?: string;

  @IsOptional()
  @IsDateString()
  dataFim?: string;

  @IsOptional()
  @IsString()
  operadorId?: string;

  @IsOptional()
  @IsString()
  terminalId?: string;

  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;

  @IsOptional()
  @IsEnum(OriginType)
  origem?: OriginType;
}
