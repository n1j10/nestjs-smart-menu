import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { AuthUserDto } from '../auth/dto/auth-user.dto.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { ListSessionsDto } from './dto/list-sessions.dto.js';
import { OpenSessionDto } from './dto/open-session.dto.js';
import { SessionsService } from './sessions.service.js';

@Roles('CASHIER', 'ADMIN')
@Controller('sessions')
export class SessionsController {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get()
  findAll(@Query() query: ListSessionsDto) {
    return this.sessionsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param() { id }: IdParamDto) {
    return this.sessionsService.findOne(id);
  }

  @Post()
  async open(@Body() { tableId }: OpenSessionDto, @CurrentUser() user: AuthUserDto) {
    const session = await this.sessionsService.open(tableId, user.id);
    const { id, table } = session;
    this.notifications.notifyTable(tableId, 'session:opened', { id, table });
    return session;
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  async close(@Param() { id }: IdParamDto) {
    const session = await this.sessionsService.close(id);
    const { tableId, table } = session;
    this.notifications.notifyTable(tableId, 'session:closed', { id, table });
    return session;
  }
}
