import { IsEmail, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreatePaymentLinkDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome do cliente é obrigatório.' })
  clienteNome: string;

  @IsEmail({}, { message: 'E-mail de notificação inválido.' })
  @IsNotEmpty({ message: 'O e-mail é obrigatório.' })
  emailNotificado: string;

  @IsNumber({}, { message: 'O valor deve ser um número.' })
  @Min(0.01, { message: 'O valor mínimo é R$ 0,01.' })
  valor: number;

  @IsOptional()
  @IsString()
  formasPagamentoAceitas?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  parcelaFixa?: number;

  @IsOptional()
  @IsString()
  redirecionamentoSucesso?: string;

  @IsOptional()
  @IsString()
  redirecionamentoExpirado?: string;

  @IsOptional()
  @IsString()
  expiracaoEmDias?: number;
}
