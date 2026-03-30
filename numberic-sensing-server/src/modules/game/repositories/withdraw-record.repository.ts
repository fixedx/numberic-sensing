import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { WithdrawRecordEntity } from '../entities/withdraw-record.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class WithdrawRecordRepository extends BaseRepository<WithdrawRecordEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(WithdrawRecordEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 查询用户提现记录
   */
  async findUserWithdraws(
    userId: string,
    page: number = 1,
    pageSize: number = 20,
  ) {
    return this.paginate(page, pageSize, {
      where: { user_id: userId },
      order: { created_at: 'DESC' },
    });
  }

  /**
   * 查询用户今日提现总额
   */
  async getTodayWithdrawAmount(userId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const records = await this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .andWhere('entity.status = :status', { status: 'SUCCESS' })
      .andWhere('entity.created_at >= :today', { today })
      .getMany();

    return records.reduce((sum, record) => sum + Number(record.amount), 0);
  }
}
