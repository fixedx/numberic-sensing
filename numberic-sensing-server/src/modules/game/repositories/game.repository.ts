import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { GameEntity } from '../entities/game.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class GameRepository extends BaseRepository<GameEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(GameEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 查询用户的游戏列表
   */
  async findUserGames(
    userId: string,
    page: number = 1,
    pageSize: number = 20,
    status?: string,
  ) {
    const whereCondition: Record<string, any> = { created_by: userId };

    // 如果指定了状态筛选
    if (status && status !== 'ALL') {
      whereCondition.status = status;
    }

    return this.paginate(page, pageSize, {
      where: whereCondition,
      order: { created_at: 'DESC' },
    });
  }

  /**
   * 查询用户进行中的游戏
   */
  async findUserPlayingGame(userId: string) {
    return this.getQuery()
      .where('entity.created_by = :userId', { userId })
      .andWhere('entity.status = :status', { status: 'PLAYING' })
      .getOne();
  }

  /**
   * 统计用户游戏数据
   */
  async getUserGameStats(userId: string) {
    // 查询总局数
    const total = await this.getQuery()
      .where('entity.created_by = :userId', { userId })
      .getCount();

    // 查询胜利局数
    const won = await this.getQuery()
      .where('entity.created_by = :userId', { userId })
      .andWhere('entity.status = :status', { status: 'WON' })
      .getCount();

    // 查询失败局数
    const lost = await this.getQuery()
      .where('entity.created_by = :userId', { userId })
      .andWhere('entity.status IN (:...statuses)', {
        statuses: ['LOST', 'ABANDONED'],
      })
      .getCount();

    // 计算累计奖励
    const rewardsResult = await this.getQuery()
      .select('SUM(entity.reward_amount)', 'totalRewards')
      .where('entity.created_by = :userId', { userId })
      .andWhere('entity.status = :status', { status: 'WON' })
      .getRawOne();

    return {
      totalGames: total,
      winCount: won,
      loseCount: lost,
      winRate: total > 0 ? ((won / total) * 100).toFixed(2) : '0.00',
      totalRewards: Number(rewardsResult?.totalRewards || 0),
    };
  }
}
