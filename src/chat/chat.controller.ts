import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { ChatService } from './chat.service';

@ApiTags('Chat')
@ApiBearerAuth()
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('channels')
  async getChannels() {
    return this.chatService.getChannelsForUser();
  }

  @Get('channels/:id/messages')
  async getMessages(
    @Param('id') channelId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.chatService.getChannelMessages(
      channelId,
      Number(page || 1),
      Number(limit || 50),
    );
  }
}
