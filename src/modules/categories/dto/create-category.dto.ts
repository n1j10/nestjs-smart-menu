import { IsBoolean } from 'class-validator';
import { IsName, IsSortOrder, IsUndefinable } from '../../../common/decorators/validation.decorators.js';

export class CreateCategoryDto {
  @IsName()
  name: string;

  @IsUndefinable()
  @IsSortOrder()
  sortOrder?: number;

  @IsUndefinable()
  @IsBoolean()
  isActive?: boolean;
}
