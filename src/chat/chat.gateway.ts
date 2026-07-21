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
import { ChatService } from './chat.service';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  private activeUsers = new Map<string, string>();

  constructor(
    private chatService: ChatService,
    private jwtService: JwtService,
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
      const payload = this.jwtService.verify(token);
      const userId = payload.sub;

      this.activeUsers.set(userId, client.id);

      // Armazena o userId no socket para uso posterior nos handlers
      client.data.userId = userId;

      // Busca todos os canais que o usurio tem acesso (Canais Globais Corporativos)
      const channels = await this.chatService.getChannelsForUser();

      // Junta o socket em todas as salas desses canais automaticamente
      channels.forEach((channel) => {
        client.join(channel.id);
      });

      // Emite evento de online para os outros
      this.server.emit('user_online', { userId });
    } catch (error) {
      console.error('[WebSocket] Falha na autenticacao do JWT:', error.message);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    if (userId) {
      this.activeUsers.delete(userId);
      this.server.emit('user_offline', { userId });
    }
  }

  // Com o Auto-Join, no precisamos expor "join_channel" explicitamente a menos que
  // tenhamos canais dinmicos. Vamos manter caso precise reentrar.
  @SubscribeMessage('join_channel')
  async handleJoinChannel(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { channelId: string },
  ) {
    if (!client.data.userId) return; // No logado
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
    } catch (error) {
      // Se no tiver permisso (ex: Operador no canal de Comunicados)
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
