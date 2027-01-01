import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsBoolean } from 'class-validator';
import { IsUndefinable } from '../../../common/decorators/validation.decorators.js';
import { CreateUserDto } from './create-user.dto.js';

/** The username cannot change. */
export class UpdateUserDto extends PartialType(OmitType(CreateUserDto, ['username']), {
  skipNullProperties: false,
}) {
  @IsUndefinable()
  @IsBoolean()
  isActive?: boolean;
}
