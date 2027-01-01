import { IsBoolean } from 'class-validator';
import {
  IsId,
  IsName,
  IsPrice,
  IsSortOrder,
  IsUndefinable,
} from '../../../common/decorators/validation.decorators.js';

export class CreateProductSizeDto {
  @IsName()
  name: string;

  @IsPrice()
  price: number;

  @IsUndefinable()
  @IsBoolean()
  isAvailable?: boolean;

  @IsUndefinable()
  @IsSortOrder()
  sortOrder?: number;
}

/** With an id it changes that size, without one it adds a new size. */
export class UpdateProductSizeDto extends CreateProductSizeDto {
  @IsUndefinable()
  @IsId()
  id?: number;
}
