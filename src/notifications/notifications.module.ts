import { Module } from '@nestjs/common';
import { NotificationService } from './in-app/notification.service';
import { NotificationController } from './in-app/notification.controller';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [DatabaseModule],
  providers: [NotificationService],
  controllers: [NotificationController],
  exports: [NotificationService],
})
export class NotificationsModule {}
