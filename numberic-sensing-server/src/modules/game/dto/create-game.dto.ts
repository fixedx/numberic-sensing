import { IsInt, Min, Max, IsBoolean, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateGameDto {
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(500)
  rangeMax: number;

  @Type(() => Boolean)
  @IsBoolean()
  withHint: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxAttempts?: number;
}
