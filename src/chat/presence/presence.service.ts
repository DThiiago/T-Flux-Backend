import { Injectable } from '@nestjs/common';

export interface ConnectedUser {
  userId: string;
  socketId: string;
}

@Injectable()
export class PresenceService {
  // Map<userId, Set<socketId>> to support multiple tabs/devices per user
  private readonly userSockets = new Map<string, Set<string>>();
  // Map<socketId, userId>
  private readonly socketToUser = new Map<string, string>();

  /** Register new user socket connection */
  connect(userId: string, socketId: string): { isFirstConnection: boolean } {
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    const sockets = this.userSockets.get(userId)!;
    const isFirstConnection = sockets.size === 0;
    sockets.add(socketId);
    this.socketToUser.set(socketId, userId);

    return { isFirstConnection };
  }

  /** Remove socket connection; returns true if user has no remaining active connections */
  disconnect(socketId: string): { userId: string | null; wentOffline: boolean } {
    const userId = this.socketToUser.get(socketId);
    if (!userId) return { userId: null, wentOffline: false };

    this.socketToUser.delete(socketId);
    const sockets = this.userSockets.get(userId);
    if (sockets) {
      sockets.delete(socketId);
      if (sockets.size === 0) {
        this.userSockets.delete(userId);
        return { userId, wentOffline: true };
      }
    }
    return { userId, wentOffline: false };
  }

  getUserIdBySocket(socketId: string): string | undefined {
    return this.socketToUser.get(socketId);
  }

  isOnline(userId: string): boolean {
    return this.userSockets.has(userId) && (this.userSockets.get(userId)?.size ?? 0) > 0;
  }

  getOnlineUserIds(): string[] {
    return Array.from(this.userSockets.keys());
  }
}
