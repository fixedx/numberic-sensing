import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('sign_in_records')
export class SignInRecordEntity extends BaseEntity {
  @Column({ type: 'text', comment: '用户ID' })
  user_id: string;

  @Column({ type: 'date', comment: '签到日期' })
  sign_date: Date;

  @Column({ type: 'integer', default: 1, comment: '连续签到天数' })
  consecutive_days: number;

  @Column({ type: 'integer', default: 0, comment: '碎片奖励' })
  fragment_reward: number;

  @Column({ type: 'integer', default: 0, comment: '抽奖机会奖励' })
  lottery_chance_reward: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    comment: '现金奖励（元）',
  })
  cash_reward: number;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展数据' })
  metadata?: Record<string, any>;
}
