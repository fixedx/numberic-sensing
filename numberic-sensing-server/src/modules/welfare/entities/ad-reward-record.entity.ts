import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('ad_reward_records')
export class AdRewardRecordEntity extends BaseEntity {
  @Column({ type: 'text', comment: '用户ID' })
  user_id: string;

  @Column({ type: 'date', comment: '观看日期' })
  watch_date: Date;

  @Column({ type: 'integer', default: 1, comment: '当日观看次数' })
  daily_count: number;

  @Column({ type: 'integer', default: 0, comment: '碎片奖励' })
  fragment_reward: number;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展数据' })
  metadata?: Record<string, any>;
}
