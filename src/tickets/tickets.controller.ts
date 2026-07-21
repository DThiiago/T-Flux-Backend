import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Request,
  Query,
} from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { ReportsService } from '../reports/reports.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { ReplyTicketDto } from './dto/reply-ticket.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermission } from '../common/decorators/require-permission.decorator';
import { TicketStatus } from '@prisma/client';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Tickets')
@ApiBearerAuth()
@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly ticketsService: TicketsService,
    private readonly reportsService: ReportsService,
  ) {}

  @Post()
  create(@Request() req: any, @Body() createTicketDto: CreateTicketDto) {
    const user = req.user;
    return this.ticketsService.create(user.sub, createTicketDto);
  }

  @Get()
  findAll(@Request() req: any, @Query('status') status?: TicketStatus) {
    const user = { id: req.user.sub, role: req.user.role };
    return this.ticketsService.findAll(user, status);
  }

  @Get(':id')
  findOne(@Request() req: any, @Param('id') id: string) {
    const user = { id: req.user.sub, role: req.user.role };
    return this.ticketsService.findOne(id, user);
  }

  @Patch(':id')
  update(
    @Request() req: any,
    @Param('id') id: string,
    @Body() updateTicketDto: UpdateTicketDto,
  ) {
    const user = { id: req.user.sub, role: req.user.role, nome: req.user.nome };
    return this.ticketsService.update(id, user, updateTicketDto);
  }

  @Post(':id/messages')
  reply(
    @Request() req: any,
    @Param('id') id: string,
    @Body() replyTicketDto: ReplyTicketDto,
  ) {
    const user = { id: req.user.sub, nome: req.user.nome, role: req.user.role };
    return this.ticketsService.reply(id, user, replyTicketDto);
  }
}
