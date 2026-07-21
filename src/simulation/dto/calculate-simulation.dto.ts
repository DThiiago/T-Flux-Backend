import { IsNumber, Min, IsOptional, IsInt } from 'class-validator';

export class CalculateSimulationDto {
  @IsNumber()
  @Min(1.0)
  valor: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  parcelasLimite?: number = 21;
}
