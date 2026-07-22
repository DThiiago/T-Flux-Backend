import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtService } from '@nestjs/jwt';
import { PresenceService } from './presence/presence.service';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
  namespace: 'chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService: JwtService,
    private readonly presenceService: PresenceService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      // Extrai o token do auth handshake
      const token = client.handshake.auth?.token?.replace('Bearer ', '');
      if (!token) {
        client.disconnect();
        return;
      }

      // Valida o token
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'tflux_secret_super_seguro_123',
      });
      const userId = payload.sub;

      const { isFirstConnection } = this.presenceService.connect(userId, client.id);

      // Armazena o userId no socket para uso posterior nos handlers
      client.data.userId = userId;

      // Busca todos os canais que o usuário tem acesso (Canais Globais Corporativos)
      const channels = await this.chatService.getChannelsForUser();

      // Junta o socket em todas as salas desses canais automaticamente
      channels.forEach((channel) => {
        client.join(channel.id);
      });

      // Emite evento de online para os outros apenas se for a primeira conexão do usuário
      if (isFirstConnection) {
        this.server.emit('user_online', { userId });
      }

      this.logger.log(`[Chat] Usuário ${userId} conectado (Socket: ${client.id})`);
    } catch (error: any) {
      this.logger.error(`[Chat] Falha na autenticação do JWT (${client.id}): ${error?.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const { userId, wentOffline } = this.presenceService.disconnect(client.id);
    if (userId && wentOffline) {
      this.server.emit('user_offline', { userId });
      this.logger.log(`[Chat] Usuário ${userId} desconectado (ficou offline)`);
    }
  }

  @SubscribeMessage('join_channel')
  async handleJoinChannel(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { channelId: string },
  ) {
    if (!client.data.userId) return;
    client.join(data.channelId);
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      channelId: string;
      conteudo: string;
      isWhisper?: boolean;
      destinatarioExclusivo?: string;
    },
  ) {
    const userId = client.data.userId;
    if (!userId) return;

    try {
      const message = await this.chatService.saveMessage(
        userId,
        data.channelId,
        data.conteudo,
        data.isWhisper || false,
        data.destinatarioExclusivo,
      );

      this.server.to(data.channelId).emit('new_message', message);
    } catch (error: any) {
      client.emit('error', { message: error.message });
    }
  }

  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string },
  ) {
    const userId = client.data.userId;
    if (!userId) return;

    await this.chatService.markMessageAsRead(data.messageId, userId);
  }

  @SubscribeMessage('typing_start')
  handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { channelId: string; nome: string },
  ) {
    const userId = client.data.userId;
    if (!userId) return;
    client.to(data.channelId).emit('user_typing', {
      userId,
      nome: data.nome,
      channelId: data.channelId,
    });
  }

  @SubscribeMessage('typing_stop')
  handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { channelId: string },
  ) {
    const userId = client.data.userId;
    if (!userId) return;
    client
      .to(data.channelId)
      .emit('user_stopped_typing', { userId, channelId: data.channelId });
  }
}
