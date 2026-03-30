import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { UserTaskProgressEntity } from '../entities/user-task-progress.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class UserTaskProgressRepository extends BaseRepository<UserTaskProgressEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(UserTaskProgressEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 查询用户任务进度
   */
  async findUserTaskProgress(userId: string, taskId: string) {
    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .andWhere('entity.task_id = :taskId', { taskId })
      .getOne();
  }

  /**
   * 查询用户所有任务进度
   */
  async findUserAllProgress(userId: string) {
    return this.getQuery()
      .where('entity.user_id = :userId', { userId })
      .getMany();
  }

  /**
   * 创建或获取任务进度
   */
  async findOrCreate(
    userId: string,
    taskId: string,
  ): Promise<UserTaskProgressEntity> {
    let progress = await this.findUserTaskProgress(userId, taskId);

    if (!progress) {
      progress = this.create({
        user_id: userId,
        task_id: taskId,
        current_progress: 0,
        is_completed: false,
        is_rewarded: false,
      });
      await this.save(progress);
    }

    return progress;
  }
}
