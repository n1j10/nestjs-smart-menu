import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean } from 'class-validator';
import { IsUndefinable } from '../../../common/decorators/validation.decorators.js';
import { CreateTableDto } from './create-table.dto.js';

export class UpdateTableDto extends PartialType(CreateTableDto, { skipNullProperties: false }) {
  @IsUndefinable()
  @IsBoolean()
  isActive?: boolean;
}
