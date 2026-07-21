import { IsString, IsNotEmpty, IsOptional, Matches } from 'class-validator';

export class CreateTerminalDto {
  @IsString()
  @IsNotEmpty()
  identificador: string; // Número de série físico do POS

  @IsString()
  @IsNotEmpty()
  nomePosto: string; // Ex: Posto DETRAN Centro

  @IsString()
  @IsNotEmpty()
  orgao: string; // Ex: DETRAN, Prefeitura, etc.

  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Início do expediente deve ser HH:MM',
  })
  expedienteInicio: string;

  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Fim do expediente deve ser HH:MM',
  })
  expedienteFim: string;

  @IsString()
  @IsOptional()
  operadorResponsavelId?: string; // ID do Usuário associado
}
