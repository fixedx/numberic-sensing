import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { UserLotteryChancesEntity } from '../entities/user-lottery-chances.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class UserLotteryChancesRepository extends BaseRepository<UserLotteryChancesEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(UserLotteryChancesEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 根据用户ID查询抽奖机会
   */
  async findByUserId(userId: string) {
    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .getOne();
  }

  /**
   * 创建用户抽奖机会记录（如果不存在）
   */
  async findOrCreate(userId: string): Promise<UserLotteryChancesEntity> {
    let chances = await this.findByUserId(userId);

    if (!chances) {
      chances = this.create({
        user_id: userId,
        chances: 0, // 初始为0，由首次登录奖励发放
        total_earned: 0,
        total_used: 0,
        daily_earned: 0,
      });
      await this.save(chances);
    }

    return chances;
  }

  /**
   * 增加抽奖机会
   */
  async increaseChances(userId: string, amount: number) {
    const chances = await this.findOrCreate(userId);

    chances.chances += amount;
    chances.total_earned += amount;
    chances.daily_earned += amount;
    chances.last_earned_at = new Date();

    return this.save(chances);
  }

  /**
   * 减少抽奖机会
   */
  async decreaseChances(userId: string, amount: number = 1) {
    const chances = await this.findOrCreate(userId);

    if (chances.chances < amount) {
      throw new Error('抽奖机会不足');
    }

    chances.chances -= amount;
    chances.total_used += amount;

    return this.save(chances);
  }
}
