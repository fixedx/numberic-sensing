import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('user_task_progress')
export class UserTaskProgressEntity extends BaseEntity {
  @Column({ type: 'text', comment: '用户ID' })
  user_id: string;

  @Column({ type: 'text', comment: '任务ID' })
  task_id: string;

  @Column({ type: 'integer', default: 0, comment: '当前进度' })
  current_progress: number;

  @Column({ type: 'boolean', default: false, comment: '是否已完成' })
  is_completed: boolean;

  @Column({ type: 'boolean', default: false, comment: '是否已领取奖励' })
  is_rewarded: boolean;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    comment: '完成时间',
  })
  completed_at?: Date;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    comment: '领取奖励时间',
  })
  rewarded_at?: Date;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展数据' })
  metadata?: Record<string, any>;
}
