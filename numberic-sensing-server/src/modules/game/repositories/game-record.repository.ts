import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { GameRecordEntity } from '../entities/game-record.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class GameRecordRepository extends BaseRepository<GameRecordEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(GameRecordEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 查询游戏的所有猜测记录
   */
  async findByGameId(gameId: string) {
    return this.getQuery()
      .where('entity.game_id = :gameId', { gameId })
      .orderBy('entity.attempt_number', 'ASC')
      .getMany();
  }

  /**
   * 查询游戏的最后一次猜测
   */
  async findLastAttempt(gameId: string) {
    return this.getQuery()
      .where('entity.game_id = :gameId', { gameId })
      .orderBy('entity.attempt_number', 'DESC')
      .getOne();
  }
}
