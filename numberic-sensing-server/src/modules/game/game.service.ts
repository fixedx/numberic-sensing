import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserContextService } from '@/common/services/user-context.service';
import { Transactional } from '@/common/decorators/transaction.decorator';
import { GameRepository } from './repositories/game.repository';
import { GameRecordRepository } from './repositories/game-record.repository';
import { UserBalanceRepository } from './repositories/user-balance.repository';
import { UserFragmentsRepository } from './repositories/user-fragments.repository';
import { UserLotteryChancesRepository } from './repositories/user-lottery-chances.repository';
import { CreateGameDto } from './dto/create-game.dto';
import { GuessNumberDto } from './dto/guess-number.dto';
import { GameResultDto } from './dto/game-result.dto';

@Injectable()
export class GameService {
  constructor(
    private dataSource: DataSource,
    private userContextService: UserContextService,
    private gameRepository: GameRepository,
    private gameRecordRepository: GameRecordRepository,
    private userBalanceRepository: UserBalanceRepository,
    private userFragmentsRepository: UserFragmentsRepository,
    private userLotteryChancesRepository: UserLotteryChancesRepository,
  ) {}

  /**
   * 创建游戏
   */
  @Transactional()
  async createGame(dto: CreateGameDto): Promise<{ gameId: string }> {
    const userId = this.userContextService.getCurrentUserId();

    // 🔒 参数验证：范围必须在 100-500 之间
    if (dto.rangeMax < 100 || dto.rangeMax > 500) {
      throw new BadRequestException('范围必须在 100-500 之间');
    }

    // 检查是否有进行中的游戏
    const playingGame = await this.gameRepository.findUserPlayingGame(userId);
    if (playingGame) {
      throw new BadRequestException('您有一局游戏正在进行中，请先完成');
    }

    // 计算最大可猜次数
    const maxAttemptsLimit = Math.floor(Math.log2(dto.rangeMax) / 2);

    // 确定实际使用的猜测次数
    let actualMaxAttempts: number;

    if (dto.withHint) {
      // 带提示模式：必须传入maxAttempts，并验证合法性
      if (!dto.maxAttempts) {
        throw new BadRequestException('带提示模式必须指定猜测次数');
      }
      if (dto.maxAttempts < 1 || dto.maxAttempts > maxAttemptsLimit) {
        throw new BadRequestException(
          `猜测次数必须在 1-${maxAttemptsLimit} 之间`,
        );
      }
      actualMaxAttempts = dto.maxAttempts;
    } else {
      // 不带提示模式：固定使用1次猜测，获得最大奖励
      actualMaxAttempts = 1;
    }

    // 检查抽奖机会是否足够
    const chances =
      await this.userLotteryChancesRepository.findOrCreate(userId);
    if (chances.chances < actualMaxAttempts) {
      throw new BadRequestException(
        `抽奖机会不足，需要 ${actualMaxAttempts} 次，当前只有 ${chances.chances} 次`,
      );
    }

    // 扣除抽奖机会（扣除实际使用的猜测次数）
    await this.userLotteryChancesRepository.decreaseChances(
      userId,
      actualMaxAttempts,
    );

    // 使用 PostgreSQL 真随机函数生成目标数字
    // 安全特性：基于 pgcrypto 的 gen_random_bytes()，物理随机源（/dev/urandom）
    // - 加密安全，不可预测，防止通过算法破解
    // - 每次调用结果完全随机，无法复现
    // - 杜绝伪随机算法（如 Math.random）的可预测性漏洞
    const result = await this.dataSource.query(
      'SELECT generate_true_random_number($1, $2) as target_number',
      [1, dto.rangeMax],
    );
    const targetNumber = result[0].target_number;

    // 计算奖励金额（元）
    const rewardAmount = (0.5 * dto.rangeMax) / actualMaxAttempts;

    // 创建游戏
    const game = this.gameRepository.create({
      status: 'PLAYING',
      range_min: 1,
      range_max: dto.rangeMax,
      max_attempts: actualMaxAttempts,
      target_number: targetNumber,
      current_attempts: 0,
      reward_amount: rewardAmount,
      fragment_reward: 0,
      experience_reward: 0,
      started_at: new Date(),
    });

    const saved = await this.gameRepository.save(game);

    return { gameId: saved.id };
  }

  /**
   * 提交猜测
   */
  @Transactional()
  async guessNumber(
    gameId: string,
    dto: GuessNumberDto,
  ): Promise<GameResultDto> {
    const userId = this.userContextService.getCurrentUserId();

    // 查询游戏
    const game = await this.gameRepository.findOneById(gameId);
    if (!game) {
      throw new NotFoundException('游戏不存在');
    }

    if (game.created_by !== userId) {
      throw new BadRequestException('无权操作此游戏');
    }

    if (game.status !== 'PLAYING') {
      throw new BadRequestException('游戏已结束');
    }

    // 验证猜测数字是否在范围内
    if (
      dto.guessedNumber < game.range_min ||
      dto.guessedNumber > game.range_max
    ) {
      throw new BadRequestException(
        `猜测数字必须在 ${game.range_min}-${game.range_max} 之间`,
      );
    }

    // 增加猜测次数
    game.current_attempts += 1;

    // 判断猜测结果
    let hint: string;
    let isCorrect = false;

    if (dto.guessedNumber === game.target_number) {
      hint = 'CORRECT';
      isCorrect = true;
      game.status = 'WON';
    } else if (dto.guessedNumber > game.target_number) {
      hint = 'TOO_HIGH';
    } else {
      hint = 'TOO_LOW';
    }

    // 记录猜测
    const record = this.gameRecordRepository.create({
      game_id: gameId,
      attempt_number: game.current_attempts,
      guessed_number: dto.guessedNumber,
      hint,
      guessed_at: new Date(),
    });
    await this.gameRecordRepository.save(record);


    // 如果达到最大次数且未猜中，游戏失败
    if (!isCorrect && game.current_attempts >= game.max_attempts) {
      game.status = 'LOST';
    }

    // 游戏结束，发放奖励
    if (game.status === 'WON' || game.status === 'LOST') {
      game.ended_at = new Date();
      await this.settleGame(game);
    }

    await this.gameRepository.save(game);

    // 返回结果
    return this.buildGameResult(game, record);
  }

  /**
   * 结算游戏
   */
  private async settleGame(game: any): Promise<void> {
    const userId = game.created_by;

    if (game.status === 'WON') {
      // 成功：发放现金奖励 + 碎片 + 经验
      const cashReward = Number(game.reward_amount);
      const fragmentReward = 5;
      const experienceReward = 50;

      await this.userBalanceRepository.increaseBalance(userId, cashReward);
      await this.userFragmentsRepository.increaseFragments(
        userId,
        fragmentReward,
      );

      game.fragment_reward = fragmentReward;
      game.experience_reward = experienceReward;
    } else if (game.status === 'LOST') {
      // 失败：仅发放碎片安慰奖
      const fragmentReward = 1;

      await this.userFragmentsRepository.increaseFragments(
        userId,
        fragmentReward,
      );

      game.fragment_reward = fragmentReward;
      game.experience_reward = 0;
    }
  }

  /**
   * 构建游戏结果
   */
  private async buildGameResult(
    game: any,
    lastRecord: any,
  ): Promise<GameResultDto> {
    const guessHistory = await this.gameRecordRepository.findByGameId(game.id);

    const result = {
      gameId: game.id,
      status: game.status,
      isSuccess: game.status === 'WON',
      targetNumber: game.target_number,
      attemptNumber: game.current_attempts,
      maxAttempts: game.max_attempts,
      cashReward: Number(game.reward_amount) || 0,
      fragmentReward: game.fragment_reward || 0,
      experienceReward: game.experience_reward || 0,
      guessHistory: guessHistory.map((record) => ({
        attemptNumber: record.attempt_number,
        guessedNumber: record.guessed_number,
        hint: this.translateHint(record.hint),
      })),
    };

    return result;
  }

  /**
   * 翻译提示
   */
  private translateHint(hint: string): string {
    const map: Record<string, string> = {
      CORRECT: '正确',
      TOO_HIGH: '太大',
      TOO_LOW: '太小',
    };
    return map[hint] || hint;
  }

  /**
   * 查询游戏详情
   * 🔒 安全机制：
   * - 游戏进行中(PLAYING)：不返回目标数字，防止作弊
   * - 游戏结束(WIN/LOSE/ABANDONED)：返回目标数字，供用户查看
   * - 测试用户(id=-1)：拥有特殊权限，可在游戏进行中查看目标数字（仅用于测试）
   */
  async getGameDetail(gameId: string): Promise<any> {
    const userId = this.userContextService.getCurrentUserId();

    const game = await this.gameRepository.findOneById(gameId);
    if (!game) {
      throw new NotFoundException('游戏不存在');
    }

    if (game.created_by !== userId) {
      throw new BadRequestException('无权查看此游戏');
    }

    const records = await this.gameRecordRepository.findByGameId(gameId);

    // 🔒 安全控制：只有游戏结束才能看到目标数字
    const shouldShowTargetNumber = game.status !== 'PLAYING';

    return {
      gameId: game.id,
      status: game.status,
      rangeMin: Number(game.range_min) || 1,
      rangeMax: Number(game.range_max) || 100,
      maxAttempts: Number(game.max_attempts) || 1,
      currentAttempts: Number(game.current_attempts) || 0,
      targetNumber: shouldShowTargetNumber ? game.target_number : null,
      rewardAmount: Number(game.reward_amount) || 0,
      fragmentReward: Number(game.fragment_reward) || 0,
      experienceReward: Number(game.experience_reward) || 0,
      startedAt: game.started_at,
      endedAt: game.ended_at,
      guessHistory: records.map((record) => ({
        attemptNumber: record.attempt_number,
        guessedNumber: record.guessed_number,
        hint: this.translateHint(record.hint),
        guessedAt: record.guessed_at,
      })),
    };
  }

  /**
   * 放弃游戏
   */
  @Transactional()
  async abandonGame(gameId: string): Promise<void> {
    const userId = this.userContextService.getCurrentUserId();

    const game = await this.gameRepository.findOneById(gameId);
    if (!game) {
      throw new NotFoundException('游戏不存在');
    }

    if (game.created_by !== userId) {
      throw new BadRequestException('无权操作此游戏');
    }

    if (game.status !== 'PLAYING') {
      throw new BadRequestException('游戏已结束');
    }

    game.status = 'ABANDONED';
    game.ended_at = new Date();

    await this.gameRepository.save(game);
    
    // 注意：放弃游戏不返还抽奖机会，这是游戏规则
  }

  /**
   * 查询用户游戏历史
   */
  async getUserGameHistory(page: number = 1, pageSize: number = 20) {
    const userId = this.userContextService.getCurrentUserId();

    const result = await this.gameRepository.findUserGames(
      userId,
      page,
      pageSize,
    );

    return {
      data: result.data.map((game) => ({
        gameId: game.id,
        status: game.status,
        rangeMax: game.range_max,
        maxAttempts: game.max_attempts,
        currentAttempts: game.current_attempts,
        rewardAmount: game.reward_amount,
        fragmentReward: game.fragment_reward,
        startedAt: game.started_at,
        endedAt: game.ended_at,
      })),
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    };
  }

  /**
   * 查询游戏记录（详细版）
   */
  async getGameRecords(
    page: number = 1,
    pageSize: number = 20,
    status?: string,
  ) {
    const userId = this.userContextService.getCurrentUserId();

    const result = await this.gameRepository.findUserGames(
      userId,
      page,
      pageSize,
      status,
    );

    return {
      data: result.data.map((game) => {
        // 计算消耗成本（每次尝试0.5元）
        const totalCost = game.current_attempts * 0.5;

        // 根据游戏状态确定结果类型
        let resultType: 'WON' | 'LOST' | 'ABANDONED' | 'PLAYING';
        if (game.status === 'WON') {
          resultType = 'WON';
        } else if (game.status === 'LOST') {
          resultType = 'LOST';
        } else if (game.status === 'ABANDONED') {
          resultType = 'ABANDONED';
        } else {
          resultType = 'PLAYING';
        }

        return {
          gameId: game.id,
          result: resultType,
          targetNumber: game.status !== 'PLAYING' ? game.target_number : null,
          minNumber: game.range_min,
          maxNumber: game.range_max,
          attemptCount: game.current_attempts,
          totalCost: totalCost,
          reward: game.status === 'WON' ? game.reward_amount : 0,
          createdAt: game.started_at,
          endedAt: game.ended_at,
        };
      }),
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    };
  }

  /**
   * 查询用户游戏统计
   */
  async getUserGameStats() {
    const userId = this.userContextService.getCurrentUserId();
    return this.gameRepository.getUserGameStats(userId);
  }

  /**
   * 查询用户资产
   */
  async getUserAssets() {
    const userId = this.userContextService.getCurrentUserId();

    const balance = await this.userBalanceRepository.findOrCreate(userId);
    const fragments = await this.userFragmentsRepository.findOrCreate(userId);
    const chances =
      await this.userLotteryChancesRepository.findOrCreate(userId);

    return {
      balance: {
        balance: Number(balance.balance),
        frozenBalance: Number(balance.frozen_balance),
        totalIncome: Number(balance.total_income),
        dailyIncome: Number(balance.daily_income),
        dailyWithdraw: Number(balance.daily_withdraw),
      },
      fragments: {
        fragments: fragments.fragments,
        totalEarned: fragments.total_earned,
        dailyEarned: fragments.daily_earned,
      },
      lotteryChances: {
        chances: chances.chances,
        totalEarned: chances.total_earned,
        totalUsed: chances.total_used,
        dailyEarned: chances.daily_earned,
      },
    };
  }

  /**
   * 计算游戏配置（根据范围计算可选次数和奖励）
   */
  calculateGameConfigs(rangeMax: number): Array<{
    rangeMax: number;
    maxAttempts: number;
    rewardAmount: number;
    successRate: number;
    difficulty: number;
  }> {
    if (rangeMax < 100 || rangeMax > 500) {
      throw new BadRequestException('范围必须在 100-500 之间');
    }

    const configs: Array<{
      rangeMax: number;
      maxAttempts: number;
      rewardAmount: number;
      successRate: number;
      difficulty: number;
    }> = [];

    const maxPossibleAttempts = Math.floor(Math.log2(rangeMax) / 2);

    for (let attempts = 1; attempts <= maxPossibleAttempts; attempts++) {
      const rewardAmount = (0.5 * rangeMax) / attempts;
      const successRate = (attempts / rangeMax) * 100; // ✅ 修复：成功率 = 猜测次数 / 范围

      configs.push({
        rangeMax,
        maxAttempts: attempts,
        rewardAmount: Number(rewardAmount.toFixed(2)),
        successRate: Number(successRate.toFixed(2)),
        difficulty: attempts,
      });
    }

    return configs;
  }
}
