import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('games')
export class GameEntity extends BaseEntity {
  @Column({
    type: 'text',
    comment:
      '游戏状态: PENDING-待开始, PLAYING-进行中, WON-成功, LOST-失败, ABANDONED-放弃',
  })
  status: string;

  @Column({ type: 'integer', comment: '数字范围最小值（固定为1）' })
  range_min: number;

  @Column({ type: 'integer', comment: '数字范围最大值（用户设置，100-500）' })
  range_max: number;

  @Column({ type: 'integer', comment: '最大猜测次数（用户选择）' })
  max_attempts: number;

  @Column({ type: 'integer', comment: '目标数字' })
  target_number: number;

  @Column({ type: 'integer', default: 0, comment: '当前已猜测次数' })
  current_attempts: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    comment: '奖励金额（元）',
  })
  reward_amount: number;

  @Column({ type: 'integer', default: 0, comment: '碎片奖励数量' })
  fragment_reward: number;

  @Column({ type: 'integer', default: 0, comment: '经验值奖励' })
  experience_reward: number;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    comment: '游戏开始时间',
  })
  started_at?: Date;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    comment: '游戏结束时间',
  })
  ended_at?: Date;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展数据' })
  metadata?: Record<string, any>;
}
