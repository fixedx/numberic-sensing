import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { UserFragmentsEntity } from '../entities/user-fragments.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class UserFragmentsRepository extends BaseRepository<UserFragmentsEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(UserFragmentsEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 根据用户ID查询碎片
   */
  async findByUserId(userId: string) {
    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .getOne();
  }

  /**
   * 创建用户碎片记录（如果不存在）
   */
  async findOrCreate(userId: string): Promise<UserFragmentsEntity> {
    let fragments = await this.findByUserId(userId);

    if (!fragments) {
      fragments = this.create({
        user_id: userId,
        fragments: 0,
        total_earned: 0,
        daily_earned: 0,
      });
      await this.save(fragments);
    }

    return fragments;
  }

  /**
   * 增加碎片
   */
  async increaseFragments(userId: string, amount: number) {
    const fragments = await this.findOrCreate(userId);

    fragments.fragments += amount;
    fragments.total_earned += amount;
    fragments.daily_earned += amount;
    fragments.last_earned_at = new Date();

    return this.save(fragments);
  }

  /**
   * 减少碎片
   */
  async decreaseFragments(userId: string, amount: number) {
    const fragments = await this.findOrCreate(userId);

    if (fragments.fragments < amount) {
      throw new Error('碎片不足');
    }

    fragments.fragments -= amount;

    return this.save(fragments);
  }
}
