import { Injectable, Inject, Logger } from '@nestjs/common';
import { STORAGE_PROVIDER } from './storage/storage.interface';
import type { IStorageProvider } from './storage/storage.interface';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);

  constructor(
    @Inject(STORAGE_PROVIDER) private readonly storage: IStorageProvider,
  ) {}

  async uploadAvatar(file: any): Promise<string> {
    this.logger.log(`Uploading avatar: ${file.originalname}`);
    return this.storage.upload(file, 'avatars');
  }

  async uploadManual(file: any): Promise<string> {
    this.logger.log(`Uploading manual: ${file.originalname}`);
    return this.storage.upload(file, 'manuals');
  }

  async uploadTicketAttachment(file: any, ticketId: string): Promise<string> {
    this.logger.log(
      `Uploading ticket attachment [${ticketId}]: ${file.originalname}`,
    );
    return this.storage.upload(file, `tickets/${ticketId}`);
  }

  async uploadChatAttachment(
    file: any,
    conversationId: string,
  ): Promise<string> {
    this.logger.log(
      `Uploading chat attachment [${conversationId}]: ${file.originalname}`,
    );
    return this.storage.upload(file, `chat/${conversationId}`);
  }

  async deleteFile(url: string): Promise<void> {
    this.logger.log(`Deleting file: ${url}`);
    return this.storage.delete(url);
  }
}
