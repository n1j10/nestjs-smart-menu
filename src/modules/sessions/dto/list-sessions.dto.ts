import { SessionStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';

export class ListSessionsDto extends PaginationDto {
  @IsEnum(SessionStatus)
  status: SessionStatus = SessionStatus.OPEN;
}
