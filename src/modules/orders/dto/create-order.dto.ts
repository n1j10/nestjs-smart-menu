import { ArrayMaxSize, ArrayUnique, IsArray, IsInt, Max, Min } from 'class-validator';
import {
  IsId,
  IsListOf,
  IsText,
  IsUndefinable,
} from '../../../common/decorators/validation.decorators.js';

const MAX_NOTE = 300;

export class CreateOrderItemDto {
  @IsId()
  sizeId: number;

  @IsInt()
  @Min(1)
  @Max(20)
  quantity: number;

  @IsUndefinable()
  @IsText(MAX_NOTE)
  note?: string;

  @IsArray()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsId({ each: true })
  addOnIds: number[] = [];
}

/** Prices are never read from the customer. */
export class CreateOrderDto {
  @IsUndefinable()
  @IsText(MAX_NOTE)
  note?: string;

  @IsListOf(() => CreateOrderItemDto, 30)
  items: CreateOrderItemDto[];
}
