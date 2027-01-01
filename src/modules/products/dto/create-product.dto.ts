import { ArrayMaxSize, IsArray, IsBoolean, IsOptional } from 'class-validator';
import {
  IsHttpUrl,
  IsId,
  IsListOf,
  IsName,
  IsSortOrder,
  IsText,
  IsUndefinable,
} from '../../../common/decorators/validation.decorators.js';
import { CreateProductSizeDto } from './product-size.dto.js';

export const MAX_SIZES = 20;

export class CreateProductDto {
  @IsId()
  categoryId: number;

  @IsName()
  name: string;

  @IsOptional()
  @IsText(500)
  description?: string | null;

  @IsOptional()
  @IsHttpUrl()
  imageUrl?: string | null;

  @IsUndefinable()
  @IsBoolean()
  isAvailable?: boolean;

  @IsUndefinable()
  @IsSortOrder()
  sortOrder?: number;

  @IsUndefinable()
  @IsArray()
  @ArrayMaxSize(50)
  @IsId({ each: true })
  addOnIds?: number[];

  @IsListOf(() => CreateProductSizeDto, MAX_SIZES)
  sizes: CreateProductSizeDto[];
}
