import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { SystemConfigEntity } from '../entities/system-config.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class SystemConfigRepository extends BaseRepository<SystemConfigEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(SystemConfigEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 根据配置键查询
   */
  async findByKey(configKey: string): Promise<SystemConfigEntity | null> {
    return this.getQuery()
      .where('entity.config_key = :configKey', { configKey })
      .getOne();
  }

  /**
   * 根据分类查询
   */
  async findByCategory(category: string): Promise<SystemConfigEntity[]> {
    return this.getQuery()
      .where('entity.category = :category', { category })
      .getMany();
  }
}
