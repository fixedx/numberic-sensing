import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserContextService } from '@/common/services/user-context.service';
import { Transactional } from '@/common/decorators/transaction.decorator';
import { SignInRecordRepository } from './repositories/sign-in-record.repository';
import { AdRewardRecordRepository } from './repositories/ad-reward-record.repository';
import { UserFragmentsRepository } from '@/modules/game/repositories/user-fragments.repository';
import { UserLotteryChancesRepository } from '@/modules/game/repositories/user-lottery-chances.repository';
import { UserBalanceRepository } from '@/modules/game/repositories/user-balance.repository';
import { SystemConfigService } from '@/modules/system-config/services/system-config.service';

@Injectable()
export class WelfareService {
  constructor(
    private dataSource: DataSource,
    private userContextService: UserContextService,
    private signInRecordRepository: SignInRecordRepository,
    private adRewardRecordRepository: AdRewardRecordRepository,
    private userFragmentsRepository: UserFragmentsRepository,
    private userLotteryChancesRepository: UserLotteryChancesRepository,
    private userBalanceRepository: UserBalanceRepository,
    private systemConfigService: SystemConfigService,
  ) {}

  /**
   * 每日签到
   */
  @Transactional()
  async dailySignIn() {
    const userId = this.userContextService.getCurrentUserId();

    // 检查今日是否已签到
    const todayRecord =
      await this.signInRecordRepository.findTodayRecord(userId);
    if (todayRecord) {
      throw new BadRequestException('今日已签到');
    }

    // 查询最近一次签到记录
    const latestRecord =
      await this.signInRecordRepository.findLatestRecord(userId);

    // 计算连续签到天数
    let consecutiveDays = 1;
    if (latestRecord) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      const lastSignDate = new Date(latestRecord.sign_date);
      lastSignDate.setHours(0, 0, 0, 0);

      if (lastSignDate.getTime() === yesterday.getTime()) {
        consecutiveDays = latestRecord.consecutive_days + 1;
      }
    }

    // 从系统配置读取签到奖励（7天轮回制）
    const config = await this.systemConfigService.getConfig('sign_in_reward');
    const dailyRewards = config.dailyRewards || [];

    // 计算在7天轮回中的位置（1-7）
    const dayInCycle = ((consecutiveDays - 1) % 7) + 1;

    // 找到对应天数的奖励
    const reward = dailyRewards.find((r: any) => r.day === dayInCycle);

    const fragmentReward = reward?.fragments || 0;
    const lotteryChanceReward = reward?.chances || 0;
    const cashReward = 0; // 不再发放现金奖励

    // 发放碎片奖励
    if (fragmentReward > 0) {
      await this.userFragmentsRepository.increaseFragments(
        userId,
        fragmentReward,
      );
    }

    // 发放抽奖机会奖励
    if (lotteryChanceReward > 0) {
      await this.userLotteryChancesRepository.increaseChances(
        userId,
        lotteryChanceReward,
      );
    }

    // 创建签到记录
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const record = this.signInRecordRepository.create({
      user_id: userId,
      sign_date: today,
      consecutive_days: consecutiveDays,
      fragment_reward: fragmentReward,
      lottery_chance_reward: lotteryChanceReward,
      cash_reward: cashReward,
    });

    await this.signInRecordRepository.save(record);

    return {
      message: '签到成功',
      consecutiveDays,
      fragmentReward,
      lotteryChanceReward,
      cashReward,
    };
  }

  /**
   * 查询签到状态
   */
  async getSignInStatus() {
    const userId = this.userContextService.getCurrentUserId();

    const todayRecord =
      await this.signInRecordRepository.findTodayRecord(userId);
    const latestRecord =
      await this.signInRecordRepository.findLatestRecord(userId);

    return {
      hasSigned: !!todayRecord,
      consecutiveDays: latestRecord?.consecutive_days || 0,
    };
  }

  /**
   * 获取当前签到奖励（预览）
   * 根据用户的连续签到天数计算今日应得奖励
   */
  async getSignInReward() {
    const userId = this.userContextService.getCurrentUserId();

    // 获取签到状态
    const todayRecord =
      await this.signInRecordRepository.findTodayRecord(userId);
    const latestRecord =
      await this.signInRecordRepository.findLatestRecord(userId);

    // 计算连续签到天数（如果今日未签到，预计算明日的天数）
    let consecutiveDays = 1;
    if (latestRecord && !todayRecord) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      const lastSignDate = new Date(latestRecord.sign_date);
      lastSignDate.setHours(0, 0, 0, 0);

      // 如果昨天签到了，今天是连续的
      if (lastSignDate.getTime() === yesterday.getTime()) {
        consecutiveDays = latestRecord.consecutive_days + 1;
      }
    } else if (latestRecord && todayRecord) {
      // 今天已签到，返回当前天数
      consecutiveDays = latestRecord.consecutive_days;
    }

    // 从系统配置读取签到奖励（7天轮回制）
    const config = await this.systemConfigService.getConfig('sign_in_reward');
    const dailyRewards = config.dailyRewards || [];

    // 返回完整的7天奖励配置
    return dailyRewards.map((reward: any) => ({
      dayInCycle: reward.day,
      fragments: reward.fragments || 0,
      chances: reward.chances || 0,
    }));
  }

  /**
   * 观看广告获得奖励
   * 奖励从系统配置读取，无次数限制
   */
  @Transactional()
  async watchAdReward() {
    const userId = this.userContextService.getCurrentUserId();

    // 从系统配置获取广告奖励
    const config = await this.systemConfigService.getConfig('ad_reward');
    const fragmentReward = config.fragmentsPerAd || 3;
    const chanceReward = config.chancesPerAd || 1;

    // 发放奖励：抽奖机会 + 碎片
    await this.userFragmentsRepository.increaseFragments(
      userId,
      fragmentReward,
    );
    await this.userLotteryChancesRepository.increaseChances(userId, chanceReward);

    // 创建或更新记录
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let record = await this.adRewardRecordRepository.findTodayRecord(userId);

    if (record) {
      record.daily_count += 1;
      record.fragment_reward += fragmentReward;
    } else {
      record = this.adRewardRecordRepository.create({
        user_id: userId,
        watch_date: today,
        daily_count: 1,
        fragment_reward: fragmentReward,
      });
    }

    await this.adRewardRecordRepository.save(record);

    return {
      message: '观看成功',
      fragmentReward,
      lotteryChanceReward: chanceReward,
      totalWatchCount: record.daily_count,
    };
  }

  /**
   * 查询广告观看状态
   */
  async getAdWatchStatus() {
    const userId = this.userContextService.getCurrentUserId();

    const watchCount =
      await this.adRewardRecordRepository.getTodayWatchCount(userId);

    return {
      watchCount,
      message: '观看广告无次数限制',
    };
  }

  /**
   * 碎片兑换抽奖机会
   */
  @Transactional()
  async exchangeFragmentToChance(count: number = 1) {
    const userId = this.userContextService.getCurrentUserId();

    // 从系统配置获取兑换比例
    const config =
      await this.systemConfigService.getConfig('fragment_exchange');
    const fragmentCost = config.toChances.fragmentCost;

    const requiredFragments = count * fragmentCost;

    // 扣除碎片
    await this.userFragmentsRepository.decreaseFragments(
      userId,
      requiredFragments,
    );

    // 增加抽奖机会
    await this.userLotteryChancesRepository.increaseChances(userId, count);

    return {
      message: '兑换成功',
      fragmentsUsed: requiredFragments,
      chancesGained: count,
    };
  }

  /**
   * 碎片兑换现金
   */
  @Transactional()
  async exchangeFragmentToCash(fragmentCount: number) {
    const userId = this.userContextService.getCurrentUserId();

    // 从系统配置获取兑换比例
    const config =
      await this.systemConfigService.getConfig('fragment_exchange');
    const fragmentCost = config.toCash.fragmentCost;
    const cashAmount = config.toCash.cashAmount;

    // 必须是配置数量的倍数
    if (fragmentCount % fragmentCost !== 0) {
      throw new BadRequestException(`碎片数量必须是 ${fragmentCost} 的倍数`);
    }

    // 计算现金
    const totalCash = (fragmentCount / fragmentCost) * cashAmount;

    // 扣除碎片
    await this.userFragmentsRepository.decreaseFragments(userId, fragmentCount);

    // 增加余额
    await this.userBalanceRepository.increaseBalance(userId, totalCash);

    return {
      message: '兑换成功',
      usedFragments: fragmentCount,
      gainedCash: totalCash,
    };
  }
}
