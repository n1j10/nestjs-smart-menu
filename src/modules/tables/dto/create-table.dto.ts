import { IsInt, Max, Min } from 'class-validator';

export class CreateTableDto {
  @IsInt()
  @Min(1)
  @Max(10_000)
  number: number;
}
