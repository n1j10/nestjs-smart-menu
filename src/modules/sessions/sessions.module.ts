import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
