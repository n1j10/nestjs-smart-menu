import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsListOf, IsUndefinable } from '../../../common/decorators/validation.decorators.js';
import { CreateProductDto, MAX_SIZES } from './create-product.dto.js';
import { UpdateProductSizeDto } from './product-size.dto.js';

export class UpdateProductDto extends PartialType(OmitType(CreateProductDto, ['sizes']), {
  skipNullProperties: false,
}) {
  /** The whole list: sizes missing from it are deleted. */
  @IsUndefinable()
  @IsListOf(() => UpdateProductSizeDto, MAX_SIZES)
  sizes?: UpdateProductSizeDto[];
}
