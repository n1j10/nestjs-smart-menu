import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { QrTokenParamDto } from './dto/qr-token-param.dto.js';
import { OrdersService } from './orders.service.js';

/** Public: customers have no account, and the QR token decides the table. */
@Public()
@Controller('customer/tables/:qrToken')
export class CustomerOrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get()
  findByTable(@Param() { qrToken }: QrTokenParamDto) {
    return this.ordersService.findByTable(qrToken);
  }

  @Post('orders')
  async create(@Param() { qrToken }: QrTokenParamDto, @Body() body: CreateOrderDto) {
    const order = await this.ordersService.create(qrToken, body);
    this.notifications.notifyTable(order.table.id, 'order:created', order);
    return order;
  }
}
