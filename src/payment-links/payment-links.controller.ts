import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Patch,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PaymentLinksService } from './payment-links.service';
import { CreatePaymentLinkDto } from './dto/create-payment-link.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import type { Request } from 'express';

@ApiTags('Payment Links')
@ApiBearerAuth()
@Controller('payment-links')
export class PaymentLinksController {
  constructor(private readonly paymentLinksService: PaymentLinksService) {}

  @Post()
  @ApiOperation({ summary: 'Criar novo link de pagamento' })
  create(@Body() dto: CreatePaymentLinkDto, @CurrentUser() user: any) {
    return this.paymentLinksService.create(dto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar links de pagamento (paginado)' })
  findAll(@Query() query: PaginationDto, @CurrentUser() user: any) {
    return this.paymentLinksService.findAll(
      query,
      user.id,
      user.role?.nome ?? 'OPERADOR',
    );
  }

  @Public()
  @Get('public/:token')
  @ApiOperation({ summary: 'Visualização pública do link de pagamento pelo token' })
  findPublic(@Param('token') token: string, @Req() req: Request) {
    const ip = (req.headers['x-forwarded-for'] as string) ?? req.ip ?? '127.0.0.1';
    return this.paymentLinksService.registerView(token, ip);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar link de pagamento por ID ou Token' })
  findOne(@Param('id') id: string) {
    return this.paymentLinksService.findOne(id);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancelar link de pagamento' })
  cancel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.paymentLinksService.cancel(
      id,
      user.id,
      user.role?.nome ?? 'OPERADOR',
    );
  }
}
