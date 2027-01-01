import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AdminTablesController } from './admin-tables.controller.js';
import { TablesController } from './tables.controller.js';
import { TablesService } from './tables.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [TablesController, AdminTablesController],
  providers: [TablesService],
  exports: [TablesService],
})
export class TablesModule {}
