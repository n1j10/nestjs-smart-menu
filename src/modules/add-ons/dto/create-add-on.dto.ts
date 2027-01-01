import { IsBoolean } from 'class-validator';
import { IsName, IsPrice, IsUndefinable } from '../../../common/decorators/validation.decorators.js';

export class CreateAddOnDto {
  @IsName()
  name: string;

  @IsPrice()
  price: number;

  @IsUndefinable()
  @IsBoolean()
  isAvailable?: boolean;
}
