import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { ShareRecordEntity } from '../entities/share-record.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class ShareRecordRepository extends BaseRepository<ShareRecordEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(ShareRecordEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 根据用户ID和分享类型查询分享记录
   */
  async findByUserIdAndType(userId: string, shareType: string) {
    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .andWhere('entity.share_type = :shareType', { shareType })
      .getMany();
  }

  /**
   * 统计用户分享次数
   */
  async countByUserId(userId: string): Promise<number> {
    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .getCount();
  }
}
