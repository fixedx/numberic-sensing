import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { UserBalanceEntity } from '../entities/user-balance.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class UserBalanceRepository extends BaseRepository<UserBalanceEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(UserBalanceEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 根据用户ID查询余额
   */
  async findByUserId(userId: string) {
    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .getOne();
  }

  /**
   * 创建用户余额记录（如果不存在）
   */
  async findOrCreate(userId: string): Promise<UserBalanceEntity> {
    let balance = await this.findByUserId(userId);

    if (!balance) {
      balance = this.create({
        user_id: userId,
        balance: 0,
        frozen_balance: 0,
        total_income: 0,
        daily_income: 0,
        daily_withdraw: 0,
      });
      await this.save(balance);
    }

    return balance;
  }

  /**
   * 增加余额
   */
  async increaseBalance(userId: string, amount: number) {
    const balance = await this.findOrCreate(userId);

    balance.balance = Number(balance.balance) + amount;
    balance.total_income = Number(balance.total_income) + amount;
    balance.daily_income = Number(balance.daily_income) + amount;
    balance.last_income_at = new Date();

    return this.save(balance);
  }

  /**
   * 冻结余额（提现时）
   */
  async freezeBalance(userId: string, amount: number) {
    const balance = await this.findOrCreate(userId);

    if (Number(balance.balance) < amount) {
      throw new Error('余额不足');
    }

    balance.balance = Number(balance.balance) - amount;
    balance.frozen_balance = Number(balance.frozen_balance) + amount;

    return this.save(balance);
  }

  /**
   * 解冻余额（提现失败时）
   */
  async unfreezeBalance(userId: string, amount: number) {
    const balance = await this.findOrCreate(userId);

    balance.balance = Number(balance.balance) + amount;
    balance.frozen_balance = Number(balance.frozen_balance) - amount;

    return this.save(balance);
  }

  /**
   * 解冻并扣除余额（提现成功时）
   */
  async unfreezeAndDeduct(userId: string, amount: number) {
    const balance = await this.findOrCreate(userId);

    // 只需要减少冻结余额即可（因为在冻结时已经从余额中扣除了）
    balance.frozen_balance = Number(balance.frozen_balance) - amount;
    balance.daily_withdraw = Number(balance.daily_withdraw) + amount;

    return this.save(balance);
  }
}
