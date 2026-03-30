import { IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class GuessNumberDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  guessedNumber: number;
}
