import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

const MAX_LIMIT = 100;

/** Query of the long lists; without it the first 100 rows are returned. */
export class PaginationDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_LIMIT)
  limit = MAX_LIMIT;
}

export const toPage = ({ page, limit }: PaginationDto) => ({
  skip: (page - 1) * limit,
  take: limit,
});
