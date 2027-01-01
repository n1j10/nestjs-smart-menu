import { Type } from 'class-transformer';
import { IsId } from '../decorators/validation.decorators.js';

/** The :id part of an address. */
export class IdParamDto {
  @Type(() => Number)
  @IsId()
  id: number;
}
