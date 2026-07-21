import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Controller, Get, Patch, Param, Query, Req } from '@nestjs/common';
import { NotificationService } from './notification.service';
import type { Request } from 'express';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  findAll(
    @Req() req: Request,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const user = (req as any).user;
    return this.notificationService.findAll(
      user.id,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get('unread-count')
  countUnread(@Req() req: Request) {
    const user = (req as any).user;
    return this.notificationService
      .countUnread(user.id)
      .then((count) => ({ count }));
  }

  @Patch(':id/read')
  markRead(@Param('id') id: string, @Req() req: Request) {
    const user = (req as any).user;
    return this.notificationService
      .markRead(id, user.id)
      .then(() => ({ ok: true }));
  }

  @Patch('read-all')
  markAllRead(@Req() req: Request) {
    const user = (req as any).user;
    return this.notificationService
      .markAllRead(user.id)
      .then(() => ({ ok: true }));
  }
}
