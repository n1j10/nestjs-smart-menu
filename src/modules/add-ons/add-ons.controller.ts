import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { NotEmptyPipe } from '../../common/pipes/not-empty.pipe.js';
import { AddOnsService } from './add-ons.service.js';
import { CreateAddOnDto } from './dto/create-add-on.dto.js';
import { UpdateAddOnDto } from './dto/update-add-on.dto.js';

@Roles('ADMIN')
@Controller('admin/add-ons')
export class AddOnsController {
  constructor(private readonly addOnsService: AddOnsService) {}

  @Get()
  findAll() {
    return this.addOnsService.findAll();
  }

  @Post()
  create(@Body() body: CreateAddOnDto) {
    return this.addOnsService.create(body);
  }

  @Patch(':id')
  update(@Param() { id }: IdParamDto, @Body(NotEmptyPipe) body: UpdateAddOnDto) {
    return this.addOnsService.update(id, body);
  }

  @Delete(':id')
  remove(@Param() { id }: IdParamDto) {
    return this.addOnsService.remove(id);
  }
}
