import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { AuthUserDto } from '../auth/dto/auth-user.dto.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { ListOrdersDto } from './dto/list-orders.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { OrdersService } from './orders.service.js';

/** For any staff member; the service decides which statuses each role may set. */
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get()
  findAll(@Query() query: ListOrdersDto) {
    return this.ordersService.findAll(query);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param() { id }: IdParamDto,
    @Body() { status }: UpdateOrderStatusDto,
    @CurrentUser() user: AuthUserDto,
  ) {
    const order = await this.ordersService.updateStatus(id, status, user.role);
    this.notifications.notifyTable(order.table.id, 'order:updated', order);
    return order;
  }
}
