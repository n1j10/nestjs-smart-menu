import { Module, RequestMethod, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { orderLimiter } from '../../common/middlewares/rate-limit.middleware.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { TablesModule } from '../tables/tables.module.js';
import { CustomerOrdersController } from './customer-orders.controller.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [NotificationsModule, TablesModule],
  controllers: [CustomerOrdersController, OrdersController],
  providers: [OrdersService],
})
export class OrdersModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(orderLimiter)
      .forRoutes({ path: 'customer/tables/:qrToken/orders', method: RequestMethod.POST });
  }
}
