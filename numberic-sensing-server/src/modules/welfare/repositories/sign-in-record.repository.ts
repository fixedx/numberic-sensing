import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { SignInRecordEntity } from '../entities/sign-in-record.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class SignInRecordRepository extends BaseRepository<SignInRecordEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(SignInRecordEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 查询用户今日签到记录
   */
  async findTodayRecord(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .andWhere('entity.sign_date = :today', { today })
      .getOne();
  }

  /**
   * 查询用户最近签到记录
   */
  async findLatestRecord(userId: string) {
    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .orderBy('entity.sign_date', 'DESC')
      .getOne();
  }
}
