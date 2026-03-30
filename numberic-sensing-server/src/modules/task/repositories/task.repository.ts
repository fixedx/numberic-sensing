import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { TaskEntity } from '../entities/task.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class TaskRepository extends BaseRepository<TaskEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(TaskEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 根据类型查询任务
   */
  async findByType(taskType: string) {
    return this.getQueryWithActive()
      .where('entity.task_type = :taskType', { taskType })
      .orderBy('entity.sort_order', 'DESC')
      .addOrderBy('entity.created_at', 'DESC')
      .getMany();
  }

  /**
   * 根据触发类型查询任务
   */
  async findByTriggerType(triggerType: string) {
    return this.getQueryWithActive()
      .where('entity.trigger_type = :triggerType', { triggerType })
      .getMany();
  }
}
