import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { TablesModule } from '../tables/tables.module.js';
import { RealtimeGateway } from './realtime.gateway.js';

@Module({
  imports: [AuthModule, NotificationsModule, TablesModule],
  providers: [RealtimeGateway],
})
export class RealtimeModule {}
