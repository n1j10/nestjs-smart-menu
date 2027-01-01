import { IsId } from '../../../common/decorators/validation.decorators.js';

export class OpenSessionDto {
  @IsId()
  tableId: number;
}
