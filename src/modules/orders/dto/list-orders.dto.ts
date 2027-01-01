import { OrderStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';
import { IsUndefinable } from '../../../common/decorators/validation.decorators.js';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

export class ListOrdersDto extends PaginationDto {
  @IsUndefinable()
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}
