import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('tasks')
export class TaskEntity extends BaseEntity {
  @Column({ type: 'text', comment: '任务名称' })
  task_name: string;

  @Column({ type: 'text', comment: '任务描述' })
  task_desc: string;

  @Column({
    type: 'text',
    comment: '任务类型: DAILY-每日任务, ACHIEVEMENT-成就任务, NEWBIE-新手任务',
  })
  task_type: string;

  @Column({
    type: 'text',
    comment:
      '任务触发条件类型: GAME_PLAY-完成游戏, GAME_WIN-赢得游戏, LOGIN-登录, SHARE-分享等',
  })
  trigger_type: string;

  @Column({ type: 'integer', comment: '目标进度（完成所需数量）' })
  target_progress: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    comment: '现金奖励（元）',
  })
  cash_reward: number;

  @Column({ type: 'integer', default: 0, comment: '碎片奖励' })
  fragment_reward: number;

  @Column({ type: 'integer', default: 0, comment: '抽奖机会奖励' })
  lottery_chance_reward: number;

  @Column({ type: 'integer', default: 0, comment: '经验值奖励' })
  experience_reward: number;

  @Column({ type: 'integer', default: 0, comment: '排序权重（越大越靠前）' })
  sort_order: number;

  @Column({ type: 'text', default: '📋', comment: '任务图标' })
  icon: string;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展配置' })
  config?: Record<string, any>;
}
