import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { NotEmptyPipe } from '../../common/pipes/not-empty.pipe.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CreateTableDto } from './dto/create-table.dto.js';
import { UpdateTableDto } from './dto/update-table.dto.js';
import { TablesService } from './tables.service.js';

@Roles('ADMIN')
@Controller('admin/tables')
export class AdminTablesController {
  constructor(
    private readonly tablesService: TablesService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get()
  findAll() {
    return this.tablesService.findAllWithQr();
  }

  @Post()
  async create(@Body() body: CreateTableDto) {
    const table = await this.tablesService.create(body);
    this.notifications.notifyStaff('tables:updated');
    return table;
  }

  @Patch(':id')
  async update(@Param() { id }: IdParamDto, @Body(NotEmptyPipe) body: UpdateTableDto) {
    const table = await this.tablesService.update(id, body);
    if (!table.isActive) this.notifications.disconnectTable(id);
    this.notifications.notifyStaff('tables:updated');
    return table;
  }

  @Post(':id/renew-qr')
  @HttpCode(HttpStatus.OK)
  async renewQrToken(@Param() { id }: IdParamDto) {
    const table = await this.tablesService.renewQrToken(id);
    this.notifications.disconnectTable(id);
    return table;
  }

  @Delete(':id')
  async remove(@Param() { id }: IdParamDto) {
    await this.tablesService.remove(id);
    this.notifications.disconnectTable(id);
    this.notifications.notifyStaff('tables:updated');
  }
}
