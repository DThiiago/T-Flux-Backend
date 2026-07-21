export enum NotificationTipo {
  CHAT = 'CHAT',
  TICKET = 'TICKET',
  ALERTA_POS = 'ALERTA_POS',
  SISTEMA = 'SISTEMA',
  TREINAMENTO = 'TREINAMENTO',
}

export class EmitNotificationDto {
  userId: string;
  tipo: NotificationTipo;
  titulo: string;
  mensagem: string;
  link?: string;
  urgente?: boolean;
}
