export class GameResultDto {
  gameId: string;
  status: string;
  isSuccess: boolean;
  targetNumber: number;
  attemptNumber: number;
  maxAttempts: number;
  cashReward: number;
  fragmentReward: number;
  experienceReward: number;
  guessHistory: Array<{
    attemptNumber: number;
    guessedNumber: number;
    hint: string;
  }>;
}
