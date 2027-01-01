import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { NotEmptyPipe } from '../../common/pipes/not-empty.pipe.js';
import { AuthUserDto } from '../auth/dto/auth-user.dto.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UsersService } from './users.service.js';

@Roles('ADMIN')
@Controller('admin/users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Post()
  create(@Body() body: CreateUserDto) {
    return this.usersService.create(body);
  }

  @Patch(':id')
  async update(
    @Param() { id }: IdParamDto,
    @Body(NotEmptyPipe) body: UpdateUserDto,
    @CurrentUser() currentUser: AuthUserDto,
  ) {
    const user = await this.usersService.update(id, body, currentUser.id);
    if (!user.isActive) this.notifications.disconnectUser(user.id);
    return user;
  }
}
