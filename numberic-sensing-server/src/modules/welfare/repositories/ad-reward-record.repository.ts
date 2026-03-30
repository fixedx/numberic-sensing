import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { AdRewardRecordEntity } from '../entities/ad-reward-record.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class AdRewardRecordRepository extends BaseRepository<AdRewardRecordEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(AdRewardRecordEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 查询用户今日观看记录
   */
  async findTodayRecord(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .andWhere('entity.watch_date = :today', { today })
      .getOne();
  }

  /**
   * 查询用户今日观看次数
   */
  async getTodayWatchCount(userId: string): Promise<number> {
    const record = await this.findTodayRecord(userId);
    return record ? record.daily_count : 0;
  }
}
